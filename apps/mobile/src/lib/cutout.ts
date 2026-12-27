/*
 * Cutting a piece out of its photo, as a sticker. The web build does it on the device with MediaPipe (cutout.web.ts).
 * The phone app will use the system's own subject lifting (Apple Vision, Google ML Kit) once it has a development
 * build; until then there is no cut-out on the phone and photos show framed.
 */

export interface Point {
  /** 0 to 1 across the photo. */
  x: number;
  y: number;
}

export interface Cut {
  /** A transparent PNG of the piece with a white die-cut border. */
  uri: string;
  /** How many separate things of about the same size are in it: one shoe or two. */
  count: number;
  /** The colour most of it is. */
  color: string | null;
}

export interface CutFrom {
  /** Cut out what's at this point. Without one, it finds the piece by itself. */
  at?: Point | undefined;
  /** More things to put in the same sticker, like the other shoe. */
  plus?: Point[] | undefined;
}

export const canCutOut = false;

/** The piece as a sticker, or null when nothing could be lifted out. */
export async function cutOut(_src: string, _from?: CutFrom): Promise<Cut | null> {
  return null;
}

/** Starts loading the cut-out runtime ahead of time, so the first sticker is quicker. */
export function warmUpCutOut(): void {}
