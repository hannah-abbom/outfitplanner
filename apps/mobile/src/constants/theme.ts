import type { SkyLight, StopTone } from "@trip/core";
import { useWindowDimensions } from "react-native";

/*
 * Postcard: light cream paper, plum ink, and a colour pair for every stop of a trip. Pink marks what needs you, so it
 * stays rare. There is one theme, light: the paper is the point of it.
 */
const postcard = {
  paper: "#fffbf2",
  surface: "#f8f0de",
  sunk: "#f8f0de",
  ink: "#54152b",
  muted: "#5d4923",
  /** Placeholders and things that are off. Still readable on paper. */
  faint: "#7f6b3f",
  line: "#eadfc8",
  /** The edge of the tab bar and other floating things. */
  edge: "#e3d6bb",
  /** Drawn lines: the dial, the timeline. */
  drawn: "#d8ccb2",
  dot: "#b8a98a",
  mustard: "#9e8c44",
  accent: "#54152b",
  accentSoft: "#f6ebef",
  onAccent: "#fffbf2",
  /** What needs you: something to buy, a missing booking, a photo to check. */
  alert: "#e2a3a5",
  onAlert: "#54152b",
  button: "#54152b",
  onButton: "#fffbf2",
  scrim: "rgba(50,14,27,0.5)",
  /** Photo stickers keep a white die-cut edge, like the real thing. */
  sticker: "#ffffff",
  stickerShadow: "rgba(84,21,43,0.22)",
  liftShadow: "rgba(20,12,24,0.35)",
  floatShadow: "rgba(84,21,43,0.14)",
  /** Plum cards, like tonight's plan. */
  onPlum: "#fffbf2",
  onPlumMuted: "#f0dfe4",
  onPlumAccent: "#e2a3a5",
  /** The flight screen is night sky. */
  pass: "#1f3c66",
  onPass: "#fffbf2",
  passMuted: "#b1b4d5",
  passLine: "#3f5a86",
  passCard: "#2a4874",
};

export type Palette = typeof postcard;

export function usePalette(): Palette {
  return postcard;
}

/** Each stop's colour pair, the same everywhere: its label, its looks, its dot in the closet. */
export const TONES: Readonly<Record<StopTone, { ground: string; ink: string }>> = {
  night: { ground: "#1f3c66", ink: "#b1b4d5" },
  wine: { ground: "#54152b", ink: "#e2a3a5" },
  sky: { ground: "#b1b4d5", ink: "#1f3c66" },
  bush: { ground: "#5d4923", ink: "#ece296" },
  sun: { ground: "#ece296", ink: "#5d4923" },
  shell: { ground: "#e2a3a5", ink: "#1f3c66" },
  paper: { ground: "#f8f0de", ink: "#54152b" },
};

/** The light at each part of the day, for the strip on Home. */
export const LIGHT: Readonly<Record<SkyLight, string>> = {
  night: "#1f3c66",
  dawn: "#e2a3a5",
  day: "#b1b4d5",
  gold: "#ece296",
  sunset: "#e2a3a5",
  dusk: "#54152b",
};

export type Wash = readonly (readonly [offset: number, color: string])[];

/** Skies, top to bottom. `ink` is what reads on them. */
export const SKIES = {
  clear: {
    wash: [
      [0, "#b1b4d5"],
      [0.55, "#d9cfb9"],
      [1, "#ece296"],
    ],
    ink: "#1f3c66",
  },
  cloud: {
    wash: [
      [0, "#b1b4d5"],
      [0.5, "#d3d3e4"],
      [1, "#c0c2dc"],
    ],
    ink: "#1f3c66",
  },
  hot: {
    wash: [
      [0, "#ece296"],
      [0.6, "#ecc9a0"],
      [1, "#e2a3a5"],
    ],
    ink: "#1f3c66",
  },
  day: {
    wash: [
      [0, "#8f96c6"],
      [0.46, "#b1b4d5"],
      [0.82, "#e9d9a4"],
      [1, "#ece296"],
    ],
    ink: "#1f3c66",
  },
  dawn: {
    wash: [
      [0, "#b1b4d5"],
      [0.5, "#e2c0c6"],
      [1, "#ece296"],
    ],
    ink: "#1f3c66",
  },
  sunset: {
    wash: [
      [0, "#b1b4d5"],
      [0.45, "#e2a3a5"],
      [1, "#ece296"],
    ],
    ink: "#54152b",
  },
  dusk: {
    wash: [
      [0, "#1f3c66"],
      [0.6, "#54152b"],
      [1, "#8a4a58"],
    ],
    ink: "#fffbf2",
  },
  night: {
    wash: [
      [0, "#142a4a"],
      [0.7, "#1f3c66"],
      [1, "#3b3f6b"],
    ],
    ink: "#fffbf2",
  },
} as const satisfies Record<string, { wash: Wash; ink: string }>;
export type SkyName = keyof typeof SKIES;

export const Fonts = {
  /** Basteleur Moonlight: titles, place names, the big numbers. */
  title: "Basteleur",
  /** Interlope: short asides, written by hand. */
  hand: "Interlope",
  /** Lineal: small spaced capitals. */
  caps: "LinealLight",
  capsStrong: "Lineal",
  /** Apfel Grotezk: everything you read. */
  body: "ApfelGrotezk",
  medium: "ApfelGrotezkMedium",
  /** Le Murmure: destination names on labels, and nowhere else. */
  label: "LeMurmure",
} as const;

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 10, md: 14, lg: 22, pill: 999 } as const;

/** On a tablet or a desktop browser the app keeps to a phone's width, in the middle. */
export const MAX_WIDTH = 480;
export function useAppWidth(): number {
  return Math.min(useWindowDimensions().width, MAX_WIDTH);
}
