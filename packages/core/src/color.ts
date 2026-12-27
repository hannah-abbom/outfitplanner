import { COLORS } from "./closet";

/*
 * Naming the colour of a piece from its cut-out (WRD-08), so a new photo arrives with a first guess. Distance is
 * measured in CIELAB, where equal steps look about equally different.
 */

type Rgb = readonly [number, number, number];

function lab([r, g, b]: Rgb): Rgb {
  const lin = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const x = (0.4124 * lin[0] + 0.3576 * lin[1] + 0.1805 * lin[2]) / 0.95047;
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  const z = (0.0193 * lin[0] + 0.1192 * lin[1] + 0.9505 * lin[2]) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

const hex = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const NAMED = Object.entries(COLORS).map(([name, h]) => ({ name, lab: lab(hex(h)) }));

export function nearestColor(rgb: Rgb): string {
  const [l, a, b] = lab(rgb);
  let best = NAMED[0]!;
  let least = Infinity;
  for (const n of NAMED) {
    // Shade counts for less than hue: a piece photographed in shadow is still its own colour.
    const d = 0.5 * (n.lab[0] - l) ** 2 + (n.lab[1] - a) ** 2 + (n.lab[2] - b) ** 2;
    if (d < least) {
      least = d;
      best = n;
    }
  }
  return best.name;
}

/**
 * The colour of a cut-out: the name most of its solid pixels go by. Takes RGBA bytes as a canvas gives them. Null when
 * there's hardly a pixel to go on.
 */
export function colorOfPixels(rgba: ArrayLike<number>, sample = 1500): string | null {
  const pixels = Math.floor(rgba.length / 4);
  const step = Math.max(1, Math.floor(pixels / sample));
  const votes = new Map<string, number>();
  let counted = 0;
  for (let i = 0; i < pixels; i += step) {
    if ((rgba[i * 4 + 3] ?? 0) < 200) continue;
    const name = nearestColor([rgba[i * 4] ?? 0, rgba[i * 4 + 1] ?? 0, rgba[i * 4 + 2] ?? 0]);
    votes.set(name, (votes.get(name) ?? 0) + 1);
    counted++;
  }
  if (counted < 20) return null;
  return [...votes].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
}

/** The outline for a drawing in this colour: a darker shade of it, or null when it's too pale to show one. */
export function edgeOf(colour: string): string | null {
  const [r, g, b] = hex(colour);
  if (lab([r, g, b])[0] > 84) return null;
  // Near-black gets a lighter edge, so its seams still show.
  const by = lab([r, g, b])[0] < 22 ? (v: number) => v + 70 : (v: number) => v * 0.62;
  return `#${[r, g, b].map((v) => Math.round(by(v)).toString(16).padStart(2, "0")).join("")}`;
}
