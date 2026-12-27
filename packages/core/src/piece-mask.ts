/*
 * Finding the piece in a photo of clothes (WRD-07). The segmenter lifts out whatever is under one point, and one
 * point is easy to fool: the middle of a pair of jeans is often the floor between the legs. So the photo is tried
 * from several points, the answers that are really background are thrown out, and the rest vote. Pure array maths, so
 * the same rules can run wherever the masks come from.
 *
 * A mask is one confidence (0 to 1) per pixel, row by row.
 */

/** Where to try, 0 to 1 across the photo. Off-centre points land on a trouser leg or on one shoe of a pair. */
export const SEED_POINTS = [
  { x: 0.5, y: 0.5 },
  { x: 0.5, y: 0.3 },
  { x: 0.5, y: 0.7 },
  { x: 0.32, y: 0.5 },
  { x: 0.68, y: 0.5 },
  { x: 0.36, y: 0.72 },
  { x: 0.64, y: 0.72 },
  { x: 0.36, y: 0.3 },
  { x: 0.64, y: 0.3 },
] as const;

const STEP = 4; // masks are compared on every fourth pixel each way, which is plenty and sixteen times quicker
const MIN_AREA = 0.015;
const MAX_AREA = 0.8;
/** Bedspreads and floors run off the edges of the photo; a piece of clothing mostly doesn't. */
const MAX_EDGE = 0.2;
const SAME = 0.6;
const APART = 0.1;

interface Shape {
  on: Uint8Array;
  area: number;
}

function shapeOf(mask: Float32Array, w: number, h: number): { shape: Shape; share: number; edge: number } {
  const cols = Math.ceil(w / STEP);
  const rows = Math.ceil(h / STEP);
  const on = new Uint8Array(cols * rows);
  let area = 0;
  let edge = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((mask[r * STEP * w + c * STEP] ?? 0) <= 0.5) continue;
      on[r * cols + c] = 1;
      area++;
      if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) edge++;
    }
  }
  return { shape: { on, area }, share: area / on.length, edge: edge / (2 * (cols + rows) - 4) };
}

/** How much two shapes overlap: 1 for the same shape, 0 for no shared pixel. */
function overlap(a: Shape, b: Shape): number {
  let both = 0;
  for (let i = 0; i < a.on.length; i++) both += (a.on[i] ?? 0) & (b.on[i] ?? 0);
  return both / Math.max(1, a.area + b.area - both);
}

/** The middle vote at each pixel. Unlike an average, a few wrong masks leave no faint smudge behind. */
function middle(masks: Float32Array[]): Float32Array {
  const out = new Float32Array(masks[0]?.length ?? 0);
  const votes = new Float32Array(masks.length);
  const mid = Math.floor((masks.length - 1) / 2);
  for (let i = 0; i < out.length; i++) {
    for (let m = 0; m < masks.length; m++) votes[m] = masks[m]?.[i] ?? 0;
    out[i] = votes.sort()[mid] ?? 0;
  }
  return out;
}

/**
 * One mask for the piece from the masks of several points, or null when they were all background. Two separate things
 * of about the same size, each found more than once, are a pair (shoes), and both are kept.
 */
export function pieceMask(masks: Float32Array[], w: number, h: number): Float32Array | null {
  const groups: { shape: Shape; masks: Float32Array[] }[] = [];
  for (const mask of masks) {
    const { shape, share, edge } = shapeOf(mask, w, h);
    if (share < MIN_AREA || share > MAX_AREA || edge > MAX_EDGE) continue;
    const group = groups.find((g) => overlap(g.shape, shape) >= SAME);
    if (group) group.masks.push(mask);
    else groups.push({ shape, masks: [mask] });
  }
  groups.sort((a, b) => b.masks.length - a.masks.length || b.shape.area - a.shape.area);
  const [first, ...rest] = groups;
  if (!first) return null;
  const piece = middle(first.masks);

  const other = rest.find((g) => {
    const ratio = g.shape.area / first.shape.area;
    return g.masks.length > 1 && ratio > 0.5 && ratio < 2 && overlap(g.shape, first.shape) < APART;
  });
  if (other) {
    const second = middle(other.masks);
    for (let i = 0; i < piece.length; i++) piece[i] = Math.max(piece[i] ?? 0, second[i] ?? 0);
  }
  return piece;
}

/** Which connected part each pixel belongs to (0 for none), and how big each part is. */
function partsOf(mask: Float32Array, w: number, h: number): { part: Int32Array; sizes: number[] } {
  const part = new Int32Array(mask.length);
  const sizes = [0];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (part[start] || (mask[start] ?? 0) <= 0.3) continue;
    const id = sizes.length;
    let size = 0;
    part[start] = id;
    stack.push(start);
    for (let i = stack.pop(); i !== undefined; i = stack.pop()) {
      size++;
      const x = i % w;
      const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const n of next) {
        if (n < 0 || n >= w * h || part[n] || (mask[n] ?? 0) <= 0.3) continue;
        part[n] = id;
        stack.push(n);
      }
    }
    sizes.push(size);
  }
  return { part, sizes };
}

/** Clears stray specks: anything not connected to the piece and smaller than `keep` of its largest part. */
export function dropSpecks(mask: Float32Array, w: number, h: number, keep = 0.05): Float32Array {
  const { part, sizes } = partsOf(mask, w, h);
  const least = Math.max(0, ...sizes) * keep;
  return mask.map((v, i) => ((sizes[part[i] ?? 0] ?? 0) >= least && part[i] ? v : 0));
}

/** How many things of about the same size a mask holds: 1 for a dress, 2 for a pair of shoes that don't touch. */
export function countPieces(mask: Float32Array, w: number, h: number): number {
  const { sizes } = partsOf(mask, w, h);
  const most = Math.max(0, ...sizes);
  return most ? sizes.filter((s) => s >= most * 0.4).length : 0;
}
