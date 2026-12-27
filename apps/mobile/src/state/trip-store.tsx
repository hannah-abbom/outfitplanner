import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addToLook,
  ClosetItem,
  forgetPiece,
  removeFromLook,
  Trip,
  type DayWeather,
  type IsoDate,
  type Looks,
  type LookSlot,
  type Spot,
  type Traveler,
} from "@trip/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/*
 * Your trips, your closet and each trip's looks, kept on the phone only (PLT-06). Trips come from the agent's link;
 * the closet is yours and carries over from trip to trip.
 */

const KEY = "trip-wardrobe/v2";
const OLD_KEY = "trip-wardrobe/v1";

export type Unit = "C" | "F";

export interface SavedWeather {
  byDate: Record<string, DayWeather>;
  fetchedAt: string;
  /** The trip the weather was fetched for, so a new import fetches again. */
  tripKey: string;
}

export interface TripState {
  id: string;
  trip: Trip;
  done: Record<string, boolean>;
  packed: Record<string, boolean>;
  weather: SavedWeather | null;
  looks: Looks;
  /** What's planned each day, like "Game drive" or "Dinner out". */
  plans: Record<IsoDate, string[]>;
  /** Names the person gave to stops, by stop id. */
  titles: Record<string, string>;
  /** Where they put pieces in a look by hand, by `lookKey` and then by piece. The rest arrange themselves. */
  spots: Record<string, Record<string, Spot>>;
}

export const lookKey = (date: IsoDate, slot: LookSlot) => `${date}:${slot}`;

function withoutSpot(spots: TripState["spots"], key: string, itemId: string): TripState["spots"] {
  if (!spots[key]?.[itemId]) return spots;
  const { [itemId]: _gone, ...rest } = spots[key];
  return { ...spots, [key]: rest };
}

interface Saved {
  trips: TripState[];
  activeId: string | null;
  closet: ClosetItem[];
  unit: Unit;
}

interface Store extends Saved {
  ready: boolean;
  active: TripState | null;
  /** Adds a trip and opens it. Importing the same link again replaces the trip and keeps its looks and ticks. */
  addTrip: (trip: Trip) => void;
  removeTrip: (id: string) => void;
  setActive: (id: string) => void;
  updateTrip: (id: string, fn: (t: TripState) => TripState) => void;
  savePiece: (item: ClosetItem) => void;
  removePiece: (id: string) => void;
  setUnit: (unit: Unit) => void;
}

const empty: Saved = { trips: [], activeId: null, closet: [], unit: "C" };
const Ctx = createContext<Store | null>(null);

export function tripKey(trip: Trip): string {
  return `${trip.source.importedAt}|${trip.start}|${trip.end}`;
}

export const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function freshTrip(trip: Trip): TripState {
  return {
    id: newId("t"),
    trip,
    done: {},
    packed: {},
    weather: null,
    looks: {},
    plans: {},
    titles: {},
    spots: {},
  };
}

const obj = <T,>(v: unknown, fallback: T): T => (v && typeof v === "object" ? (v as T) : fallback);

function readTrip(raw: unknown): TripState | null {
  const r = obj<Partial<TripState>>(raw, {});
  const trip = Trip.safeParse(r.trip);
  if (!trip.success || typeof r.id !== "string") return null;
  const weather = obj<SavedWeather | null>(r.weather, null);
  return {
    id: r.id,
    trip: trip.data,
    done: obj(r.done, {}),
    packed: obj(r.packed, {}),
    weather: weather && "byDate" in weather ? weather : null,
    looks: obj(r.looks, {}),
    plans: obj(r.plans, {}),
    titles: obj(r.titles, {}),
    spots: obj(r.spots, {}),
  };
}

export function parseSaved(raw: string | null, old: string | null): Saved {
  try {
    if (raw) {
      const j = JSON.parse(raw) as Partial<Saved>;
      const trips = (Array.isArray(j.trips) ? j.trips : []).flatMap((t) => readTrip(t) ?? []);
      const closet = (Array.isArray(j.closet) ? j.closet : []).flatMap((i) => {
        const p = ClosetItem.safeParse(i);
        return p.success ? [p.data] : [];
      });
      const activeId = trips.some((t) => t.id === j.activeId)
        ? (j.activeId as string)
        : (trips[0]?.id ?? null);
      return { trips, activeId, closet, unit: j.unit === "F" ? "F" : "C" };
    }
    if (old) {
      // The first build kept one trip under the old key.
      const j = JSON.parse(old) as {
        trip?: unknown;
        done?: unknown;
        packed?: unknown;
        weather?: unknown;
        unit?: unknown;
      };
      const t = readTrip({ ...j, id: "t_first" });
      return { trips: t ? [t] : [], activeId: t?.id ?? null, closet: [], unit: j.unit === "F" ? "F" : "C" };
    }
  } catch {
    return empty;
  }
  return empty;
}

export function TripProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(OLD_KEY)])
      .then(([raw, old]) => setSaved(parseSaved(raw, old)))
      .catch(() => setSaved(empty))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn: (s: Saved) => Saved) => {
    setSaved((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const store = useMemo<Store>(
    () => ({
      ...saved,
      ready,
      active: saved.trips.find((t) => t.id === saved.activeId) ?? null,
      addTrip: (trip) =>
        update((s) => {
          const same = trip.source.url
            ? s.trips.find((t) => t.trip.source.url === trip.source.url)
            : undefined;
          if (same) {
            // Their name for it and who's traveling are theirs; everything else comes from the agent again.
            const replaced = {
              ...same,
              trip: { ...trip, name: same.trip.name, travelers: same.trip.travelers },
              weather: null,
            };
            return { ...s, trips: s.trips.map((t) => (t.id === same.id ? replaced : t)), activeId: same.id };
          }
          const t = freshTrip(trip);
          return { ...s, trips: [...s.trips, t], activeId: t.id };
        }),
      removeTrip: (id) =>
        update((s) => {
          const trips = s.trips.filter((t) => t.id !== id);
          return { ...s, trips, activeId: s.activeId === id ? (trips[0]?.id ?? null) : s.activeId };
        }),
      setActive: (id) => update((s) => (s.trips.some((t) => t.id === id) ? { ...s, activeId: id } : s)),
      updateTrip: (id, fn) => update((s) => ({ ...s, trips: s.trips.map((t) => (t.id === id ? fn(t) : t)) })),
      savePiece: (item) =>
        update((s) => ({
          ...s,
          closet: s.closet.some((i) => i.id === item.id)
            ? s.closet.map((i) => (i.id === item.id ? item : i))
            : [item, ...s.closet],
        })),
      removePiece: (id) =>
        update((s) => ({
          ...s,
          closet: s.closet.filter((i) => i.id !== id),
          trips: s.trips.map((t) => ({
            ...t,
            looks: forgetPiece(t.looks, id),
            spots: Object.keys(t.spots).reduce((all, key) => withoutSpot(all, key, id), t.spots),
          })),
        })),
      setUnit: (unit) => update((s) => ({ ...s, unit })),
    }),
    [saved, ready, update],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside TripProvider");
  return s;
}

/** The open trip, with everything that changes it. */
export function useTrip() {
  const s = useStore();
  const a = s.active;
  const up = (fn: (t: TripState) => TripState) => {
    if (a) s.updateTrip(a.id, fn);
  };
  return {
    ready: s.ready,
    id: a?.id ?? null,
    trip: a?.trip ?? null,
    done: a?.done ?? {},
    packed: a?.packed ?? {},
    weather: a?.weather ?? null,
    looks: a?.looks ?? {},
    plans: a?.plans ?? {},
    titles: a?.titles ?? {},
    spots: a?.spots ?? {},
    closet: s.closet,
    unit: s.unit,
    setUnit: s.setUnit,
    setTrip: (trip: Trip | null) => (trip ? s.addTrip(trip) : a && s.removeTrip(a.id)),
    setTravelers: (travelers: Traveler[]) => up((t) => ({ ...t, trip: { ...t.trip, travelers } })),
    toggleDone: (id: string) => up((t) => ({ ...t, done: { ...t.done, [id]: !t.done[id] } })),
    togglePacked: (id: string) => up((t) => ({ ...t, packed: { ...t.packed, [id]: !t.packed[id] } })),
    setWeather: (weather: SavedWeather) => up((t) => ({ ...t, weather })),
    addToLook: (date: IsoDate, slot: LookSlot, itemId: string) =>
      up((t) => ({ ...t, looks: addToLook(t.looks, date, slot, itemId) })),
    /** Puts a piece in a look at a spot of the person's choosing, or moves it there. */
    /** Puts a piece exactly there. `rest` is where the other pieces were showing, which is where they stay. */
    placeInLook: (
      date: IsoDate,
      slot: LookSlot,
      itemId: string,
      spot: Spot,
      rest: Record<string, Spot> = {},
    ) =>
      up((t) => {
        const looks = addToLook(t.looks, date, slot, itemId);
        if (!looks[date]?.[slot]?.includes(itemId)) return t; // the look is full
        const key = lookKey(date, slot);
        return { ...t, looks, spots: { ...t.spots, [key]: { ...rest, ...t.spots[key], [itemId]: spot } } };
      }),
    /** Replaces a whole look, as when keeping a suggestion. The pieces arrange themselves. */
    setLook: (date: IsoDate, slot: LookSlot, itemIds: string[]) =>
      up((t) => ({
        ...t,
        looks: { ...t.looks, [date]: { ...t.looks[date], [slot]: itemIds } },
        spots: { ...t.spots, [lookKey(date, slot)]: {} },
      })),
    removeFromLook: (date: IsoDate, slot: LookSlot, itemId: string) =>
      up((t) => ({
        ...t,
        looks: removeFromLook(t.looks, date, slot, itemId),
        spots: withoutSpot(t.spots, lookKey(date, slot), itemId),
      })),
    setTitle: (stopId: string, title: string) =>
      up((t) => ({ ...t, titles: { ...t.titles, [stopId]: title } })),
    togglePlan: (date: IsoDate, plan: string) =>
      up((t) => {
        const current = t.plans[date] ?? [];
        const next = current.includes(plan) ? current.filter((p) => p !== plan) : [...current, plan];
        return { ...t, plans: { ...t.plans, [date]: next } };
      }),
  };
}
