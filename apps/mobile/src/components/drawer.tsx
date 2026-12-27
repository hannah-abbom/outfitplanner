import type { ClosetItem } from "@trip/core";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { GestureDetector, type PanGestureActiveEvent } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { Liftable } from "@/components/drag";
import { Icon } from "@/components/icons";
import { Sticker } from "@/components/piece";
import { Body, Button, Eyebrow } from "@/components/ui";
import { Fonts, Radius, usePalette } from "@/constants/theme";
import { usePan } from "@/lib/pan";
import { sampleCloset } from "@/lib/sample";
import { useStore } from "@/state/trip-store";

const TILE = 80;

/**
 * The shelf under a look. Closed, it holds what was packed for this stop; open, everything. Drag a piece up onto the
 * look or tap it; pieces already in the look leave a dashed gap.
 */
export function Drawer({
  title,
  short,
  all,
  used,
  up,
  onUp,
  closed,
  open,
  head,
  bar,
  scale,
  among,
  onAdd,
}: {
  title: string;
  short: ClosetItem[];
  all: ClosetItem[];
  used: ReadonlySet<string>;
  up: boolean;
  onUp: (up: boolean) => void;
  /** Heights: closed, open, of the title row, and of the tab bar floating over the bottom. */
  closed: number;
  open: number;
  head: number;
  bar: number;
  scale: number;
  among: number;
  onAdd: (itemId: string) => void;
}) {
  const c = usePalette();
  const height = useSharedValue(closed);
  useEffect(() => {
    height.set(withTiming(up ? open : closed, { duration: 380, easing: Easing.out(Easing.back(1.15)) }));
  }, [up, open, closed, height]);
  const size = useAnimatedStyle(() => ({ height: height.get() }));
  const pull = usePan("none", {
    activeOffsetY: [-8, 8],
    onDeactivate: (e: PanGestureActiveEvent) => {
      if (Math.abs(e.translationY) > 18) onUp(e.translationY < 0);
    },
  });
  const list = up ? all : short;
  const shelf = [...list.filter((i) => !used.has(i.id)), ...list.filter((i) => used.has(i.id))];
  const row = closed - head - bar - 8;
  const tile = (i: ClosetItem) => {
    const gone = used.has(i.id);
    const h = Math.min(90, row);
    return (
      <Liftable
        key={i.id}
        item={i}
        scale={scale}
        among={among}
        scroll={up ? "y" : "x"}
        disabled={gone}
        onLift={() => onUp(false)}
        onPress={() => !gone && onAdd(i.id)}
        accessibilityLabel={gone ? `${i.name}, in the look` : `Add ${i.name}`}
        style={{
          width: TILE,
          height: h,
          padding: 5,
          borderRadius: Radius.md,
          borderWidth: 1,
          borderStyle: "dashed",
          borderColor: gone ? c.dot : "transparent",
          opacity: gone ? 0.35 : 1,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Sticker item={i} w={TILE - 10} h={h - 10} />
      </Liftable>
    );
  };
  const add = (
    <Pressable
      key="add"
      accessibilityRole="button"
      accessibilityLabel="Add pieces to the closet"
      onPress={() => router.push("/add")}
      style={{
        width: TILE,
        height: Math.min(90, row),
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: c.mustard,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="plus" color={c.ink} size={22} strokeWidth={1.6} />
    </Pressable>
  );

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          backgroundColor: c.surface,
          boxShadow: `0px -6px 22px ${c.floatShadow}`,
          overflow: "hidden",
        },
        size,
      ]}
    >
      <GestureDetector gesture={pull} touchAction="none">
        <View collapsable={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: up }}
            accessibilityLabel={up ? "Close the closet" : `${title}. See the whole closet`}
            onPress={() => onUp(!up)}
            style={{
              height: head,
              paddingHorizontal: 24,
              paddingBottom: 6,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <View
              style={{
                position: "absolute",
                left: "50%",
                top: 8,
                width: 40,
                height: 4,
                marginLeft: -20,
                borderRadius: 2,
                backgroundColor: c.drawn,
              }}
            />
            <Eyebrow numberOfLines={1} style={{ color: c.ink, fontSize: 11, flexShrink: 1 }}>
              {up ? "The whole closet" : title}
            </Eyebrow>
            <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: c.muted }}>
              {up ? "Close" : "See all"}
            </Text>
          </Pressable>
        </View>
      </GestureDetector>
      {all.length === 0 ? (
        <EmptyShelf />
      ) : up ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 6,
            paddingTop: 4,
            paddingBottom: bar + 20,
          }}
        >
          {shelf.map(tile)}
          {add}
        </ScrollView>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 6, paddingHorizontal: 20 }}
        >
          {shelf.map(tile)}
          {add}
        </ScrollView>
      )}
    </Animated.View>
  );
}

function EmptyShelf() {
  const { savePiece } = useStore();
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 2, gap: 8 }}>
      <Body style={{ fontSize: 14, lineHeight: 18 }} numberOfLines={1}>
        Your closet is empty.
      </Body>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          label="Add photos"
          onPress={() => router.push("/add")}
          style={{ flex: 1, minHeight: 46, paddingHorizontal: 8 }}
        />
        <Button
          label="Try samples"
          kind="secondary"
          onPress={() => sampleCloset().forEach(savePiece)}
          style={{ flex: 1, minHeight: 46, paddingHorizontal: 8 }}
        />
      </View>
    </View>
  );
}
