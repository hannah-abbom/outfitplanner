import { describe, expect, it } from "vitest";
import { garmentOf, isStriped } from "./garment";

describe("drawing a piece from its name", () => {
  it.each([
    ["top", "Black Zara tank", "tank"],
    ["top", "T-shirt", "tee"],
    ["top", "Green sports bra", "bra"],
    ["top", "Linen shirt", "shirt"],
    ["bottom", "Jean shorts", "shorts"],
    ["bottom", "Blue jeans", "jeans"],
    ["bottom", "Linen pants", "trousers"],
    ["dress", "Wrap dress", "wrap"],
    ["dress", "White sundress", "strappy"],
    ["set", "Shorts and shirt set", "shorts-set"],
    ["set", "Brown set", "trouser-set"],
    ["layer", "Green jacket", "jacket"],
    ["layer", "Cream cardigan", "cardigan"],
    ["shoes", "Leather sandals", "sandal"],
    ["swim", "Blue trikini", "trikini"],
    ["swim", "Swimsuit", "one-piece"],
    ["accessory", "Beach cover-up", "pareo"],
    ["accessory", "Straw hat", "hat"],
  ] as const)("%s: %s is drawn as a %s", (category, name, drawn) => {
    expect(garmentOf({ category, name })).toBe(drawn);
  });

  it("draws the same piece the same way every time, and dresses in more than one way", () => {
    const names = ["Ganni dress", "Blue dress", "Pink dress", "Party dress", "Green dress", "Long dress"];
    const drawn = names.map((name) => garmentOf({ category: "dress", name }));
    expect(names.map((name) => garmentOf({ category: "dress", name }))).toEqual(drawn);
    expect(new Set(drawn).size).toBeGreaterThan(1);
  });

  it("knows a stripe", () => {
    expect(isStriped("Striped pink dress")).toBe(true);
    expect(isStriped("Strappy dress")).toBe(false);
  });
});
