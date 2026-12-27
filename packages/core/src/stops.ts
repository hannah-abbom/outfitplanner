import type { ClosetItem, Looks } from "./closet";
import { LOOK_SLOTS } from "./closet";
import { buildDays, type TripDay } from "./days";
import type { GeoPoint, IsoDate, Stay, Trip } from "./model";
import { AIRPORTS, countryName } from "./places";

/*
 * A trip as a row of stops (TRP-05): each place you stay, and the travel at either end. A stop has a short name and
 * a colour pair it keeps everywhere in the app. Two stays a few kilometres apart, such as two guesthouses in one
 * valley, are one stop.
 */

export const STOP_TONES = ["wine", "sky", "bush", "sun", "shell", "night", "paper"] as const;
export type StopTone = (typeof STOP_TONES)[number];
/** Places take these in turn; night and paper are kept for the way out and the way back. */
const PLACE_TONES = ["wine", "sky", "bush", "sun", "shell"] as const;

export interface Stop {
  id: string;
  kind: "place" | "travel";
  /** Short enough for a label: "Cape Town", "Long haul". */
  title: string;
  tone: StopTone;
  stays: Stay[];
  days: TripDay[];
  start: IsoDate;
  end: IsoDate;
  nights: number;
  city: string | null;
  country: string | null;
  timeZone: string | null;
  location: GeoPoint | null;
}

const SAME_STOP_KM = 25;

export function kmBetween(a: GeoPoint, b: GeoPoint): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

const near = (a: Stay, b: Stay) =>
  a.location !== null && b.location !== null && kmBetween(a.location, b.location) <= SAME_STOP_KM;

const FILLER = new Set(
  "the la le les el los hotel hostel resort at on of by a an do da de du del di & and".split(" "),
);

/** The start of a stay's name, up to its second telling word: "Casa do Rio", "Moinho Velho". */
export function shortStayName(name: string): string {
  const words = name
    .split(/[,(–|]| - /)[0]!
    .replace(/[*]/g, "")
    .trim()
    .split(/\s+/);
  let telling = 0;
  let take = 0;
  for (const w of words) {
    take++;
    if (!FILLER.has(w.toLowerCase())) telling++;
    if (telling === 2) break;
  }
  const kept = words.slice(0, take);
  while (kept.length > 1 && FILLER.has(kept[kept.length - 1]!.toLowerCase())) kept.pop();
  return kept.join(" ");
}

/** Every stop of the trip in order, named and coloured. `titles` holds names the person gave, by stop id. */
export function tripStops(trip: Trip, titles: Readonly<Record<string, string>> = {}): Stop[] {
  const groups: { stays: Stay[]; days: TripDay[] }[] = [];
  for (const day of buildDays(trip)) {
    const last = groups[groups.length - 1];
    const lastStay = last?.stays[last.stays.length - 1];
    const same = last && (day.sleep === null ? !lastStay : lastStay?.id === day.sleep.id);
    if (last && same) last.days.push(day);
    else if (last && lastStay && day.sleep && near(lastStay, day.sleep)) {
      last.stays.push(day.sleep);
      last.days.push(day);
    } else groups.push({ stays: day.sleep ? [day.sleep] : [], days: [day] });
  }

  const byAirport = new Map<string, number>();
  for (const g of groups) {
    const code = g.stays[0]?.nearAirport;
    if (code) byAirport.set(code, (byAirport.get(code) ?? 0) + 1);
  }

  let places = 0;
  return groups.map((g, i) => {
    const [stay] = g.stays;
    const first = g.days[0]!;
    const last = g.days[g.days.length - 1]!;
    const id = stay ? `stop:${stay.id}` : `way:${first.date}`;
    const arrival = g.days.flatMap((d) => d.items).find((x) => x.kind === "arrive");
    const departure = g.days.flatMap((d) => d.items).find((x) => x.kind === "depart");
    const code =
      stay?.nearAirport ??
      (arrival?.kind === "arrive" ? arrival.flight.to.code : null) ??
      (departure?.kind === "depart" ? departure.flight.from.code : null);
    const airport = code ? AIRPORTS[code] : undefined;
    const known = code
      ? (trip.flights.flatMap((f) => [f.from, f.to]).find((a) => a.code === code) ?? null)
      : null;
    const city = airport?.city ?? known?.city ?? null;

    let title: string;
    if (!stay) {
      title = i === 0 ? "Long haul" : i === groups.length - 1 ? "Home again" : "On the way";
    } else {
      const named = city !== null && g.stays.some((s) => s.name.toLowerCase().includes(city.toLowerCase()));
      const alone = stay.nearAirport !== null && byAirport.get(stay.nearAirport) === 1;
      title = city && (named || alone) ? city : shortStayName(stay.name);
    }
    const tone: StopTone = stay
      ? PLACE_TONES[places++ % PLACE_TONES.length]!
      : i > 0 && i === groups.length - 1
        ? "paper"
        : "night";
    return {
      id,
      kind: stay ? ("place" as const) : ("travel" as const),
      title: titles[id]?.trim() || title,
      tone,
      stays: g.stays,
      days: g.days,
      start: first.date,
      end: last.date,
      nights: g.stays.reduce((n, s) => n + s.nights, 0),
      city: stay ? city : null,
      country: stay?.country ? countryName(stay.country) : null,
      timeZone: stay?.timeZone ?? airport?.timeZone ?? known?.timeZone ?? null,
      location: stay?.location ?? (airport ? { lat: airport.lat, lng: airport.lng } : null),
    };
  });
}

/** A stop's name over two lines, the way a label carries it. One long word stays whole. */
export function labelLines(title: string): string[] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return words;
  let best = 1;
  let widest = Infinity;
  for (let cut = 1; cut < words.length; cut++) {
    const w = Math.max(words.slice(0, cut).join(" ").length, words.slice(cut).join(" ").length);
    if (w < widest) {
      widest = w;
      best = cut;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

const squash = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");

/**
 * What a stop may be called in a note: its label, its stays, and its city and country when no other stop shares them.
 * Wine country an hour out of town has the town's airport, but a piece packed for the town isn't for the vineyard.
 */
function callsStop(stop: Stop, stops: Stop[]): string[] {
  const others = stops.filter((s) => s.kind === "place" && s.id !== stop.id);
  const own = (key: "city" | "country") => {
    const name = stop[key];
    if (!name) return null;
    return others.some((s) => s[key] === name || squash(s.title) === squash(name)) ? null : name;
  };
  return [stop.title, own("city"), own("country"), ...stop.stays.map((s) => s.name)]
    .map((n) => squash(n ?? ""))
    .filter((n) => n.length > 2);
}

/** The stops a piece is for: where it's in a look, and where its own note says it goes. */
export function stopsOfPiece(item: ClosetItem, stops: Stop[], looks: Looks): string[] {
  const note = squash(item.note ?? "");
  return stops
    .filter((s) => {
      if (s.days.some((d) => LOOK_SLOTS.some((k) => looks[d.date]?.[k]?.includes(item.id)))) return true;
      if (!note || s.kind !== "place") return false;
      return callsStop(s, stops).some((n) => note.includes(n));
    })
    .map((s) => s.id);
}

export interface PackLine {
  item: ClosetItem;
  /** Ids of the stops it's for. Empty when it's in the case without a place yet. */
  stops: string[];
  wears: number;
  dates: IsoDate[];
  packed: boolean;
}

/** Everything going in the suitcase, once each: pieces in a look, pieces noted for a stop, and pieces ticked. */
export function packingList(
  closet: ClosetItem[],
  stops: Stop[],
  looks: Looks,
  packed: Readonly<Record<string, boolean>>,
): PackLine[] {
  const dates = stops.flatMap((s) => s.days.map((d) => d.date));
  return closet.flatMap((item) => {
    const ticked = packed[`piece:${item.id}`] === true;
    const forStops = stopsOfPiece(item, stops, looks);
    if (!ticked && forStops.length === 0) return [];
    const worn = dates.filter((d) => LOOK_SLOTS.some((k) => looks[d]?.[k]?.includes(item.id)));
    const wears = worn.reduce(
      (n, d) => n + LOOK_SLOTS.filter((k) => looks[d]?.[k]?.includes(item.id)).length,
      0,
    );
    return [{ item, stops: forStops, wears, dates: worn, packed: ticked }];
  });
}
