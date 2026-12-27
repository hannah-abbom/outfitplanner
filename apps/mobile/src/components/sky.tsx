import { skyAt, skyOfDay, sunTimes, type IsoDate, type Stop } from "@trip/core";
import { Image, Text, View } from "react-native";

import { Wash } from "@/components/wash";
import { Fonts, LIGHT, usePalette, type SkyName } from "@/constants/theme";
import { clock } from "@/lib/format";

/** Sunrise and sunset at a stop, when we know where it is. */
export function sunAt(stop: Pick<Stop, "location" | "timeZone"> | undefined, date: IsoDate) {
  if (!stop?.location || !stop.timeZone) return null;
  return sunTimes(date, stop.location.lat, stop.location.lng, stop.timeZone);
}

/** The sky at a moment of the day, by name. */
export function skyNow(minutes: number, sun: ReturnType<typeof sunAt>): SkyName {
  if (!sun) return minutes < 360 || minutes > 1200 ? "night" : "day";
  const light = skyAt(minutes, sun);
  return light === "gold" ? "day" : light;
}

/** Fine paper grain over a wash of colour. */
export function Grain() {
  return (
    <Image
      source={require("../../assets/images/grain.png")}
      resizeMode="repeat"
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: 0.8 }}
    />
  );
}

/** A whole day's sky as one strip, midnight to midnight in the place's own time, with marks along it (WX-03). */
export function DayStrip({
  stop,
  date,
  now,
  marks = [],
}: {
  stop: Stop | undefined;
  date: IsoDate;
  /** Minutes after midnight there, when it's today. */
  now?: number;
  marks?: { minutes: number; label: string }[];
}) {
  const c = usePalette();
  const sun = sunAt(stop, date);
  if (!sun) return null;
  const pct = (m: number) => `${(m / 1440) * 100}%` as const;
  const words = [
    { at: sun.rise, text: `Sun up ${clock(sun.rise)}` },
    ...(now !== undefined ? [{ at: now, text: `Now ${clock(now)}` }] : []),
    ...marks.map((m) => ({ at: m.minutes, text: `${m.label} ${clock(m.minutes)}` })),
    { at: sun.set, text: `Down ${clock(sun.set)}` },
  ]
    .sort((a, b) => a.at - b.at)
    .slice(0, 4);
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={words.map((w) => w.text).join(", ")}>
      <View style={{ height: 28 }}>
        <View style={{ height: 28, borderRadius: 14, overflow: "hidden" }}>
          <Wash across colors={skyOfDay(sun).map((s) => [s.at, LIGHT[s.light]] as const)} />
        </View>
        {marks.map((m) => (
          <View
            key={m.label + m.minutes}
            style={{
              position: "absolute",
              left: pct(m.minutes),
              top: 9,
              width: 10,
              height: 10,
              marginLeft: -5,
              borderRadius: 5,
              backgroundColor: c.paper,
              borderWidth: 2,
              borderColor: c.ink,
            }}
          />
        ))}
        {now !== undefined && (
          <View
            style={{
              position: "absolute",
              left: pct(now),
              top: -4,
              bottom: -4,
              width: 7,
              marginLeft: -3.5,
              borderRadius: 4,
              backgroundColor: c.ink,
              borderWidth: 2,
              borderColor: c.paper,
            }}
          />
        )}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {words.map((w) => (
          <Text key={w.text} style={{ fontFamily: Fonts.body, fontSize: 12, color: c.muted }}>
            {w.text}
          </Text>
        ))}
      </View>
    </View>
  );
}
