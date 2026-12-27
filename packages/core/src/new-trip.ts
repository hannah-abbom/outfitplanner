import { z } from "zod";
import { addDays, daysBetween } from "./dates";
import type { CountryCode, GeoPoint, IsoDate, Stay, Trip } from "./model";
import { AIRPORTS } from "./places";

/*
 * A trip typed in by hand (TRP-01): a name, the day you leave, and where you'll be for how many nights. It becomes the
 * same Trip an imported itinerary does, so looks, weather and the suitcase work the same way.
 */

export interface FoundPlace {
  name: string;
  location: GeoPoint;
  country: CountryCode | null;
  timeZone: string | null;
}

export interface NewStop {
  place: string;
  nights: number;
  /** What a place search found for it, when there was one. */
  found?: FoundPlace | null;
}

export interface NewTrip {
  name: string;
  start: IsoDate;
  stops: NewStop[];
}

const squash = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z]/g, "");

/** A city we know the airport of, which gives its place on the map and its time zone without a search. */
function knownCity(place: string) {
  const wanted = squash(place);
  const hit = wanted && Object.entries(AIRPORTS).find(([, a]) => squash(a.city) === wanted);
  return hit ? { code: hit[0], info: hit[1] } : null;
}

export function makeTrip({ name, start, stops }: NewTrip, now: string): Trip {
  let day = start;
  const stays: Stay[] = stops
    .filter((s) => s.place.trim() && s.nights > 0)
    .map((s, i) => {
      const known = knownCity(s.place);
      const checkIn = day;
      day = addDays(day, Math.round(s.nights));
      return {
        id: `s${i + 1}-${squash(s.place).slice(0, 12) || "stop"}`,
        name: s.place.trim(),
        checkIn,
        checkOut: day,
        nights: daysBetween(checkIn, day),
        country: s.found?.country ?? known?.info.country ?? null,
        nearAirport: known?.code ?? null,
        location: s.found?.location ?? (known ? { lat: known.info.lat, lng: known.info.lng } : null),
        timeZone: s.found?.timeZone ?? known?.info.timeZone ?? null,
        room: null,
        notes: null,
        voucherIds: [],
      };
    });
  return {
    name: name.trim() || stays.map((s) => s.name).join(" & ") || "New trip",
    start,
    end: day,
    travelers: [],
    flights: [],
    stays,
    vouchers: [],
    gaps: [],
    source: { kind: "manual", url: null, importedAt: now },
  };
}

/** Open-Meteo's place search, the same service the weather comes from. */
export const placeSearchUrl = (place: string) =>
  `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(place.trim())}`;

const PlaceSearch = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country_code: z.string().optional(),
        timezone: z.string().optional(),
      }),
    )
    .optional(),
});

/** The first place in a search answer, or null when nothing was found. */
export function readPlace(raw: unknown): FoundPlace | null {
  const parsed = PlaceSearch.safeParse(raw);
  const hit = parsed.success ? parsed.data.results?.[0] : undefined;
  if (!hit) return null;
  const code = hit.country_code?.toUpperCase();
  return {
    name: hit.name,
    location: { lat: hit.latitude, lng: hit.longitude },
    country: code && /^[A-Z]{2}$/.test(code) ? code : null,
    timeZone: hit.timezone ?? null,
  };
}
