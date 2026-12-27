import { labelLines, type Stop } from "@trip/core";
import { Text, View } from "react-native";

import { PressScale } from "@/components/motion";
import { Fonts, TONES, usePalette } from "@/constants/theme";

const SHAPE = {
  xs: { w: 52, h: 100, name: 22 },
  sm: { w: 66, h: 130, name: 26 },
  md: { w: 76, h: 150, name: 30 },
  lg: { w: 84, h: 166, name: 34 },
} as const;

/** Long names get smaller until they fit across the capsule. Le Murmure is narrow: about 0.42 of its size a letter. */
function nameSize(lines: string[], width: number, most: number): number {
  const longest = Math.max(...lines.map((l) => l.length), 1);
  return Math.max(11, Math.min(most, Math.floor((width - 14) / (longest * 0.42))));
}

/** A stop as a label: a capsule in its colours, its name in tall capitals. */
export function StopLabel({
  stop,
  size = "md",
  note,
  ring,
  faded,
  onPress,
  accessibilityLabel,
}: {
  stop: Pick<Stop, "title" | "tone">;
  size?: keyof typeof SHAPE;
  /** A few characters under the name: a date, or "Now". */
  note?: string | undefined;
  ring?: boolean;
  faded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const c = usePalette();
  const s = SHAPE[size];
  const tone = TONES[stop.tone];
  const lines = stop.title.trim() ? labelLines(stop.title) : [];
  const font = nameSize(lines, s.w, s.name);
  const body = (
    <View
      style={{
        width: s.w,
        height: s.h,
        borderRadius: s.w / 2,
        backgroundColor: tone.ground,
        borderWidth: stop.tone === "paper" ? 1 : 0,
        borderColor: c.edge,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      }}
    >
      <View>
        {lines.map((l, i) => (
          <Text
            key={i}
            numberOfLines={1}
            style={{
              fontFamily: Fonts.label,
              fontSize: font,
              lineHeight: Math.round(font * 0.92),
              // Room for the hat on an Î, which would otherwise be cut off.
              paddingTop: Math.round(font * 0.3),
              marginTop: -Math.round(font * 0.3),
              textAlign: "center",
              textTransform: "uppercase",
              color: tone.ink,
            }}
          >
            {l}
          </Text>
        ))}
      </View>
      {note && (
        <Text style={{ fontFamily: Fonts.caps, fontSize: 11, letterSpacing: 1, color: tone.ink }}>
          {note}
        </Text>
      )}
    </View>
  );
  const ringed = ring ? (
    <View style={{ padding: 3, borderWidth: 1.5, borderColor: c.ink, borderRadius: s.w }}>{body}</View>
  ) : (
    body
  );
  const shown = <View style={faded ? { opacity: 0.4 } : undefined}>{ringed}</View>;
  if (!onPress) return <View accessibilityLabel={accessibilityLabel}>{shown}</View>;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? stop.title}
      onPress={onPress}
      to={0.96}
    >
      {shown}
    </PressScale>
  );
}

/** The same capsule, tiny, to mark which stop something is for. Dashed when it isn't for one. */
export function StopDot({ tone }: { tone: Stop["tone"] | null }) {
  const c = usePalette();
  const pair = tone ? TONES[tone] : null;
  return (
    <View
      style={{
        width: 7,
        height: 12,
        borderRadius: 4,
        backgroundColor: pair?.ground ?? "transparent",
        borderWidth: pair ? (tone === "sky" || tone === "paper" || tone === "sun" ? 1 : 0) : 1,
        borderStyle: pair ? "solid" : "dashed",
        borderColor: pair?.ink ?? c.muted,
      }}
    />
  );
}
