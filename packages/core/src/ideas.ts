import { BRIGHT, type ClosetItem, type LookSlot } from "./closet";
import type { DayWeather } from "./weather";

/*
 * Looks to start from, without asking anyone (OUT-07): the closet, the day's weather and its plans are enough to put
 * together a few sensible outfits by rule. They show as faint drafts on an empty look, each with the reason it was
 * picked. What's in this season tips the balance between two that would both do, never over the weather or the plans.
 * The stylist (stylist.ts) weighs all of it with more judgement; this works offline and costs nothing.
 */

export interface Idea {
  pieces: string[];
  /** Why these, in a few words that are true of the pieces and the day. */
  why: string;
}

export interface IdeaRequest {
  closet: ClosetItem[];
  slot: LookSlot;
  weather: DayWeather | undefined;
  plans: string[];
  /** Pieces brought for this stop, which come first. */
  here?: ReadonlySet<string>;
  /** Pieces brought for other stops only, which stay out. */
  elsewhere?: ReadonlySet<string>;
  /** How often each piece is already worn on the trip. */
  worn?: Readonly<Record<string, number>>;
  /** What to say about the pieces that are in this season, by id (trend-match.ts, `seasonNotes`). */
  season?: Readonly<Record<string, string>>;
  count?: number;
  fmt?: (celsius: number) => string;
}

const ACTIVE_PLANS = ["hike", "skydiving"];
const WATER_PLANS = ["beach", "pool", "boat trip"];
const NEUTRAL = new Set([
  "white",
  "ivory",
  "cream",
  "beige",
  "sand",
  "camel",
  "khaki",
  "denim",
  "navy",
  "black",
  "charcoal",
  "grey",
  "brown",
]);
const HAT = /\b(hat|cap)\b/i;

/** One piece's note naming the other: "Goes with the blue swimsuit". */
const goesWith = (a: ClosetItem, b: ClosetItem) =>
  (a.note?.toLowerCase().includes(b.name.toLowerCase()) ?? false) ||
  (b.note?.toLowerCase().includes(a.name.toLowerCase()) ?? false);

function colours(a: ClosetItem, b: ClosetItem): number {
  if (!a.color || !b.color || NEUTRAL.has(a.color) || NEUTRAL.has(b.color)) return 0;
  return a.color === b.color ? 0.5 : -1.5;
}

export function everydayIdeas(req: IdeaRequest): Idea[] {
  const { slot, weather, here, elsewhere, worn = {}, season = {}, count = 3 } = req;
  const fmt = req.fmt ?? ((c: number) => `${c}°`);
  const plans = req.plans.map((p) => p.toLowerCase());
  const has = (list: string[]) => plans.some((p) => list.includes(p));
  const day = slot === "day";
  const water = day && has(WATER_PLANS);
  const active = day && has(ACTIVE_PLANS);
  const drive = has(["game drive"]);
  const dinner = !day && has(["dinner out"]);
  const travel = has(["travel day"]);
  const t = weather ? (day ? weather.hi : weather.lo) : null;

  const pool = req.closet.filter((i) => {
    if (elsewhere?.has(i.id)) return false;
    if (i.category === "swim") return water;
    // Sports things come out for sports.
    return active || !i.tags.includes("active") || i.category === "shoes";
  });

  const score = (i: ClosetItem): number => {
    let s = here?.has(i.id) ? 3 : 0;
    s -= Math.min(2, worn[i.id] ?? 0);
    if (i.status === "to-get") s -= 2;
    if (season[i.id]) s += 0.4;
    if (t !== null && t >= 27) s += i.warmth === "light" ? 1 : i.warmth === "warm" ? -3 : t >= 32 ? -1 : 0;
    if (t !== null && t <= 17) s += i.warmth === "warm" ? 1 : i.warmth === "light" ? -1 : 0;
    if (!day && i.tags.includes("dressy")) s += dinner ? 3 : 1;
    if (!day && i.category === "dress") s += 1;
    if (drive && i.color) s += BRIGHT.has(i.color) ? -3 : 1;
    if (drive && (i.category === "dress" || i.tags.includes("dressy"))) s -= 4;
    if (active) s += i.tags.includes("active") ? 3 : i.category === "dress" ? -3 : 0;
    if (water) s += i.category === "swim" ? 5 : i.tags.includes("beach") ? 2 : 0;
    if (travel && day) s += i.category === "dress" || i.tags.includes("dressy") ? -1 : 0;
    return s;
  };
  const of = (...kinds: ClosetItem["category"][]) => pool.filter((i) => kinds.includes(i.category));
  const best = (items: ClosetItem[], base: ClosetItem[]) =>
    items
      .map((i) => ({
        i,
        s:
          score(i) +
          base.reduce((n, b) => n + colours(i, b) + (goesWith(i, b) ? 4 : 0), 0) / Math.max(1, base.length),
      }))
      .sort((a, b) => b.s - a.s)[0]?.i ?? null;

  const bases: { pieces: ClosetItem[]; s: number }[] = of("dress", "set").map((i) => ({
    pieces: [i],
    s: score(i) + 0.5,
  }));
  for (const top of of("top"))
    for (const bottom of of("bottom"))
      bases.push({
        pieces: [top, bottom],
        s: (score(top) + score(bottom)) / 2 + colours(top, bottom) + (goesWith(top, bottom) ? 2 : 0),
      });
  for (const swim of of("swim")) {
    const over = best(
      of("accessory", "bottom").filter((i) => !HAT.test(i.name)),
      [swim],
    );
    bases.push({
      pieces: over ? [swim, over] : [swim],
      s: score(swim) + (over && goesWith(swim, over) ? 1 : 0),
    });
  }
  bases.sort((a, b) => b.s - a.s);

  const chosen: ClosetItem[][] = [];
  for (const b of bases) {
    if (chosen.length >= count) break;
    // Each idea should look different: no more than one shared piece, and never the same dress twice.
    if (chosen.some((c) => c.filter((p) => b.pieces.includes(p)).length >= Math.min(2, b.pieces.length)))
      continue;
    chosen.push(b.pieces);
  }

  const cool = weather ? (day ? weather.hi <= 18 : weather.lo <= 17) : false;
  const said = new Set<string>();
  return chosen.map((base) => {
    const pieces = [...base];
    const swims = base.some((p) => p.category === "swim");
    const shoes = best(of("shoes"), base);
    if (shoes) pieces.push(shoes);
    const layer = (cool || (drive && day)) && !swims ? best(of("layer"), base) : null;
    if (layer) pieces.push(layer);
    const hat =
      day && weather && weather.hi >= 28
        ? best(
            of("accessory").filter((i) => HAT.test(i.name)),
            base,
          )
        : null;
    if (hat) pieces.push(hat);

    const reasons = [
      swims && "swim first, everything else after",
      active && base.some((p) => p.tags.includes("active")) && "easy to move in",
      dinner &&
        base.some((p) => p.tags.includes("dressy") || p.category === "dress") &&
        "dressed up for dinner",
      drive && !pieces.some((p) => p.color && BRIGHT.has(p.color)) && "quiet colours for the drive",
      layer && weather && !day && `a layer for ${fmt(weather.lo)} tonight`,
      layer && weather && day && `a layer for a ${fmt(weather.hi)} day`,
      weather &&
        day &&
        weather.hi >= 27 &&
        base.every((p) => p.warmth === "light") &&
        `light, for ${fmt(weather.hi)}`,
      base.map((p) => season[p.id]).find(Boolean),
      base.length > 0 && base.every((p) => !worn[p.id]) && "not worn yet on this trip",
      base.length === 1 && "one piece, and you're done",
    ].filter((r): r is string => typeof r === "string");
    const why = reasons.find((r) => !said.has(r)) ?? reasons[0] ?? "simple, and it works";
    said.add(why);
    return { pieces: pieces.map((p) => p.id), why };
  });
}
