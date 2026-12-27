import type { Category } from "./closet";

/*
 * Where each piece sits in a look (OUT-06). A look is a small collage: the dress or the trousers and top in the
 * middle, the layer beside them, shoes low, a hat or bag in a free corner. The person can drag any piece anywhere,
 * and pieces they placed stay put; the rest find a spot that covers as little as possible.
 */

/** The collage is laid out on a board of this size; the app scales it to the screen. */
export const BOARD = { w: 342, h: 246 } as const;

export interface Spot {
  /** The middle of the piece, 0 to 1 across and down the board. */
  x: number;
  y: number;
  /** Tilt in degrees. */
  r: number;
}

export interface Box {
  w: number;
  h: number;
}

/**
 * The room a piece gets on the board, smaller when the look has many pieces. Drawn pieces are square; photos keep
 * their own shape inside the box.
 */
export function boxFor(category: Category, drawn = false, among = 1): Box {
  const { w, h } = fullBox(category, drawn);
  const scale = Math.max(0.62, 1 - Math.max(0, among - 3) * 0.08);
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

function fullBox(category: Category, drawn: boolean): Box {
  const photo: Record<Category, Box> = {
    dress: { w: 176, h: 212 },
    set: { w: 168, h: 206 },
    bottom: { w: 124, h: 200 },
    top: { w: 132, h: 142 },
    layer: { w: 150, h: 134 },
    shoes: { w: 100, h: 98 },
    swim: { w: 124, h: 140 },
    bag: { w: 94, h: 100 },
    accessory: { w: 106, h: 96 },
  };
  if (!drawn) return photo[category];
  const side: Record<Category, number> = {
    dress: 200,
    set: 190,
    bottom: 158,
    top: 134,
    layer: 146,
    shoes: 98,
    swim: 132,
    bag: 98,
    accessory: 102,
  };
  return { w: side[category], h: side[category] };
}

/** How much of a drawn piece's square its drawing fills. Photos fill their box. */
const DRAWN: Record<Category, readonly [number, number]> = {
  dress: [0.62, 0.92],
  set: [0.6, 0.84],
  bottom: [0.5, 0.78],
  top: [0.68, 0.74],
  layer: [0.78, 0.78],
  shoes: [0.76, 0.4],
  swim: [0.58, 0.84],
  bag: [0.6, 0.66],
  accessory: [0.76, 0.6],
};

export interface Placeable {
  id: string;
  category: Category;
  /** Drawn in its colour rather than photographed. */
  drawn?: boolean;
}

type Anchor = readonly [number, number];

/** Good places for each kind, best first, as centres on the board. */
const WITH_DRESS: Partial<Record<Category, readonly Anchor[]>> = {
  dress: [[106, 124]],
  set: [[106, 124]],
  layer: [
    [262, 72],
    [262, 170],
  ],
  shoes: [
    [272, 192],
    [270, 60],
  ],
  bag: [
    [290, 58],
    [284, 180],
  ],
  accessory: [
    [280, 54],
    [214, 200],
  ],
  swim: [[258, 84]],
};
const WITH_PARTS: Partial<Record<Category, readonly Anchor[]>> = {
  swim: [
    [96, 120],
    [170, 150],
  ],
  bottom: [
    [272, 122],
    [90, 130],
  ],
  layer: [
    [82, 70],
    [170, 66],
  ],
  top: [
    [162, 136],
    [104, 92],
  ],
  shoes: [
    [58, 194],
    [180, 196],
    [276, 196],
  ],
  bag: [
    [176, 192],
    [54, 60],
  ],
  accessory: [
    [168, 50],
    [56, 50],
    [176, 200],
  ],
};
/** Anywhere else, for a third pair of shoes or a second bag. */
const ANYWHERE: readonly Anchor[] = [45, 128, 212, 296].flatMap((x) =>
  [52, 124, 196].map((y) => [x, y] as const),
);
const ORDER: readonly Category[] = [
  "dress",
  "set",
  "bottom",
  "swim",
  "layer",
  "top",
  "shoes",
  "accessory",
  "bag",
];

/** Each piece leans a little, the same way every time, like stickers pressed on by hand. */
export function leanOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 9) - 4) * 0.9;
}

/** The part of the board a piece really covers. */
function bodyOf(p: Placeable, among: number): Box {
  const box = boxFor(p.category, p.drawn, among);
  if (!p.drawn) return box;
  const [w, h] = DRAWN[p.category];
  return { w: box.w * w, h: box.h * h };
}

/** Pieces of one outfit may overlap this much before it counts, like stickers do. */
const TOUCHING = 0.14;

interface Placed {
  x: number;
  y: number;
  box: Box;
}

function overlap(a: Placed, b: Placed): number {
  const w = Math.min(a.x + a.box.w / 2, b.x + b.box.w / 2) - Math.max(a.x - a.box.w / 2, b.x - b.box.w / 2);
  const h = Math.min(a.y + a.box.h / 2, b.y + b.box.h / 2) - Math.max(a.y - a.box.h / 2, b.y - b.box.h / 2);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Keeps a piece's box on the board. */
export function keepOnBoard(x: number, y: number, box: Box): Anchor {
  const clamp = (v: number, half: number, size: number) =>
    half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, v));
  return [clamp(x, box.w / 2, BOARD.w), clamp(y, box.h / 2, BOARD.h)];
}

/**
 * A spot for every piece. Spots in `fixed` are the person's own and are returned as they are; a look nobody has
 * touched sits in the middle of the board.
 */
export function arrangeLook(
  pieces: readonly Placeable[],
  fixed: Readonly<Record<string, Spot>> = {},
): Record<string, Spot> {
  const anchors = pieces.some((p) => p.category === "dress" || p.category === "set")
    ? WITH_DRESS
    : WITH_PARTS;
  const out: Record<string, Spot> = {};
  const placed: Placed[] = [];
  for (const p of pieces) {
    const own = fixed[p.id];
    if (!own) continue;
    out[p.id] = own;
    placed.push({ x: own.x * BOARD.w, y: own.y * BOARD.h, box: bodyOf(p, pieces.length) });
  }
  const untouched = placed.length === 0;
  const rest = pieces
    .filter((p) => !fixed[p.id])
    .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  for (const p of rest) {
    const box = bodyOf(p, pieces.length);
    const choices = [...(anchors[p.category] ?? []), ...ANYWHERE];
    let best: Placed | null = null;
    let least = Infinity;
    choices.forEach(([ax, ay], i) => {
      const [x, y] = keepOnBoard(ax, ay, box);
      const here = { x, y, box };
      const covered = placed.reduce(
        (sum, q) =>
          sum + Math.max(0, overlap(here, q) / Math.min(box.w * box.h, q.box.w * q.box.h) - TOUCHING),
        0,
      );
      // A small cost for each step down the list, so the usual place wins unless it's really taken.
      const cost = covered + i * 0.05;
      if (cost < least) {
        least = cost;
        best = here;
      }
    });
    const spot = best as Placed | null;
    if (!spot) continue;
    placed.push(spot);
    out[p.id] = { x: spot.x / BOARD.w, y: spot.y / BOARD.h, r: leanOf(p.id) };
  }
  if (untouched && placed.length > 0) {
    const middle = (axis: "x" | "y", side: "w" | "h") =>
      (Math.min(...placed.map((p) => p[axis] - p.box[side] / 2)) +
        Math.max(...placed.map((p) => p[axis] + p.box[side] / 2))) /
      2;
    const dx = 0.5 - middle("x", "w") / BOARD.w;
    const dy = 0.5 - middle("y", "h") / BOARD.h;
    for (const [id, s] of Object.entries(out)) out[id] = { ...s, x: s.x + dx, y: s.y + dy };
  }
  return out;
}
