import { AIRPORTS, placeSearchUrl, readPlace, type FoundPlace, type NewStop } from "@trip/core";

/** A city whose airport we know needs no search. */
const known = (place: string) =>
  Object.values(AIRPORTS).some((a) => a.city.toLowerCase() === place.trim().toLowerCase());

async function find(place: string): Promise<FoundPlace | null> {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), 6000);
  try {
    const res = await fetch(placeSearchUrl(place), { signal: stop.signal });
    return res.ok ? readPlace(await res.json()) : null;
  } catch {
    return null; // Offline, or a page that can't reach the service: the trip works without weather there.
  } finally {
    clearTimeout(t);
  }
}

/** Looks up where each stop is, for its weather, its sky and its time zone. Only the place's name is sent. */
export function findPlaces(stops: NewStop[]): Promise<NewStop[]> {
  return Promise.all(
    stops.map(async (s) =>
      s.found || !s.place.trim() || known(s.place) ? s : { ...s, found: await find(s.place) },
    ),
  );
}
