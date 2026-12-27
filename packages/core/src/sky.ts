import { localAt, toEpochMs } from "./dates";
import type { IsoDate } from "./model";

/*
 * What the sky does over a day at a place, from its position and time zone alone (WX-03): when the sun comes up and
 * goes down, and which light goes with each part of the day. The app turns the lights into colours.
 */

export interface SunTimes {
  /** Minutes after midnight, in the place's own time. */
  rise: number;
  set: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Sunrise and sunset (NOAA's general solar equations, good to a minute or two). Null in polar day or night. */
export function sunTimes(date: IsoDate, lat: number, lng: number, timeZone: string): SunTimes | null {
  const noon = toEpochMs(localAt(date, 720), timeZone);
  if (noon === null) return null;
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const offset = (Date.UTC(y, m - 1, d, 12) - noon) / 60_000;
  const dayOfYear = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000) + 1;
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const tilt =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const cosHour =
    Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(tilt)) - Math.tan(rad(lat)) * Math.tan(tilt);
  if (cosHour < -1 || cosHour > 1) return null;
  const hour = deg(Math.acos(cosHour));
  const at = (h: number) => Math.round(720 - 4 * (lng + h) - equation + offset);
  return { rise: at(hour), set: at(-hour) };
}

/** The date and the minutes after midnight in a time zone right now. */
export function zonedNow(
  timeZone: string,
  now: Date = new Date(),
): { date: IsoDate; minutes: number } | null {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
        .formatToParts(now)
        .map((p) => [p.type, p.value]),
    );
    const minutes = Number(parts["hour"]) * 60 + Number(parts["minute"]);
    if (Number.isNaN(minutes)) return null;
    return { date: `${parts["year"]}-${parts["month"]}-${parts["day"]}`, minutes };
  } catch {
    return null;
  }
}

export type SkyLight = "night" | "dawn" | "day" | "gold" | "sunset" | "dusk";

export interface SkyStop {
  /** 0 at midnight, 1 at the next. */
  at: number;
  light: SkyLight;
}

/** The lights of a whole day in order, for drawing it as one strip. */
export function skyOfDay({ rise, set }: SunTimes): SkyStop[] {
  const stops: [number, SkyLight][] = [
    [0, "night"],
    [rise - 70, "night"],
    [rise, "dawn"],
    [rise + 120, "day"],
    [set - 150, "day"],
    [set - 55, "gold"],
    [set + 5, "sunset"],
    [set + 60, "dusk"],
    [set + 130, "night"],
    [1440, "night"],
  ];
  let last = 0;
  return stops.map(([minutes, light]) => {
    last = Math.max(last, Math.min(1440, minutes));
    return { at: last / 1440, light };
  });
}

/** The light at one moment of the day. */
export function skyAt(minutes: number, { rise, set }: SunTimes): SkyLight {
  if (minutes < rise - 45 || minutes > set + 75) return "night";
  if (minutes < rise + 60) return "dawn";
  if (minutes < set - 100) return "day";
  if (minutes < set - 15) return "gold";
  if (minutes < set + 25) return "sunset";
  return "dusk";
}
