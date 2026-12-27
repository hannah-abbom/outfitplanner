import { storeImage } from "@/lib/images";

/** Pictures just made or picked are put in the device's image store; one that's stored already is left alone. */
export async function keepImage(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  return src.startsWith("data:") || src.startsWith("blob:") ? storeImage(src) : src;
}
