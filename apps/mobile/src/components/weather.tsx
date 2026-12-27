import { clothingHints, weatherKind, weatherLabel } from "@trip/core";
import { Text, View } from "react-native";

import { Icon } from "@/components/icons";
import { Body, Card, Eyebrow, Muted, Tag } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { temp } from "@/lib/weather";
import { useTrip } from "@/state/trip-store";

/** Icon and high/low for a day card. Renders nothing until the weather has loaded. */
export function WeatherBadge({ date }: { date: string }) {
  const c = usePalette();
  const { weather, unit } = useTrip();
  const w = weather?.byDate[date];
  if (!w) return null;
  return (
    <View
      style={{ alignItems: "flex-end", gap: 2, minWidth: 54 }}
      accessibilityLabel={`${weatherLabel(w.code)}, high ${temp(w.hi, unit)}, low ${temp(w.lo, unit)}`}
    >
      <Icon name={weatherKind(w.code)} color={c.ink} size={20} strokeWidth={1.6} />
      <Text style={{ fontFamily: Fonts.title, fontSize: 16, color: c.ink }}>
        {temp(w.hi, unit)}
        <Text style={{ color: c.muted }}>/{temp(w.lo, unit)}</Text>
      </Text>
    </View>
  );
}

/** The day's weather, where it comes from, and what it means for what to wear (WX-01, WX-02). */
export function WeatherCard({ date }: { date: string }) {
  const c = usePalette();
  const { weather, unit } = useTrip();
  const w = weather?.byDate[date];
  if (!w) {
    return (
      <Card>
        <Muted>Weather appears here once it has loaded. It needs a connection the first time.</Muted>
      </Card>
    );
  }
  const typical = w.source === "typical";
  return (
    <Card style={{ gap: Space.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: Space.md }}>
        <Icon name={weatherKind(w.code)} color={c.ink} size={36} strokeWidth={1.3} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: Fonts.title, fontSize: 32, color: c.ink }}>
            {temp(w.hi, unit)}
            <Text style={{ color: c.muted }}> / {temp(w.lo, unit)}</Text>
          </Text>
          <Muted>
            {typical
              ? `Usually ${weatherLabel(w.code).toLowerCase()} · rain on ${w.rainChance}% of days`
              : `${weatherLabel(w.code)} · ${w.rainChance}% chance of rain`}
          </Muted>
        </View>
        <Tag tone="check">{typical ? "Typical" : "Forecast"}</Tag>
      </View>
      <View style={{ gap: 4, paddingTop: Space.sm, borderTopWidth: 1, borderTopColor: c.line }}>
        <Eyebrow>What to wear</Eyebrow>
        {clothingHints(w).map((h) => (
          <Body key={h}>{h}</Body>
        ))}
      </View>
      <Muted style={{ fontSize: 13 }}>
        {typical ? "Average of the same dates over the last five years, at " : "Forecast for "}
        {w.place}. Open-Meteo.
      </Muted>
    </Card>
  );
}
