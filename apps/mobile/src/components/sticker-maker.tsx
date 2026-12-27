import type { ClosetItem } from "@trip/core";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { PhotoTap } from "@/components/photo-tap";
import { PieceThumb } from "@/components/piece";
import { Chip, Eyebrow, Muted, Notice, Segmented } from "@/components/ui";
import { Radius, Space, usePalette } from "@/constants/theme";
import { canCutOut, cutOut, type CutFrom, type Point } from "@/lib/cutout";
import { useImageUri } from "@/lib/images";

type Images = Pick<ClosetItem, "image" | "original">;

/**
 * Turns a piece's photo into a sticker (WRD-05): cut out on the device, with a white die-cut edge. Opens on the
 * sticker for a new photo; the photo stays one tap away. Tapping the photo cuts again from there, or adds what was
 * tapped to the same sticker, like the other shoe.
 */
export function StickerMaker({
  item,
  auto,
  onChange,
}: {
  item: ClosetItem;
  /** Cut out as soon as the screen opens, for a photo just added. */
  auto: boolean;
  /** `color` comes with a new sticker: what most of the piece is. */
  onChange: (images: Images, color?: string | null) => void;
}) {
  const c = usePalette();
  const photo = item.original ?? item.image;
  const photoUri = useImageUri(photo);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [from, setFrom] = useState<CutFrom>({});
  const [mode, setMode] = useState<"this" | "too">("this");
  const [lastSticker, setLastSticker] = useState<string | null>(item.original ? item.image : null);
  const started = useRef(false);
  const isSticker = !!item.original;

  // A new sticker peels onto the page: in small and tilted, a little overshoot, then it settles.
  const reduce = useReducedMotion();
  const peel = useSharedValue(1);
  const shown = useRef(item.image);
  useEffect(() => {
    if (shown.current === item.image) return; // not when the editor opens on a sticker already made
    shown.current = item.image;
    if (!isSticker || reduce) return;
    peel.set(0);
    peel.set(withSpring(1, { damping: 9, stiffness: 170, mass: 0.7 }));
  }, [item.image, isSticker, reduce, peel]);
  const peeled = useAnimatedStyle(() => ({
    opacity: Math.min(1, peel.get() * 2.5),
    transform: [{ scale: 0.7 + 0.3 * peel.get() }, { rotate: `${(1 - peel.get()) * -14}deg` }],
  }));
  const canMake = canCutOut && !!photo && item.source !== "link";

  async function make(next: CutFrom = {}) {
    if (!photoUri || !photo || busy) return;
    setBusy(true);
    setNote(null);
    setFrom(next);
    try {
      const cut = await cutOut(photoUri, next);
      if (cut) {
        setLastSticker(cut.uri);
        onChange({ image: cut.uri, original: photo }, cut.color);
      } else {
        setNote("Couldn’t find a piece to lift out there. Tap the piece in the photo.");
      }
    } catch {
      setNote("Stickers couldn’t be made in this browser. The photo is kept as it is.");
    } finally {
      setBusy(false);
    }
  }
  const onTap = (at: Point) =>
    void make(isSticker && mode === "too" ? { ...from, plus: [...(from.plus ?? []), at] } : { at });

  useEffect(() => {
    if (!auto || started.current || !canMake || isSticker || !photoUri) return;
    started.current = true;
    const t = setTimeout(() => void make(), 0);
    return () => clearTimeout(t);
  });

  return (
    <View style={{ alignItems: "center", gap: Space.md }}>
      <View>
        <Animated.View style={peeled}>
          <PieceThumb item={item} width={200} showToGet={false} style={{ borderRadius: Radius.lg }} />
        </Animated.View>
        {busy && (
          <View
            accessibilityLiveRegion="polite"
            style={{
              position: "absolute",
              inset: 0,
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              borderRadius: Radius.lg,
              backgroundColor: c.scrim,
            }}
          >
            <ActivityIndicator color={c.sticker} />
            <Eyebrow style={{ color: c.sticker }}>Cutting out</Eyebrow>
          </View>
        )}
      </View>

      {canMake && (isSticker || lastSticker) && (
        <Segmented<"sticker" | "photo">
          value={isSticker ? "sticker" : "photo"}
          onChange={(v) =>
            v === "photo"
              ? onChange({ image: photo, original: null })
              : lastSticker && onChange({ image: lastSticker, original: photo })
          }
          options={[
            { value: "sticker", label: "Sticker" },
            { value: "photo", label: "Photo" },
          ]}
          style={{ alignSelf: "center" }}
        />
      )}

      {canMake && !isSticker && !busy && !lastSticker && (
        <Chip label="Make it a sticker" onPress={() => void make()} />
      )}

      {canMake && photoUri && (
        <View style={{ alignItems: "center", gap: 10 }}>
          {isSticker && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip label="Cut this instead" on={mode === "this"} onPress={() => setMode("this")} />
              <Chip label="Add this too" on={mode === "too"} onPress={() => setMode("too")} />
            </View>
          )}
          <Muted style={{ textAlign: "center" }}>
            {!isSticker
              ? "Tap the piece in the photo to cut it out."
              : mode === "too"
                ? "Tap what’s missing, like the other shoe."
                : "Not the right piece? Tap it in the photo."}
          </Muted>
          <PhotoTap
            uri={photoUri}
            width={150}
            points={[...(from.at ? [from.at] : []), ...(from.plus ?? [])]}
            disabled={busy}
            label="Tap the piece in the photo to cut it out from there"
            onTap={onTap}
          />
        </View>
      )}

      {note && <Notice>{note}</Notice>}
    </View>
  );
}
