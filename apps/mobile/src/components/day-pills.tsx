import type { DayWeather, Looks, Stop, TripDay } from "@trip/core";
import { useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { SPRING } from "@/components/motion";
import { Wash } from "@/components/wash";
import { Fonts, SKIES, usePalette } from "@/constants/theme";
import { dateBlock, longDay } from "@/lib/format";
import { skyFor } from "@/lib/stops";

const W = 44;
const GAP = 6;

/** The trip as a row of days, each under its own sky, with a dot for each look that's set. */
export function DayPills({
  days,
  stopOf,
  looks,
  weather,
  selected,
  tall,
  onPick,
}: {
  days: TripDay[];
  stopOf: (date: string) => Stop | undefined;
  looks: Looks;
  weather: Record<string, DayWeather>;
  selected: number;
  /** Height of the chosen day; the others are a fifth shorter. */
  tall: number;
  onPick: (i: number) => void;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const width = useRef(342);
  const settled = useRef(false);
  useEffect(() => {
    const x = selected * (W + GAP) - (width.current - W) / 2 + 20;
    ref.current?.scrollTo({ x: Math.max(0, x), animated: settled.current });
    settled.current = true;
  }, [selected]);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width;
      }}
      style={{ flexGrow: 0, height: tall + 8 }}
      contentContainerStyle={{ paddingHorizontal: 24, gap: GAP, alignItems: "center" }}
    >
      {days.map((d, i) => (
        <Pill
          key={d.date}
          day={d}
          on={i === selected}
          tall={tall}
          place={stopOf(d.date)?.title ?? ""}
          weather={weather[d.date]}
          look={looks[d.date]}
          onPress={() => onPick(i)}
        />
      ))}
    </ScrollView>
  );
}

function Pill({
  day,
  on,
  tall,
  place,
  weather,
  look,
  onPress,
}: {
  day: TripDay;
  on: boolean;
  tall: number;
  place: string;
  weather: DayWeather | undefined;
  look: Looks[string] | undefined;
  onPress: () => void;
}) {
  const c = usePalette();
  const block = dateBlock(day.date);
  const name = skyFor(weather);
  const sky = name ? SKIES[name] : null;
  const ink = sky?.ink ?? c.muted;
  const grow = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    grow.set(withSpring(on ? 1 : 0, SPRING));
  }, [on, grow]);
  const size = useAnimatedStyle(() => ({ height: tall * (0.8 + 0.2 * grow.get()) }));
  const dot = (filled: boolean) => (
    <View
      style={{
        width: 5,
        height: 5,
        borderRadius: 3,
        borderWidth: 1,
        borderColor: ink,
        backgroundColor: filled ? ink : "transparent",
      }}
    />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${longDay(day.date)}, ${place}`}
      onPress={onPress}
    >
      <Animated.View
        style={[
          {
            width: W,
            borderRadius: W / 2,
            alignItems: "center",
            justifyContent: "center",
            gap: tall < 70 ? 1 : 3,
            overflow: "hidden",
            backgroundColor: c.surface,
          },
          size,
        ]}
      >
        {sky && <Wash colors={sky.wash} />}
        <Text style={{ fontFamily: Fonts.capsStrong, fontSize: 11, lineHeight: 13, color: ink }}>
          {block.weekday.charAt(0)}
        </Text>
        <Text style={{ fontFamily: Fonts.title, fontSize: 19, lineHeight: 21, color: ink }}>{block.day}</Text>
        <View style={{ flexDirection: "row", gap: 4, marginTop: 2 }}>
          {dot(!!look?.day?.length)}
          {dot(!!look?.evening?.length)}
        </View>
      </Animated.View>
      {on && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: -3.5,
            borderRadius: W,
            borderWidth: 1.5,
            borderColor: c.ink,
          }}
        />
      )}
    </Pressable>
  );
}
