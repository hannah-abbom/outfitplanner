import type { TripDay } from "./days";
import type { IsoDate } from "./model";
import { dayPhrase } from "./remember";
import type { Stop } from "./stops";
import type { DayWeather } from "./weather";
import { capital, inWords, listWords } from "./words";

/*
 * What a day, a stop or a trip comes down to in one line, for the cards on Home (TRP-07).
 */

export interface Headline {
  /** Local time, when something is timed. */
  time: string | null;
  title: string;
  /** The flight or the stay it's about, to open. */
  flightId: string | null;
  stayId: string | null;
}

/** The one thing a day is about: a flight, a new stop, or its plans. */
export function headline(day: TripDay, plans: string[] = [], stop?: Stop): Headline {
  const none = { time: null, flightId: null, stayId: null };
  for (const item of day.items) {
    if (item.kind === "depart") {
      const f = item.flight;
      const city = f.to.city ?? f.to.code;
      return {
        ...none,
        time: item.time,
        title: f.flightNumber ? `${f.flightNumber} to ${city}` : `Fly to ${city}`,
        flightId: f.id,
      };
    }
  }
  for (const item of day.items) {
    if (item.kind === "arrive")
      return {
        ...none,
        time: item.time,
        title: `Land in ${item.flight.to.city ?? item.flight.to.code}`,
        flightId: item.flight.id,
      };
    if (item.kind === "check-in")
      return { ...none, title: stop?.start === day.date ? stop.title : item.stay.name, stayId: item.stay.id };
  }
  return { ...none, title: capital(dayPhrase(day, plans)) };
}

export interface NextUp extends Headline {
  date: IsoDate;
  stop: Stop | undefined;
  detail: string;
}

/** The first flight or check-in from a date on, with what follows it. */
export function nextUp(days: TripDay[], stops: Stop[], from: IsoDate): NextUp | null {
  const at = days.findIndex(
    (d) => d.date >= from && d.items.some((i) => i.kind === "depart" || i.kind === "check-in"),
  );
  const day = days[at];
  if (!day) return null;
  const stop = stops.find((s) => s.days.some((d) => d.date === day.date));
  const head = headline(day, [], stop);
  const ahead = days.slice(at).flatMap((d) => d.items);
  const first = ahead.findIndex((i) => i.kind === "depart" && i.flight.id === head.flightId);
  const item = ahead[first];
  let detail: string;
  if (item?.kind === "depart") {
    detail = `Departs ${item.flight.from.city ?? item.flight.from.code} ${item.time}`;
    const then = ahead.slice(first + 1).find((i) => i.kind === "depart" || i.kind === "check-in");
    if (then?.kind === "depart") {
      const f = then.flight;
      detail += `, then ${f.flightNumber ? `${f.flightNumber} to ` : ""}${f.to.city ?? f.to.code}`;
    }
  } else {
    const stay = day.sleep;
    detail = stay && stay.name !== head.title ? `Check in at ${stay.name}` : nightsAt(stop);
  }
  return { ...head, date: day.date, stop, detail };
}

const nightsAt = (stop: Stop | undefined) =>
  stop?.nights ? `${capital(inWords(stop.nights))} night${stop.nights === 1 ? "" : "s"}` : "";

export interface StopWeather {
  lo: number;
  hi: number;
  /** A day there has a fair chance of rain. */
  wet: boolean;
}

export function stopWeather(
  stop: Stop | undefined,
  byDate: Readonly<Record<string, DayWeather>>,
): StopWeather | null {
  const all = (stop?.days ?? []).flatMap((d) => byDate[d.date] ?? []);
  if (!all.length) return null;
  return {
    lo: Math.min(...all.map((w) => w.lo)),
    hi: Math.max(...all.map((w) => w.hi)),
    wet: all.some((w) => w.rainChance >= 40),
  };
}

/** Tomorrow's second line: where it takes you and how warm it gets. */
export function aheadLine(
  day: TripDay,
  stop: Stop | undefined,
  byDate: Readonly<Record<string, DayWeather>>,
  fmt: (celsius: number) => string = (c) => `${c}°`,
): string {
  if (stop?.kind === "place" && stop.start === day.date) {
    const w = stopWeather(stop, byDate);
    return [`${stop.title} starts: ${nightsAt(stop).toLowerCase()}`, w && `up to ${fmt(w.hi)}`]
      .filter(Boolean)
      .join(", ");
  }
  const w = byDate[day.date];
  return w ? `${fmt(w.hi)} by day, ${fmt(w.lo)} after dark` : (stop?.title ?? "");
}

/** "South Africa and Mauritius" */
export function tripCountries(stops: Stop[]): string {
  return listWords([...new Set(stops.flatMap((s) => (s.kind === "place" && s.country ? [s.country] : [])))]);
}
