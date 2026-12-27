import { describe, expect, it } from "vitest";
import { arrangeLook, BOARD, boxFor, type Placeable } from "./arrange";
import { guessFromName, lookLine, type ClosetItem, type Looks } from "./closet";
import { buildDays } from "./days";
import { travefyAzores } from "./fixtures/travefy-azores";
import { everydayIdeas } from "./ideas";
import type { Stay } from "./model";
import { dayPhrase, dontForget } from "./remember";
import { skyAt, skyOfDay, sunTimes, zonedNow } from "./sky";
import { labelLines, shortStayName, stopsOfPiece, tripStops } from "./stops";
import { importTravefy } from "./travefy";
import type { DayWeather } from "./weather";
import { inWords } from "./words";

const trip = importTravefy(travefyAzores, { importedAt: "2027-01-01T00:00:00Z" });
const days = buildDays(trip);

function piece(id: string, name: string, extra: Partial<ClosetItem> = {}): ClosetItem {
  return {
    id,
    name,
    ...guessFromName(name),
    image: null,
    source: "manual",
    link: null,
    brand: null,
    status: "owned",
    addedAt: "2027-01-01T00:00:00Z",
    ...extra,
  };
}
const weather = (hi: number, lo: number, rainChance = 0): DayWeather => ({
  date: "2027-03-12",
  place: "x",
  hi,
  lo,
  rainChance,
  code: 0,
  source: "forecast",
});
const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

describe("the sky", () => {
  it("knows sunrise and sunset in the place's own time, to a couple of minutes", () => {
    // Lisbon on the spring equinox: published times 06:39 and 18:48.
    const lisbon = sunTimes("2027-03-20", 38.72, -9.14, "Europe/Lisbon")!;
    expect(Math.abs(lisbon.rise - (6 * 60 + 39))).toBeLessThanOrEqual(3);
    expect(Math.abs(lisbon.set - (18 * 60 + 48))).toBeLessThanOrEqual(3);
    // Sydney at midsummer: published times 05:41 and 20:05, daylight time.
    const sydney = sunTimes("2026-12-21", -33.87, 151.21, "Australia/Sydney")!;
    expect(clock(sydney.rise)).toMatch(/^5:(39|4[0-3])$/);
    expect(clock(sydney.set)).toMatch(/^20:0[3-7]$/);
  });

  it("has no sunrise in polar night, and no answer for an unknown zone", () => {
    expect(sunTimes("2026-12-21", 78.2, 15.6, "Arctic/Longyearbyen")).toBeNull();
    expect(sunTimes("2026-12-21", 0, 0, "Nowhere/Else")).toBeNull();
  });

  it("goes from night through the day and back, always forwards", () => {
    const stops = skyOfDay({ rise: 330, set: 1180 });
    expect(stops[0]).toEqual({ at: 0, light: "night" });
    expect(stops[stops.length - 1]).toEqual({ at: 1, light: "night" });
    for (let i = 1; i < stops.length; i++) expect(stops[i]!.at).toBeGreaterThanOrEqual(stops[i - 1]!.at);
    const sun = { rise: 330, set: 1180 };
    expect([120, 340, 720, 1120, 1185, 1230, 1400].map((m) => skyAt(m, sun))).toEqual([
      "night",
      "dawn",
      "day",
      "gold",
      "sunset",
      "dusk",
      "night",
    ]);
  });

  it("tells the time somewhere else", () => {
    const now = new Date("2027-03-12T23:30:00Z");
    expect(zonedNow("Asia/Tokyo", now)).toEqual({ date: "2027-03-13", minutes: 510 });
    expect(zonedNow("America/New_York", now)).toEqual({ date: "2027-03-12", minutes: 18 * 60 + 30 });
    expect(zonedNow("Nowhere/Else", now)).toBeNull();
  });
});

describe("stops", () => {
  const stops = tripStops(trip);

  it("covers every day once, with travel at both ends", () => {
    expect(stops.flatMap((s) => s.days.map((d) => d.date))).toEqual(days.map((d) => d.date));
    expect(stops[0]).toMatchObject({ kind: "travel", title: "Long haul", tone: "night" });
    expect(stops[stops.length - 1]).toMatchObject({ kind: "travel", title: "Home again", tone: "paper" });
  });

  it("names a place after its city when it's the only stay there", () => {
    expect(stops.filter((s) => s.kind === "place").map((s) => [s.title, s.tone])).toEqual([
      ["Lisbon", "wine"],
      ["Ponta Delgada", "sky"],
    ]);
  });

  it("uses the name the person gave", () => {
    const id = stops.find((s) => s.title === "Lisbon")!.id;
    expect(tripStops(trip, { [id]: "Lisboa" }).find((s) => s.id === id)?.title).toBe("Lisboa");
    expect(tripStops(trip, { [id]: "  " }).find((s) => s.id === id)?.title).toBe("Lisbon");
  });

  it("joins two stays a few kilometres apart, and tells the city from the country nearby", () => {
    const [casa, quinta] = trip.stays as [Stay, Stay];
    const at = (s: Stay, id: string, name: string, from: string, to: string, lat: number): Stay => ({
      ...s,
      id,
      name,
      checkIn: from,
      checkOut: to,
      nights: 1,
      nearAirport: "LIS",
      location: { lat, lng: -9.13 },
    });
    const split = tripStops({
      ...trip,
      stays: [
        at(casa, "a", "Casa do Rio", "2027-03-11", "2027-03-12", 39.6),
        at(casa, "b", "Moinho Velho", "2027-03-12", "2027-03-13", 39.7),
        at(casa, "c", "Grand Hotel Lisbon", "2027-03-13", "2027-03-14", 38.71),
        quinta,
      ],
    }).filter((s) => s.kind === "place");
    expect(split.map((s) => [s.title, s.stays.length, s.nights])).toEqual([
      ["Casa do Rio", 2, 2],
      ["Lisbon", 1, 1],
      ["Ponta Delgada", 1, 3],
    ]);
    const [country, city] = split;
    const for_ = (note: string) => stopsOfPiece(piece("x", "Tee", { note }), split, {});
    expect(for_("Packed for Lisbon")).toEqual([city!.id]);
    expect(for_("Packed for Moinho Velho")).toEqual([country!.id]);
  });

  it("splits a name over two even lines", () => {
    expect(labelLines("Cape Town")).toEqual(["Cape", "Town"]);
    expect(labelLines("Lisbon")).toEqual(["Lisbon"]);
    expect(labelLines("San Miguel de Allende")).toEqual(["San Miguel", "de Allende"]);
    expect(shortStayName("The Old Mill Guest House, Sintra")).toBe("The Old Mill");
  });

  it("knows which stops a piece is for, from looks and from its note", () => {
    const looks: Looks = { "2027-03-16": { day: ["a"] } };
    const place = (t: string) => stops.find((s) => s.title === t)!.id;
    expect(stopsOfPiece(piece("a", "Tee"), stops, looks)).toEqual([place("Ponta Delgada")]);
    expect(stopsOfPiece(piece("b", "Tee", { note: "Packed for Casa do Rio" }), stops, looks)).toEqual([
      place("Lisbon"),
    ]);
    expect(stopsOfPiece(piece("c", "Tee"), stops, looks)).toEqual([]);
  });
});

describe("arranging a look", () => {
  const look = (...kinds: Placeable["category"][]): Placeable[] =>
    kinds.map((category, i) => ({ id: `${category}${i}`, category }));
  const shown = (items: Placeable[], spots: ReturnType<typeof arrangeLook>) =>
    items.map((p) => {
      const b = boxFor(p.category, p.drawn, items.length);
      const s = spots[p.id]!;
      return {
        l: s.x * BOARD.w - b.w / 2,
        t: s.y * BOARD.h - b.h / 2,
        r: s.x * BOARD.w + b.w / 2,
        b: s.y * BOARD.h + b.h / 2,
      };
    });

  it.each([
    [["layer", "top", "bottom", "shoes"]],
    [["dress", "shoes", "layer"]],
    [["dress", "layer", "shoes", "bag", "accessory"]],
    [["swim", "accessory", "shoes"]],
    [["top", "bottom", "shoes", "accessory", "bag"]],
  ] as [Placeable["category"][]][])("keeps %s on the board with every piece showing", (kinds) => {
    const items = look(...kinds);
    const boxes = shown(items, arrangeLook(items));
    for (const a of boxes) {
      expect(a.l).toBeGreaterThanOrEqual(-0.01);
      expect(a.t).toBeGreaterThanOrEqual(-0.01);
      expect(a.r).toBeLessThanOrEqual(BOARD.w + 0.01);
      expect(a.b).toBeLessThanOrEqual(BOARD.h + 0.01);
    }
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        const small = Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t));
        if (w > 0 && h > 0) expect((w * h) / small).toBeLessThan(0.6);
      }),
    );
  });

  it.each([[["dress"]], [["set"]], [["layer", "top", "bottom"]], [["top", "bottom"]]] as [
    Placeable["category"][],
  ][])("puts %s in the middle of the board", (kinds) => {
    const boxes = shown(look(...kinds), arrangeLook(look(...kinds)));
    const l = Math.min(...boxes.map((b) => b.l));
    const r = Math.max(...boxes.map((b) => b.r));
    expect((l + r) / 2).toBeCloseTo(BOARD.w / 2, 0);
  });

  it("gives eight pieces eight different spots", () => {
    const items = look("dress", "layer", "layer", "shoes", "shoes", "bag", "accessory", "accessory");
    const spots = Object.values(arrangeLook(items)).map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)}`);
    expect(new Set(spots).size).toBe(8);
  });

  it("leaves pieces the person placed where they put them", () => {
    const mine = { x: 0.9, y: 0.1, r: 12 };
    const items = look("top", "bottom");
    expect(arrangeLook(items, { top0: mine })["top0"]).toEqual(mine);
    expect(arrangeLook(items)).toEqual(arrangeLook(items));
  });
});

describe("everyday ideas", () => {
  const closet = [
    piece("slip", "Black silk slip dress"),
    piece("sun", "White linen sundress"),
    piece("tee", "White tee"),
    piece("khaki", "Khaki linen shirt"),
    piece("jeans", "Blue jeans"),
    piece("shorts", "Sand shorts"),
    piece("knit", "Cream cashmere cardigan"),
    piece("heels", "Black heels"),
    piece("sandals", "Tan sandals"),
    piece("bikini", "Coral bikini"),
    piece("pareo", "Silk pareo", { note: "Goes with the coral bikini" }),
    piece("bra", "Green sports bra"),
    piece("hat", "Straw hat"),
  ];
  const ids = (i: { pieces: string[] }) => i.pieces;

  it("dresses up for dinner and adds a layer when the evening is cool", () => {
    const [first] = everydayIdeas({
      closet,
      slot: "evening",
      weather: weather(27, 14),
      plans: ["Dinner out"],
    });
    expect(ids(first!)).toEqual(expect.arrayContaining(["slip", "heels", "knit"]));
    expect(first!.why).toBe("dressed up for dinner");
  });

  it("goes swimming at the beach with what goes over the swimsuit, and leaves swim home otherwise", () => {
    const [beach] = everydayIdeas({ closet, slot: "day", weather: weather(28, 22), plans: ["Beach"] });
    expect(ids(beach!).slice(0, 2)).toEqual(["bikini", "pareo"]);
    for (const i of everydayIdeas({ closet, slot: "day", weather: weather(28, 22), plans: [] }))
      expect(ids(i)).not.toContain("bikini");
  });

  it("keeps bright colours and sports things off a game drive", () => {
    const [drive] = everydayIdeas({ closet, slot: "day", weather: weather(33, 18), plans: ["Game drive"] });
    expect(ids(drive!)).toEqual(expect.arrayContaining(["khaki", "shorts", "knit"]));
    expect(ids(drive!)).not.toContain("bra");
  });

  it("offers different ideas, prefers what was packed for the stop, and skips what's for elsewhere", () => {
    const ideas = everydayIdeas({
      closet,
      slot: "day",
      weather: weather(27, 19),
      plans: [],
      here: new Set(["tee", "jeans"]),
      elsewhere: new Set(["sun"]),
    });
    expect(ideas).toHaveLength(3);
    expect(ids(ideas[0]!).slice(0, 2)).toEqual(["tee", "jeans"]);
    expect(ideas.flatMap(ids)).not.toContain("sun");
    expect(new Set(ideas.map((i) => i.pieces.slice(0, 2).join())).size).toBe(3);
  });

  it("has nothing to offer from an empty closet", () => {
    expect(everydayIdeas({ closet: [], slot: "day", weather: undefined, plans: [] })).toEqual([]);
  });
});

describe("the line under a look", () => {
  const tee = piece("t", "White tee");
  const jeans = piece("j", "Blue jeans");
  const knit = piece("k", "Cotton cardigan", { warmth: "mid" });

  it("says what's missing first, then that it suits the day", () => {
    expect(lookLine([], "day", weather(27, 16), [])).toBeNull();
    expect(lookLine([tee, jeans], "day", weather(37, 18), [])).toEqual({
      text: "Blue jeans will feel warm at 37°",
      needs: true,
    });
    expect(lookLine([tee, jeans, knit], "day", weather(27, 16), [])).toEqual({
      text: "Right for 27°, and a layer for 16° after dark",
      needs: false,
    });
    expect(lookLine([tee, jeans], "evening", weather(27, 14), [])?.needs).toBe(true);
    expect(lookLine([tee], "evening", weather(30, 22), [])?.text).toBe("Right for 22° tonight");
  });
});

describe("the day in words", () => {
  it("says the flight, the plans or a free day", () => {
    expect(dayPhrase(days[0]!)).toBe("a 19:00 flight to Lisbon");
    expect(dayPhrase(days[1]!)).toBe("landing in Lisbon at 07:00");
    expect(dayPhrase(days[2]!)).toBe("a free day");
    expect(dayPhrase(days[2]!, ["Beach", "Dinner out"])).toBe("beach and dinner out");
    expect([0, 13, 20, 42, 120].map(inWords)).toEqual(["zero", "thirteen", "twenty", "forty-two", "120"]);
  });

  it("reminds you of the move, the flight, the plans and the weather", () => {
    const stops = tripStops(trip);
    const ask = (date: string, plans: Record<string, string[]> = {}, w: Record<string, DayWeather> = {}) =>
      dontForget({ days, stops, date, plans, weather: w }).map((r) => r.text);
    expect(ask("2027-03-13")).toEqual([
      "Pack for the flight tonight",
      "Passports in the day bag for tomorrow’s flight",
    ]);
    expect(ask("2027-03-14")).toEqual(["Pack for Ponta Delgada tonight", "Passports in the day bag"]);
    expect(ask("2027-03-16", { "2027-03-16": ["Hike"] }, { "2027-03-16": weather(18, 12, 60) })).toEqual([
      "Water, and shoes with grip",
      "A rain layer: 60% chance of rain",
      "A layer for tonight, down to 12°",
    ]);
    expect(ask("2030-01-01")).toEqual([]);
  });
});
