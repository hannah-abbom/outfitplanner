import type { TripDay } from "./days";
import type { Stop } from "./stops";
import type { DayWeather } from "./weather";
import { listWords } from "./words";

/** The day in a few words: a flight, the plans, or a free day. Written by hand on the Looks and Home screens. */
export function dayPhrase(day: TripDay, plans: string[] = []): string {
  const dep = day.items.find((i) => i.kind === "depart");
  if (dep?.kind === "depart") return `a ${dep.time} flight to ${dep.flight.to.city ?? dep.flight.to.code}`;
  const arr = day.items.find((i) => i.kind === "arrive");
  if (arr?.kind === "arrive") return `landing in ${arr.flight.to.city ?? arr.flight.to.code} at ${arr.time}`;
  const said = plans.filter((p) => p !== "Travel day").map((p) => p.toLowerCase());
  if (said.length) return listWords(said);
  return day.sleep ? "a free day" : "on the move";
}

export interface Reminder {
  id: string;
  text: string;
}

/** What each plan asks you to have with you. */
const FOR_PLAN: Readonly<Record<string, string>> = {
  Skydiving: "Closed shoes, and hair tied back",
  Beach: "Sunscreen and something to cover up",
  Pool: "Sunscreen and something to cover up",
  "Wine tasting": "A ride home after the wine",
  "Dinner out": "The dinner booking, somewhere easy to find",
  "City walk": "Shoes you can walk in",
  Hike: "Water, and shoes with grip",
  "Boat trip": "Something for the wind on the boat",
};
const MAX = 5;

/** Things not to forget today, from tomorrow's move, today's plans and the weather (TRP-06). */
export function dontForget({
  days,
  stops,
  date,
  plans,
  weather,
  fmt = (c) => `${c}°`,
}: {
  days: TripDay[];
  stops: Stop[];
  date: string;
  plans: Readonly<Record<string, string[]>>;
  weather: Readonly<Record<string, DayWeather>>;
  fmt?: (celsius: number) => string;
}): Reminder[] {
  const i = days.findIndex((d) => d.date === date);
  const today = days[i];
  if (!today) return [];
  const tomorrow = days[i + 1];
  const out: Reminder[] = [];
  const add = (id: string, text: string) => {
    if (!out.some((r) => r.text === text)) out.push({ id, text });
  };
  const stopOf = (d: string) => stops.find((s) => s.days.some((x) => x.date === d));
  const flies = (d: TripDay | undefined) => d?.items.some((x) => x.kind === "depart") ?? false;

  const next = tomorrow && stopOf(tomorrow.date);
  if (next && next.id !== stopOf(date)?.id)
    add("pack", next.kind === "place" ? `Pack for ${next.title} tonight` : "Pack for the flight tonight");
  if (flies(today)) add("passports", "Passports in the day bag");
  else if (flies(tomorrow)) add("passports", "Passports in the day bag for tomorrow’s flight");
  if (tomorrow && plans[tomorrow.date]?.includes("Game drive"))
    add("dawn", "A warm layer by the door: drives start at dawn");
  for (const p of plans[date] ?? []) {
    const text = FOR_PLAN[p];
    if (text) add(`plan-${p}`, text);
  }
  const w = weather[date];
  if (w && w.rainChance >= 40) add("rain", `A rain layer: ${w.rainChance}% chance of rain`);
  if (w && w.lo <= 16) add("layer", `A layer for tonight, down to ${fmt(w.lo)}`);
  return out.slice(0, MAX);
}
