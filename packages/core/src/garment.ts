import type { Category } from "./closet";

/*
 * How a piece with no photo is drawn (WRD-04). The kind says where it's worn; the name often says more, so a tank
 * isn't drawn as a shirt and shorts aren't drawn as trousers.
 */

export const GARMENTS = [
  "tank",
  "tee",
  "shirt",
  "bra",
  "knit",
  "trousers",
  "jeans",
  "leggings",
  "shorts",
  "skirt",
  "slip",
  "strappy",
  "sleeved",
  "wrap",
  "shorts-set",
  "trouser-set",
  "cardigan",
  "jacket",
  "coat",
  "sneaker",
  "sandal",
  "heel",
  "boot",
  "one-piece",
  "trikini",
  "bikini",
  "bag",
  "hat",
  "pareo",
  "sunglasses",
  "necklace",
] as const;
export type Garment = (typeof GARMENTS)[number];

/** First match wins, so the more telling words come first. */
const BY_NAME: Record<Category, readonly (readonly [RegExp, Garment])[]> = {
  top: [
    [/\b(sports bra|bralette|bra|bandeau|crop)\b/, "bra"],
    [/\b(tank|cami|camisole|halter|vest|singlet)\b/, "tank"],
    [/\b(t-?shirt|tee)\b/, "tee"],
    [/\b(sweater|jumper|knit|sweatshirt|hoodie|turtleneck|long[- ]sleeved?)\b/, "knit"],
  ],
  bottom: [
    [/\bshorts\b/, "shorts"],
    [/\bskirts?\b/, "skirt"],
    [/\bleggings?\b/, "leggings"],
    [/\b(jeans?|denim)\b/, "jeans"],
  ],
  dress: [
    [/\bwrap\b/, "wrap"],
    [/\b(sundress|strappy|cami)\b/, "strappy"],
    [/\b(slip|satin|silk|gown|column)\b/, "slip"],
    [/\b(shirt ?dress|sleeved?|knit|sweater dress)\b/, "sleeved"],
  ],
  set: [[/\bshorts\b/, "shorts-set"]],
  layer: [
    [/\b(coat|trench|mac|parka|raincoat)\b/, "coat"],
    [/\b(jacket|blazer|anorak|bomber|gilet)\b/, "jacket"],
  ],
  shoes: [
    [/\b(boots?|booties)\b/, "boot"],
    [/\b(heels?|pumps?|stilettos?|mules?)\b/, "heel"],
    [/\b(sandals?|slides?|flip[- ]?flops?|espadrilles?|birkenstocks?)\b/, "sandal"],
  ],
  swim: [
    [/\btrikini\b/, "trikini"],
    [/\b(bikini|two[- ]piece)\b/, "bikini"],
  ],
  bag: [],
  accessory: [
    [/\b(pareo|sarong|cover[- ]?up|scarf|shawl|wrap|kaftan)\b/, "pareo"],
    [/\b(sunglasses|sunnies|glasses)\b/, "sunglasses"],
    [/\b(necklace|earrings?|bracelet|jewel(le)?ry|pearls?|hoops?|rings?|watch)\b/, "necklace"],
  ],
};
/** When the name doesn't say. Dresses vary by name, so a row of them isn't one drawing over and over. */
const OTHERWISE: Record<Category, readonly [Garment, ...Garment[]]> = {
  top: ["shirt"],
  bottom: ["trousers"],
  dress: ["slip", "sleeved", "strappy"],
  set: ["trouser-set"],
  layer: ["cardigan"],
  shoes: ["sneaker"],
  swim: ["one-piece"],
  bag: ["bag"],
  accessory: ["hat"],
};

export function garmentOf(piece: { category: Category; name: string }): Garment {
  const name = piece.name.toLowerCase();
  const said = BY_NAME[piece.category].find(([words]) => words.test(name));
  if (said) return said[1];
  const usual = OTHERWISE[piece.category];
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) % 997;
  return usual[n % usual.length] ?? usual[0];
}

/** Whether to draw it with stripes. */
export const isStriped = (name: string): boolean => /\bstrip(ed|es?|y)\b/i.test(name);
