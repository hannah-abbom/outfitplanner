import { readProductPage, type ClosetItem, type ProductPage } from "@trip/core";
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

import { shrink } from "@/lib/images";

/*
 * Getting clothes in (WRD-01 to WRD-03): a photo of the piece, a screenshot of an order or a product page, or a link
 * to the product. Photos are copied into the app's own folder so they stay when the camera roll changes.
 */

export class CaptureError extends Error {}

export type Draft = Partial<ClosetItem>;

let handed: { id: string; drafts: Draft[] } | null = null;
/**
 * Hands new pieces to the next screen without squeezing photos into its address: put the id this gives back there
 * instead. Reading doesn't use them up, because React may prepare a screen twice before showing it.
 */
export function handOver(drafts: Draft[]): string {
  const id = `new-${Date.now().toString(36)}`;
  handed = { id, drafts };
  return id;
}
export const handedOver = (id: string | undefined): Draft[] =>
  handed && handed.id === id ? handed.drafts : [];

async function keep(a: ImagePicker.ImagePickerAsset, i: number): Promise<string> {
  if (Platform.OS === "web")
    return shrink(a.base64 ? `data:${a.mimeType ?? "image/jpeg"};base64,${a.base64}` : a.uri);
  const dir = new Directory(Paths.document, "closet");
  if (!dir.exists) dir.create({ intermediates: true });
  const ext = (a.fileName?.split(".").pop() ?? "jpg").toLowerCase();
  const dest = new File(dir, `${Date.now().toString(36)}-${i}.${ext}`);
  await new File(a.uri).copy(dest);
  return dest.uri;
}

/** More than this at once and the sorting that follows stops being quick. */
export const MOST_PHOTOS = 20;

async function drafts(res: ImagePicker.ImagePickerResult, from: "library" | "camera"): Promise<Draft[]> {
  const out: Draft[] = [];
  // One after another: a phone browser can run out of memory opening twenty photos together.
  for (const [i, a] of (res.assets ?? []).slice(0, MOST_PHOTOS).entries()) {
    const screenshot =
      from === "library" && (/screenshot/i.test(a.fileName ?? "") || a.mimeType === "image/png");
    out.push({ image: await keep(a, i), source: screenshot ? "screenshot" : "photo" });
  }
  return out;
}

/** A photo from the camera. Null when cancelled. */
export async function takePhoto(): Promise<Draft | null> {
  if (Platform.OS !== "web") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new CaptureError("Allow camera access in Settings to photograph your clothes.");
  }
  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.7,
    base64: Platform.OS === "web",
  });
  return (await drafts(res, "camera"))[0] ?? null;
}

/** Photos or screenshots from the library, as many as they like. Empty when cancelled. */
export async function pickPhotos(): Promise<Draft[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.7,
    allowsMultipleSelection: true,
    selectionLimit: MOST_PHOTOS,
    orderedSelection: true,
    base64: Platform.OS === "web",
  });
  return drafts(res, "library");
}

/**
 * What a product link says the piece is. Works for shops whose pages carry product data, which most do; some
 * block apps entirely, and then a screenshot is the way in.
 */
export async function readLink(raw: string): Promise<Draft & ProductPage> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new CaptureError("That doesn’t look like a link. Copy it from the shop’s Share button.");
  }
  if (Platform.OS === "web")
    throw new CaptureError("Links work in the phone app. Here, add a screenshot instead.");
  let html: string;
  try {
    const res = await fetch(url.toString(), { headers: { Accept: "text/html" } });
    if (!res.ok)
      throw new CaptureError(`The shop answered ${res.status}. A screenshot of the product works too.`);
    html = await res.text();
  } catch (e) {
    if (e instanceof CaptureError) throw e;
    throw new CaptureError("Couldn’t reach that shop. Check your connection, or add a screenshot.");
  }
  const page = readProductPage(html, url.toString());
  if (!page)
    throw new CaptureError("That page didn’t say what the product is. A screenshot works for any shop.");
  return { ...page, link: url.toString(), source: "link" };
}
