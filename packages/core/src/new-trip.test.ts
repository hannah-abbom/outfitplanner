import { describe, expect, it } from "vitest";
import { guessFromName, type ClosetItem } from "./closet";
import { colorOfPixels, nearestColor } from "./color";
import { buildDays } from "./days";
import { Trip } from "./model";
import { makeTrip, placeSearchUrl, readPlace } from "./new-trip";
import { packingList, stopsOfPiece, tripStops } from "./stops";
import { weatherPlaces } from "./weather";

const now = "2027-01-01T00:00:00Z";
const trip = makeTrip(
  {
    name: "  Spring away ",
    start: "2027-04-29",
    stops: [
      { place: "Lisbon", nights: 3 },
      {
        place: "Sintra",
        nights: 2,
        found: {
          name: "Sintra",
          location: { lat: 38.8, lng: -9.38 },
          country: "PT",
          timeZone: "Europe/Lisbon",
        },
      },
      { place: " ", nights: 4 },
    ],
  },
  now,
);

describe("a trip typed in by hand", () => {
  it("is a valid trip whose stays follow each other", () => {
    expect(Trip.parse(trip)).toEqual(trip);
    expect(trip.name).toBe("Spring away");
    expect(trip.stays.map((s) => [s.name, s.checkIn, s.checkOut, s.nights])).toEqual([
      ["Lisbon", "2027-04-29", "2027-05-02", 3],
      ["Sintra", "2027-05-02", "2027-05-04", 2],
    ]);
    expect([trip.start, trip.end]).toEqual(["2027-04-29", "2027-05-04"]);
    expect(buildDays(trip)).toHaveLength(6);
  });

  it("knows where a familiar city is without a search", () => {
    expect(trip.stays[0]).toMatchObject({ nearAirport: "LIS", country: "PT", timeZone: "Europe/Lisbon" });
    expect(weatherPlaces(trip).map((w) => w.place.label)).toContain("Sintra");
  });

  it("names itself after its places when it has no name", () => {
    const t = makeTrip({ name: "", start: "2027-04-29", stops: [{ place: "Porto", nights: 1 }] }, now);
    expect(t.name).toBe("Porto");
  });

  it("becomes stops with their own names", () => {
    const far = makeTrip(
      {
        name: "",
        start: "2027-04-29",
        stops: [
          { place: "Lisbon", nights: 2 },
          { place: "Tokyo", nights: 2 },
        ],
      },
      now,
    );
    const stops = tripStops(far);
    expect(stops.map((s) => s.title)).toEqual(["Lisbon", "Tokyo", "Home again"]);
    expect(stops[0]?.timeZone).toBe("Europe/Lisbon");
  });

  it("reads a place search, and shrugs at anything else", () => {
    expect(placeSearchUrl(" São Paulo ")).toContain("name=S%C3%A3o%20Paulo");
    expect(
      readPlace({
        results: [
          { name: "Sintra", latitude: 38.8, longitude: -9.38, country_code: "PT", timezone: "Europe/Lisbon" },
        ],
      }),
    ).toEqual({
      name: "Sintra",
      location: { lat: 38.8, lng: -9.38 },
      country: "PT",
      timeZone: "Europe/Lisbon",
    });
    expect(readPlace({ generationtime_ms: 0.4 })).toBeNull();
    expect(readPlace("<html>")).toBeNull();
  });
});

describe("the suitcase", () => {
  const piece = (id: string, name: string, note: string | null = null): ClosetItem => ({
    id,
    name,
    ...guessFromName(name),
    image: null,
    source: "manual",
    link: null,
    brand: null,
    note,
    status: "owned",
    addedAt: now,
  });
  const two = makeTrip(
    {
      name: "",
      start: "2027-04-29",
      stops: [
        { place: "Wine Lands", nights: 2 },
        {
          place: "Île Rouge",
          nights: 2,
          found: { name: "Île Rouge", location: { lat: -20, lng: 57 }, country: "MU", timeZone: null },
        },
      ],
    },
    now,
  );
  const stops = tripStops(two);

  it("matches notes however the place is written, and by country when only one stop is there", () => {
    const of = (note: string) =>
      stopsOfPiece(piece("a", "Tee", note), stops, {}).map((id) => stops.find((s) => s.id === id)?.title);
    expect(of("For the winelands, if it gets worn")).toEqual(["Wine Lands"]);
    expect(of("Beach days in Mauritius")).toEqual(["Île Rouge"]);
    expect(of("Goes with everything")).toEqual([]);
  });

  it("holds each piece once: worn, noted for a stop, or ticked", () => {
    const closet = [
      piece("tee", "White tee"),
      piece("dress", "Red dress", "For the Wine Lands"),
      piece("hat", "Sun hat"),
      piece("coat", "Wool coat"),
    ];
    const looks = { "2027-04-29": { day: ["tee"], evening: ["tee"] }, "2027-04-30": { day: ["tee"] } };
    const list = packingList(closet, stops, looks, { "piece:hat": true, "piece:tee": true });
    expect(list.map((l) => [l.item.id, l.wears, l.dates.length, l.packed, l.stops.length])).toEqual([
      ["tee", 3, 2, true, 1],
      ["dress", 0, 0, false, 1],
      ["hat", 0, 0, true, 0],
    ]);
  });
});

describe("naming a colour", () => {
  it("goes by hue more than by shade", () => {
    expect(nearestColor([250, 249, 246])).toBe("white");
    expect(nearestColor([20, 20, 22])).toBe("black");
    expect(["green", "olive"]).toContain(nearestColor([40, 80, 55]));
    expect(["blue", "denim"]).toContain(nearestColor([60, 100, 150]));
    expect(["pink", "blush"]).toContain(nearestColor([230, 180, 190]));
  });

  it("takes the most common colour of the solid pixels", () => {
    const px = (r: number, g: number, b: number, a: number, n: number) =>
      Array.from({ length: n }, () => [r, g, b, a]).flat();
    expect(
      colorOfPixels([...px(28, 28, 28, 255, 60), ...px(247, 246, 242, 0, 200), ...px(179, 38, 30, 255, 10)]),
    ).toBe("black");
    expect(colorOfPixels(px(0, 0, 0, 0, 100))).toBeNull();
  });
});
