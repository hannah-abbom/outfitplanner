import { describe, expect, it } from "vitest";
import { aheadLine, headline, nextUp, stopWeather, tripCountries } from "./ahead";
import { guessFromName, plainName, type ClosetItem } from "./closet";
import { buildDays } from "./days";
import { travefyAzores } from "./fixtures/travefy-azores";
import { whatsLeft } from "./left";
import { makeTrip } from "./new-trip";
import { countPieces } from "./piece-mask";
import { tripStops } from "./stops";
import { importTravefy } from "./travefy";
import type { DayWeather } from "./weather";
import { listWords } from "./words";

const trip = importTravefy(travefyAzores, { link: null });
const days = buildDays(trip);
const stops = tripStops(trip);
const w = (date: string, lo: number, hi: number, rainChance = 10): DayWeather => ({
  date,
  place: "x",
  hi,
  lo,
  rainChance,
  code: 1,
  source: "forecast",
});

describe("what a day comes down to", () => {
  it("leads with the flight, and says what follows it", () => {
    const next = nextUp(days, stops, "2000-01-01");
    const first = days.flatMap((d) => d.items).find((i) => i.kind === "depart");
    expect(first?.kind).toBe("depart");
    if (first?.kind !== "depart") return;
    expect(next).toMatchObject({ time: first.time, flightId: first.flight.id, date: days[0]?.date });
    expect(next?.title).toContain(first.flight.to.city ?? first.flight.to.code);
    expect(next?.detail).toContain(
      `Departs ${first.flight.from.city ?? first.flight.from.code} ${first.time}`,
    );
  });

  it("leads with the stop when there is no flight, and with the plans on a quiet day", () => {
    const t = makeTrip(
      {
        name: "",
        start: "2027-04-29",
        stops: [
          { place: "Lisbon", nights: 1 },
          { place: "Porto", nights: 3 },
        ],
      },
      "2027-01-01T00:00:00Z",
    );
    const d = buildDays(t);
    const s = tripStops(t);
    expect(nextUp(d, s, "2027-04-01")).toMatchObject({ title: "Lisbon", time: null, detail: "One night" });
    expect(nextUp(d, s, "2027-04-30")).toMatchObject({ title: "Porto", detail: "Three nights" });
    expect(nextUp(d, s, "2027-05-04")).toBeNull();
    expect(headline(d[2]!, ["Beach", "Dinner out"], s[1]).title).toBe("Beach and dinner out");
    const byDate = { "2027-04-30": w("2027-04-30", 9, 19), "2027-05-01": w("2027-05-01", 11, 24, 60) };
    expect(stopWeather(s[1], byDate)).toEqual({ lo: 9, hi: 24, wet: true });
    expect(stopWeather(s[0], {})).toBeNull();
    expect(aheadLine(d[1]!, s[1], byDate)).toBe("Porto starts: three nights, up to 24°");
    expect(aheadLine(d[2]!, s[1], byDate)).toBe("24° by day, 11° after dark");
    expect(tripCountries(s)).toBe("Portugal");
  });
});

describe("small wording", () => {
  it("lists and names", () => {
    expect([listWords([]), listWords(["a"]), listWords(["a", "b", "c"])]).toEqual(["", "a", "a, b and c"]);
    expect([plainName("dress", "navy"), plainName("shoes", null)]).toEqual(["Navy dress", "Shoes"]);
  });
});

describe("what's left to buy", () => {
  it("counts pieces noted for a stop, not only the ones in a look", () => {
    const t = makeTrip(
      { name: "", start: "2027-04-29", stops: [{ place: "Lisbon", nights: 2 }] },
      "2027-01-01T00:00:00Z",
    );
    const hat: ClosetItem = {
      id: "hat",
      name: "Sun hat",
      ...guessFromName("Sun hat"),
      image: null,
      source: "manual",
      link: null,
      brand: null,
      note: "For the west coast",
      status: "to-get",
      addedAt: "2027-01-01T00:00:00Z",
    };
    const buy = (titles?: Record<string, string>) =>
      whatsLeft({ trip: t, done: {}, looks: {}, titles }, [hat], "2027-04-01").some((l) => l.kind === "buy");
    expect(buy()).toBe(false);
    expect(buy({ [tripStops(t)[0]!.id]: "West Coast" })).toBe(true);
  });
});

describe("counting pieces in a cut-out", () => {
  it("tells a pair from one thing with a speck beside it", () => {
    const mask = (...boxes: [x: number, w: number][]) => {
      const m = new Float32Array(20 * 10);
      for (const [x, wide] of boxes)
        for (let y = 2; y < 8; y++) for (let i = x; i < x + wide; i++) m[y * 20 + i] = 1;
      return m;
    };
    expect(countPieces(mask([1, 6], [11, 6]), 20, 10)).toBe(2);
    expect(countPieces(mask([1, 6], [11, 1]), 20, 10)).toBe(1);
    expect(countPieces(mask(), 20, 10)).toBe(0);
  });
});
