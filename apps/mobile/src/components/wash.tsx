import { useId } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { Wash as Colors } from "@/constants/theme";

/** A wash of colour filling its parent, top to bottom or left to right. */
export function Wash({ colors, across }: { colors: Colors; across?: boolean }) {
  const id = `wash${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={across ? "1" : "0"} y2={across ? "0" : "1"}>
          {colors.map(([offset, color], i) => (
            <Stop key={i} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
