import { addDays, type IsoDate } from "@trip/core";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/icons";
import { Serif } from "@/components/ui";
import { Fonts, Radius, usePalette } from "@/constants/theme";
import { longDay } from "@/lib/format";

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** A month to pick a day from. The days of the trip fill in from the one you pick. */
export function Calendar({
  value,
  end,
  onPick,
}: {
  value: IsoDate;
  /** The last day of the trip, to show how long it runs. */
  end: IsoDate;
  onPick: (date: IsoDate) => void;
}) {
  const c = usePalette();
  const [month, setMonth] = useState(() => ({
    y: Number(value.slice(0, 4)),
    m: Number(value.slice(5, 7)) - 1,
  }));
  const first = iso(month.y, month.m, 1);
  // Weeks start on Monday.
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const cells: (IsoDate | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7) cells.push(null);
  const go = (by: number) => {
    const d = new Date(Date.UTC(month.y, month.m + by, 1));
    setMonth({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const arrow = (by: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={by < 0 ? "Previous month" : "Next month"}
      onPress={() => go(by)}
      style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
    >
      <Icon name={by < 0 ? "chevronLeft" : "chevronRight"} color={c.ink} size={18} strokeWidth={1.8} />
    </Pressable>
  );
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: Radius.lg, padding: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        {arrow(-1)}
        <Serif size={22}>
          {new Date(`${first}T00:00:00Z`).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </Serif>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: "row", paddingVertical: 4 }}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <Text
            key={i}
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: Fonts.caps,
              fontSize: 11,
              letterSpacing: 1,
              color: c.muted,
            }}
          >
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: "row" }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            const edge = d !== null && (d === value || d === end);
            const inside = d !== null && d > value && d < end;
            return (
              <Pressable
                key={i}
                accessibilityRole={d ? "button" : "none"}
                accessibilityState={{ selected: d === value }}
                accessibilityLabel={d ? longDay(d) : undefined}
                disabled={!d}
                onPress={() => d && onPick(d)}
                style={{ flex: 1, height: 42, justifyContent: "center" }}
              >
                <View
                  style={{
                    height: 36,
                    marginHorizontal: inside ? 0 : 3,
                    borderRadius: inside ? 0 : 18,
                    backgroundColor: edge ? c.accent : inside ? c.line : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontFamily: Fonts.body, fontSize: 15, color: edge ? c.onAccent : c.ink }}>
                    {d ? Number(d.slice(8)) : ""}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
