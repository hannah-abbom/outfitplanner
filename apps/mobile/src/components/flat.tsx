import { COLORS, edgeOf, garmentOf, isStriped, type Category, type Garment } from "@trip/core";
import { useId } from "react";
import Svg, { Defs, G, Path, Pattern, Rect } from "react-native-svg";

import { usePalette } from "@/constants/theme";

interface Shape {
  body: string;
  /** Seams and trims, drawn over the body. */
  lines?: string;
  /** Straps and ties: a line with its own white edge. */
  straps?: string;
  /** Parts cut away, showing the card behind. */
  holes?: string;
  /** The square drawn, when it isn't the usual 64-unit grid with room for the white edge. */
  box?: string;
}

const TALL = "-10 -6 84 84";
const ONE_PIECE = "M20 4L24 4Q32 14 40 4L44 4Q42 20 48 34Q38 40 36 54L32 58L28 54Q26 40 16 34Q22 20 20 4Z";

/** A fashion flat for each cut. */
const SHAPES: Record<Garment, Shape> = {
  tank: {
    body: "M20 8Q21 20 14 26V57H50V26Q43 20 44 8H39Q39 21 32 21Q25 21 25 8Z",
    lines: "M14 52H50",
  },
  tee: {
    body: "M23 9Q32 17 41 9L56 17L51 30L45 27V57H19V27L13 30L8 17Z",
    lines: "M21 11Q32 22 43 11M19 27V19M45 27V19",
  },
  shirt: { body: "M23 9l9 5 9-5 13 8-4 11-6-3v31H20V25l-6 3-4-11z", lines: "M32 14v42M27 10l5 9 5-9" },
  bra: { body: "M19 14H24Q25 27 32 28Q39 27 40 14H45Q45 25 51 31V46H13V31Q19 25 19 14Z", lines: "M13 40H51" },
  knit: {
    body: "M24 10Q32 16 40 10L50 15L58 45L50 48L45 31V57H19V31L14 48L6 45L14 15Z",
    lines: "M19 52H45M22 11Q32 20 42 11M8 40L16 43M56 40L48 43",
  },
  trousers: { body: "M20 6h24l4 52H36l-4-32-4 32H16z", lines: "M20 11h24M32 11v15" },
  jeans: {
    body: "M20 6h24l3 52H36l-4-32-4 32H17z",
    lines: "M20 11h24M32 11v15M20 18q6 0 7-7M44 18q-6 0-7-7M17 54h11M36 54h11",
  },
  leggings: { body: "M22 6h20l1 24-3 28h-6l-2-29-2 29h-6l-3-28z", lines: "M22 13h20" },
  shorts: { body: "M18 15H46L52 47H35L32 31L29 47H12Z", lines: "M18 21H46M32 21V31M12 43H29M35 43H52" },
  skirt: { body: "M22 10H42L54 54H10Z", lines: "M21 15H43M28 22L24 54M36 22L40 54" },
  slip: { body: "M24 4H40L42 16Q38 22 44 30L52 68H12L20 30Q26 22 22 16Z", box: TALL },
  strappy: {
    body: "M20 14H44L47 28L56 68H8L17 28Z",
    straps: "M22 14V3M42 14V3",
    lines: "M17 28H47",
    box: TALL,
  },
  sleeved: { body: "M23 4Q32 10 41 4L52 14L46 20L44 18V28L54 68H10L20 28V18L18 20L12 14Z", box: TALL },
  wrap: {
    body: "M22 4Q32 14 42 4L50 12L46 16L44 14L46 30L50 68H14L18 30L20 14L18 16L14 12Z",
    lines: "M24 7L45 31M40 7L31 16M18 30L46 30",
    box: TALL,
  },
  "shorts-set": {
    body: "M24 7l8 3 8-3 10 6-3 7-5-2v10H22V18l-5 2-3-7zM21 33h22l3 20H35l-3-10-3 10H18z",
    lines: "M21 37h22M32 10v18",
  },
  "trouser-set": {
    body: "M24 4l8 3 8-3 10 6-3 7-5-2v11H22V15l-5 2-3-7zM22 30h20l4 38h-9l-5-24-5 24h-9z",
    lines: "M22 34h20M32 7v19",
    box: TALL,
  },
  cardigan: {
    body: "M24 12c2-6 14-6 16 0l10 4 6 30-8 2-2-18v28H18V30l-2 18-8-2 6-30z",
    lines: "M32 18v40M26 12c2 4 10 4 12 0",
  },
  jacket: {
    body: "M24 9L32 12L40 9L51 15L57 46L49 48L46 30V55H18V30L15 48L7 46L13 15Z",
    lines: "M32 20V55M24 9L32 20L40 9M21 43H28M36 43H43M18 50H46",
  },
  coat: {
    body: "M24 6L32 9L40 6L51 12L56 42L49 44L46 26L49 68H15L18 26L15 44L8 42L13 12Z",
    lines: "M32 18V68M24 6L32 18L40 6M17 38H47",
    box: TALL,
  },
  sneaker: { body: "M7 41c7 0 11-7 17-9l6 6c6 2 19 2 27 5v7H7z", lines: "M7 45h50" },
  sandal: { body: "M7 45Q20 40 33 39Q47 41 57 45V50H7Z", straps: "M18 42Q24 25 34 39M34 39Q42 28 48 42" },
  heel: { body: "M7 48C19 47 27 32 44 21C50 25 53 30 53 36L55 53H51L47 39C39 41 33 52 24 53H7Z" },
  boot: { body: "M21 7H40V34Q54 37 57 47V55H20Z", lines: "M20 51H57M21 12H40" },
  "one-piece": { body: ONE_PIECE, box: "-2 -4 68 68" },
  trikini: {
    body: ONE_PIECE,
    holes: "M23 25a3.5 6 0 1 0 .01 0ZM41 25a3.5 6 0 1 0 .01 0Z",
    box: "-2 -4 68 68",
  },
  bikini: {
    body: "M12 6L30 22L10 26ZM52 6L34 22L54 26ZM14 40H50L42 54Q32 58 22 54Z",
    lines: "M30 22H34",
    box: "-2 -3 68 68",
  },
  bag: { body: "M15 26h34l-3 28H18z", straps: "M24 27c0-18 16-18 16 0" },
  hat: {
    body: "M21 36c0-14 5-17 11-17s11 3 11 17c8 .6 13 2 13 4 0 4-11 6-24 6S8 44 8 40c0-2 5-3.400 13-4z",
    lines: "M21 36c5 2.500 17 2.500 22 0M21 31c5 2.500 17 2.500 22 0",
  },
  pareo: {
    body: "M13 12Q32 21 51 12L56 52Q43 45 32 55Q21 45 8 52Z",
    lines: "M24 17Q27 33 20 47M40 17Q37 33 44 47",
  },
  sunglasses: {
    body: "M6 24H27Q29 24 28 31Q26 42 17 42Q8 42 6 31ZM37 24H58V31Q56 42 47 42Q38 42 36 31Q35 24 37 24Z",
    straps: "M28 28Q32 25 36 28",
  },
  necklace: { body: "M32 45a5 6 0 1 0 .01 0Z", straps: "M14 9Q15 45 32 45Q49 45 50 9" },
};

/** The drawing, with a white die-cut edge so it sits among photo stickers as one of them. */
export function Flat({
  category,
  name,
  color,
  size = 56,
}: {
  category: Category;
  /** Says which cut to draw. */
  name: string;
  color: string | null;
  size?: number;
}) {
  const c = usePalette();
  const stripes = `stripes${useId().replace(/[^a-z0-9]/gi, "")}`;
  const shape = SHAPES[garmentOf({ category, name })];
  const known = color ? COLORS[color] : undefined;
  const fill = known ?? c.sticker;
  const edge = (known && edgeOf(known)) ?? c.ink;
  const striped = isStriped(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox={shape.box ?? "-4 -4 72 72"}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      {striped && (
        <Defs>
          <Pattern id={stripes} width={6} height={6} patternUnits="userSpaceOnUse">
            <Rect width={6} height={6} fill={c.sticker} />
            <Rect width={3} height={6} fill={known ?? c.drawn} />
          </Pattern>
        </Defs>
      )}
      <G fill="none" strokeLinejoin="round" strokeLinecap="round">
        {shape.straps && <Path d={shape.straps} stroke={c.sticker} strokeWidth={8} />}
        <Path d={shape.body} fill={c.sticker} stroke={c.sticker} strokeWidth={8} />
        {shape.straps && <Path d={shape.straps} stroke={edge} strokeWidth={2} />}
        <Path d={shape.body} fill={striped ? `url(#${stripes})` : fill} stroke={edge} strokeWidth={1.3} />
        {shape.lines && <Path d={shape.lines} stroke={edge} strokeWidth={1} />}
        {shape.holes && <Path d={shape.holes} fill={c.sticker} stroke={edge} strokeWidth={1.1} />}
      </G>
    </Svg>
  );
}
