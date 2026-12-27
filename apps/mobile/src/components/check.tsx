import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/icons";
import { Arrive } from "@/components/motion";
import { usePalette } from "@/constants/theme";

/** The round tick. */
export function Tick({ on, size = 26 }: { on: boolean; size?: number }) {
  const c = usePalette();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: c.ink,
        backgroundColor: on ? c.ink : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {on && (
        <Arrive>
          <Icon name="check" color={c.paper} size={size * 0.56} strokeWidth={2.6} />
        </Arrive>
      )}
    </View>
  );
}

/** A line you tick off. */
export function CheckRow({
  on,
  onToggle,
  last,
  label,
  children,
}: {
  on: boolean;
  onToggle: () => void;
  last?: boolean;
  /** What a screen reader says. */
  label: string;
  children: ReactNode;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onToggle}
      style={{
        flexDirection: "row",
        gap: 14,
        alignItems: "center",
        paddingVertical: 12,
        minHeight: 50,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.line,
      }}
    >
      <Tick on={on} />
      <View style={{ flex: 1, opacity: on ? 0.55 : 1 }}>{children}</View>
    </Pressable>
  );
}
