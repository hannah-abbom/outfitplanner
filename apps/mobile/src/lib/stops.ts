import { buildDays, tripStops, weatherKind, type DayWeather, type Stop, type TripDay } from "@trip/core";
import { useMemo } from "react";

import type { SkyName } from "@/constants/theme";
import { useStore, type TripState } from "@/state/trip-store";

export interface Stops {
  days: TripDay[];
  stops: Stop[];
  stopOf: (date: string) => Stop | undefined;
}

/** A trip as days and as stops, with the names the person gave them. */
export function stopsOf(t: Pick<TripState, "trip" | "titles"> | null): Stops {
  const stops = t ? tripStops(t.trip, t.titles) : [];
  return {
    days: t ? buildDays(t.trip) : [],
    stops,
    stopOf: (date) => stops.find((s) => s.days.some((d) => d.date === date)),
  };
}

/** The same for one trip, or the open one, worked out again only when it changes. */
export function useStops(of?: TripState | null): Stops {
  const { active } = useStore();
  const t = of === undefined ? active : of;
  const trip = t?.trip;
  const titles = t?.titles;
  return useMemo(() => stopsOf(trip && titles ? { trip, titles } : null), [trip, titles]);
}

/** Which sky goes with a day's weather. None while there's no weather. */
export function skyFor(w: DayWeather | undefined): SkyName | null {
  if (!w) return null;
  const kind = weatherKind(w.code);
  if (kind !== "sun" && kind !== "partly") return "cloud";
  return w.hi >= 32 ? "hot" : "clear";
}
