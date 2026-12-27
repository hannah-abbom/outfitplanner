import { zonedNow, type IsoDate } from "@trip/core";
import { useEffect, useState } from "react";

import { todayIso } from "@/lib/format";
import type { Stops } from "@/lib/stops";

/** Draws again every half minute, for clocks. */
export function useTick(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/**
 * The date and time where the trip is right now. The phone may still be on home time, so the day comes from the
 * stop's own time zone; while no stop's zone is known, from the phone.
 */
export function tripNow({ stopOf }: Stops, now: Date): { date: IsoDate; minutes: number } {
  const phone = { date: todayIso(), minutes: now.getHours() * 60 + now.getMinutes() };
  const zone = stopOf(phone.date)?.timeZone;
  if (!zone) return phone;
  const there = zonedNow(zone, now);
  return there && stopOf(there.date) ? there : phone;
}
