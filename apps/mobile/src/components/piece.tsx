import { leanOf, type ClosetItem } from "@trip/core";
import { Image } from "expo-image";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import { Flat } from "@/components/flat";
import { PressScale } from "@/components/motion";
import { Fonts, Radius, usePalette } from "@/constants/theme";
import { useImageUri } from "@/lib/images";

/**
 * A piece as a sticker: its cut-out, its photo in a white die-cut frame, or its drawing with a white edge. It fills
 * the box it's given and keeps its own shape.
 */
export function Sticker({ item, w, h }: { item: ClosetItem; w: number; h: number }) {
  const c = usePalette();
  const uri = useImageUri(item.image);
  const cut = !!item.image && !!item.original;
  return (
    <View
      pointerEvents="none"
      style={{
        width: w,
        height: h,
        alignItems: "center",
        justifyContent: "center",
        filter: `drop-shadow(0px 3px 4px ${c.stickerShadow})`,
      }}
    >
      {uri && cut && (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
          transition={150}
        />
      )}
      {uri && !cut && (
        <View
          style={{
            width: Math.min(w, h * 0.8),
            height: Math.min(h, w * 1.25),
            padding: 4,
            backgroundColor: c.sticker,
            borderRadius: Radius.sm,
          }}
        >
          <Image source={{ uri }} style={{ flex: 1, borderRadius: 7 }} contentFit="cover" transition={150} />
        </View>
      )}
      {!uri && (
        <Flat
          category={item.category}
          name={item.name}
          color={item.color}
          size={Math.round(Math.min(w, h))}
        />
      )}
    </View>
  );
}

/** A sticker on a cream tile, for lists and grids. */
export function PieceThumb({
  item,
  width,
  height = Math.round(width * 1.2),
  onPress,
  selected,
  showToGet = true,
  tilt = true,
  style,
}: {
  item: ClosetItem;
  width: number;
  height?: number;
  onPress?: () => void;
  selected?: boolean;
  showToGet?: boolean;
  tilt?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  const pad = Math.max(3, Math.round(width * 0.08));
  const body = (
    <View
      style={[
        {
          width,
          height,
          borderRadius: Math.min(Radius.md, Math.round(width / 5)),
          backgroundColor: c.surface,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: selected ? 2 : 0,
          borderColor: c.accent,
        },
        style,
      ]}
    >
      <View style={{ transform: [{ rotate: `${tilt ? leanOf(item.id) : 0}deg` }] }}>
        <Sticker item={item} w={width - pad * 2} h={height - pad * 2} />
      </View>
      {showToGet && item.status === "to-get" && width >= 56 && (
        <View
          style={{
            position: "absolute",
            bottom: 4,
            borderRadius: Radius.pill,
            backgroundColor: c.alert,
            paddingHorizontal: 7,
            paddingVertical: 2,
          }}
        >
          <Text style={{ fontFamily: Fonts.body, fontSize: 11, lineHeight: 14, color: c.onAlert }}>
            To get
          </Text>
        </View>
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={item.name}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      to={0.92}
    >
      {body}
    </PressScale>
  );
}
