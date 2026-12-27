import {
  briefFreshness,
  matchCloset,
  pieceToComplete,
  seasonNotes,
  suitsTrip,
  tripContext,
  TRENDS,
  type MissingPiece,
  type Trend,
  type TrendMatch,
} from "@trip/core";
import { useMemo } from "react";

import { todayIso } from "@/lib/format";
import { useStops } from "@/lib/stops";
import { useStore } from "@/state/trip-store";

export interface Season {
  /** What's in that suits the trip ahead, or everything between trips. */
  trends: Trend[];
  /** The ones the closet already has something of, most pieces first. */
  yours: TrendMatch[];
  /** The one piece that would finish a trend you nearly have. */
  missing: MissingPiece | null;
  /** What to say about a piece that's in, by its id. */
  notes: Record<string, string>;
  freshness: ReturnType<typeof briefFreshness>;
}

/** This season against the closet (OUT-05), for the open trip unless it's over. */
export function useSeason(): Season {
  const { closet, active } = useStore();
  const { days } = useStops();
  const today = todayIso();
  return useMemo(() => {
    const freshness = briefFreshness(TRENDS, today);
    if (freshness === "over") return { trends: [], yours: [], missing: null, notes: {}, freshness };
    // Between trips nothing is ruled out.
    const trip =
      !active || active.trip.end < today
        ? { climates: [], occasions: [] }
        : tripContext(
            days.map((d) => ({
              weather: active.weather?.byDate[d.date] ?? null,
              plans: active.plans[d.date] ?? [],
              travel: d.items.some((i) => i.kind === "depart" || i.kind === "arrive"),
            })),
          );
    const matches = matchCloset(TRENDS.trends, closet, trip);
    const owned = (m: TrendMatch) => m.pieces.filter((p) => !p.toGet).length;
    return {
      trends: TRENDS.trends.filter((t) => suitsTrip(t, trip)),
      yours: matches.filter((m) => owned(m) > 0).sort((a, b) => owned(b) - owned(a)),
      missing: pieceToComplete(matches),
      notes: seasonNotes(matches),
      freshness,
    };
  }, [closet, active, days, today]);
}
