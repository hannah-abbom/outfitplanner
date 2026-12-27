import type { IsoDate } from "@trip/core";

function asUtc(date: IsoDate): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

const opts = (o: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions => ({ ...o, timeZone: "UTC" });

/** "Wed 18 Nov" */
export function dayLabel(date: IsoDate): string {
  return `${asUtc(date).toLocaleDateString("en-US", opts({ weekday: "short" }))} ${shortDate(date)}`;
}

/** "Wednesday 18 November" */
export function longDay(date: IsoDate): string {
  const d = asUtc(date);
  return `${weekdayOf(date)} ${d.getUTCDate()} ${d.toLocaleDateString("en-US", opts({ month: "long" }))}`;
}

/** { weekday: "WED", day: "18" } */
export function dateBlock(date: IsoDate): { weekday: string; day: string } {
  const d = asUtc(date);
  return {
    weekday: d.toLocaleDateString("en-US", opts({ weekday: "short" })).toUpperCase(),
    day: String(d.getUTCDate()),
  };
}

/** "21 Nov" */
export function shortDate(date: IsoDate): string {
  const d = asUtc(date);
  return `${d.getUTCDate()} ${d.toLocaleDateString("en-US", opts({ month: "short" }))}`;
}

/** "Saturday" */
export function weekdayOf(date: IsoDate): string {
  return asUtc(date).toLocaleDateString("en-US", opts({ weekday: "long" }));
}

/** "16 Nov – 2 Dec" */
export function rangeLabel(start: IsoDate, end: IsoDate): string {
  return `${shortDate(start)} – ${shortDate(end)}`;
}

export function nights(n: number): string {
  return `${n} night${n === 1 ? "" : "s"}`;
}

/** Today in the phone's own calendar. */
export function todayIso(): IsoDate {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 1 → "I", 4 → "IV": chapter numbers. */
export function roman(n: number): string {
  const table: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let out = "";
  let left = n;
  for (const [v, s] of table) {
    while (left >= v) {
      out += s;
      left -= v;
    }
  }
  return out;
}

/** 331 → "05:31" */
export function clock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
