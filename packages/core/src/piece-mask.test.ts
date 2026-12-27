import { describe, expect, it } from "vitest";

import { dropSpecks, pieceMask } from "./piece-mask";

const W = 80;
const H = 100;
type Box = [x0: number, y0: number, x1: number, y1: number];

function mask(...boxes: Box[]): Float32Array {
  const m = new Float32Array(W * H);
  for (const [x0, y0, x1, y1] of boxes) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[y * W + x] = 1;
  }
  return m;
}
const at = (m: Float32Array | null, x: number, y: number) => m?.[y * W + x] ?? -1;

const legs: Box[] = [
  [20, 10, 60, 30],
  [20, 30, 34, 90],
  [46, 30, 60, 90],
];
const gap: Box = [34, 30, 46, 90];

describe("pieceMask", () => {
  it("leaves out the floor between trouser legs when only the middle point picked it up", () => {
    const m = pieceMask([mask(...legs, gap), mask(...legs), mask(...legs)], W, H);
    expect(at(m, 25, 60)).toBe(1);
    expect(at(m, 40, 60)).toBe(0); // gone, not a faint smudge
  });

  it("ignores a mask of the background, which runs off the edges of the photo", () => {
    const floor = mask([0, 0, W, 10], [0, 0, 20, H], [60, 0, W, H]);
    const m = pieceMask([floor, floor, mask(...legs)], W, H);
    expect(at(m, 5, 50)).toBe(0);
    expect(at(m, 25, 60)).toBe(1);
  });

  it("keeps both shoes of a pair", () => {
    const left = mask([10, 20, 32, 80]);
    const right = mask([48, 20, 70, 80]);
    const m = pieceMask([left, right, right, left, right], W, H);
    expect(at(m, 20, 50)).toBe(1);
    expect(at(m, 60, 50)).toBe(1);
    expect(at(m, 40, 50)).toBe(0);
  });

  it("does not add something found only once, or much smaller than the piece", () => {
    const shirt = mask([10, 10, 50, 60]);
    const once = mask([10, 65, 50, 95]);
    const label = mask([60, 70, 75, 85]);
    const m = pieceMask([shirt, shirt, shirt, once, label, label], W, H);
    expect(at(m, 30, 80)).toBe(0);
    expect(at(m, 65, 75)).toBe(0);
  });

  it("gives null when every point found only background", () => {
    expect(pieceMask([mask([0, 0, W, H]), mask()], W, H)).toBeNull();
    expect(pieceMask([], W, H)).toBeNull();
  });
});

describe("dropSpecks", () => {
  it("clears stray specks and keeps both halves of a bikini", () => {
    const m = dropSpecks(mask([20, 10, 60, 30], [25, 60, 55, 80], [70, 90, 74, 94]), W, H);
    expect(at(m, 40, 20)).toBe(1);
    expect(at(m, 40, 70)).toBe(1);
    expect(at(m, 71, 91)).toBe(0);
  });
});
