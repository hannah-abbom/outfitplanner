import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Radius, usePalette } from "@/constants/theme";
import type { Point } from "@/lib/cutout";

/** A photo you tap to say "this one". It takes the photo's own shape, so a tap lands on the same spot in it. */
export function PhotoTap({
  uri,
  width,
  most = 220,
  points,
  disabled,
  label,
  onTap,
}: {
  uri: string;
  width: number;
  /** The tallest it may be. */
  most?: number;
  /** Where they've tapped so far. */
  points: Point[];
  disabled?: boolean;
  label: string;
  onTap: (at: Point) => void;
}) {
  const c = usePalette();
  const [ratio, setRatio] = useState(1.25);
  const h = Math.min(most, width * ratio);
  const w = h / ratio;
  const within = (n: number) => Math.min(1, Math.max(0, n));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={(e) =>
        onTap({ x: within(e.nativeEvent.locationX / w), y: within(e.nativeEvent.locationY / h) })
      }
      style={{ width: w, height: h, borderRadius: Radius.sm, overflow: "hidden", backgroundColor: c.sunk }}
    >
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          onLoad={(e) => e.source.width > 0 && setRatio(e.source.height / e.source.width)}
        />
        {points.map((p, i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              left: p.x * w - 8,
              top: p.y * h - 8,
              width: 16,
              height: 16,
              borderRadius: 8,
              borderWidth: 2,
              borderColor: c.sticker,
              backgroundColor: c.accent,
            }}
          />
        ))}
      </View>
    </Pressable>
  );
}
