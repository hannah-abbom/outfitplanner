import { dayPhrase, LOOK_SLOTS, piecesOf, type DayItem } from "@trip/core";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { BackHeader } from "@/components/back-header";
import { Icon } from "@/components/icons";
import { PieceThumb } from "@/components/piece";
import { PlanSheet } from "@/components/plan-sheet";
import { Remember } from "@/components/remember";
import { DayStrip } from "@/components/sky";
import {
  Card,
  Eyebrow,
  Hand,
  Mono,
  Muted,
  Notice,
  Screen,
  SectionHeader,
  Strong,
  Title,
} from "@/components/ui";
import { WeatherCard } from "@/components/weather";
import { Space, usePalette } from "@/constants/theme";
import { shortDate, weekdayOf } from "@/lib/format";
import { tripNow, useTick } from "@/lib/now";
import { useStops } from "@/lib/stops";
import { useStore, useTrip } from "@/state/trip-store";

/** One day on one page (TRP-06, WX-03): its sky, the weather, what you're wearing, what to bring, and what happens. */
export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const c = usePalette();
  const { active } = useStore();
  const { looks, closet, plans } = useTrip();
  const stops = useStops();
  const now = tripNow(stops, useTick());
  const [planning, setPlanning] = useState(false);
  const day = stops.days.find((d) => d.date === date);

  if (!active || !day) {
    return (
      <Screen tabs={false}>
        <BackHeader label="Back" />
        <Muted>This day isn’t in your trip.</Muted>
      </Screen>
    );
  }
  const stop = stops.stopOf(day.date);
  const own = plans[day.date] ?? [];
  const travel = day.items.some((i) => i.kind === "depart" || i.kind === "arrive");
  return (
    <Screen tabs={false} gap={24}>
      <BackHeader label="Back" />
      <View style={{ gap: 4 }}>
        <Eyebrow>
          {stop?.title} · {shortDate(day.date)}
        </Eyebrow>
        <Title>{weekdayOf(day.date)}</Title>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Plans: ${dayPhrase(day, own)}. Change`}
          onPress={() => setPlanning(true)}
          hitSlop={8}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" }}
        >
          <Hand size={28} style={{ flexShrink: 1 }}>
            {dayPhrase(day, own)}
          </Hand>
          <Icon name="pencil" color={c.muted} size={15} strokeWidth={1.8} />
        </Pressable>
      </View>
      <DayStrip stop={stop} date={day.date} {...(now.date === day.date ? { now: now.minutes } : {})} />
      <WeatherCard date={day.date} />

      {LOOK_SLOTS.map((slot) => {
        const pieces = piecesOf(looks[day.date]?.[slot], closet);
        const open = () => router.navigate({ pathname: "/looks", params: { date: day.date, slot } });
        return (
          <View key={slot} style={{ gap: 10 }}>
            <SectionHeader
              title={slot === "day" ? (travel ? "Wearing to travel" : "Wearing by day") : "In the evening"}
              action={pieces.length ? "Change" : "Pick"}
              onAction={open}
              style={{ marginTop: 0 }}
            />
            {pieces.length ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={pieces.map((p) => p.name).join(", ")}
                onPress={open}
                style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}
              >
                {pieces.map((p) => (
                  <View key={p.id} style={{ width: 78, gap: 5 }}>
                    <PieceThumb item={p} width={78} />
                    <Muted numberOfLines={2} style={{ fontSize: 12, lineHeight: 15 }}>
                      {p.name}
                    </Muted>
                  </View>
                ))}
              </Pressable>
            ) : (
              <Muted>Nothing picked yet.</Muted>
            )}
          </View>
        );
      })}

      <Remember t={active} date={day.date} />

      <View>
        <Eyebrow style={{ color: c.ink, marginBottom: 4 }}>What’s booked</Eyebrow>
        {day.items.length === 0 && <Muted>Nothing. The day is yours.</Muted>}
        {day.items.map((item, i) => (
          <Step key={i} item={item} last={i === day.items.length - 1} />
        ))}
        {day.sleep && <Muted style={{ marginTop: 8 }}>Tonight at {day.sleep.name}</Muted>}
      </View>
      <PlanSheet date={planning ? day.date : null} onClose={() => setPlanning(false)} />
    </Screen>
  );
}

function Step({ item, last }: { item: DayItem; last: boolean }) {
  const c = usePalette();
  const time = item.kind === "depart" || item.kind === "arrive" ? item.time : "";
  return (
    <View style={{ flexDirection: "row", gap: Space.sm }}>
      <Mono style={{ width: 44, paddingTop: 16 }}>{time}</Mono>
      <View style={{ width: 12, alignItems: "center" }}>
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: item.kind === "gap" ? c.accent : c.ink,
            marginTop: 20,
          }}
        />
        {!last && <View style={{ flex: 1, width: 1, backgroundColor: c.line }} />}
      </View>
      <View style={{ flex: 1, paddingVertical: 6 }}>
        <Content item={item} />
      </View>
    </View>
  );
}

function Content({ item }: { item: DayItem }) {
  switch (item.kind) {
    case "depart":
    case "arrive": {
      const f = item.flight;
      return (
        <Card onPress={() => router.push({ pathname: "/flight/[id]", params: { id: f.id } })}>
          <Strong>
            {item.kind === "depart"
              ? `Fly ${f.from.code} to ${f.to.code}`
              : `Land in ${f.to.city ?? f.to.code}`}
          </Strong>
          <Muted>{[f.airline, f.flightNumber].filter(Boolean).join(" ") || "Flight"} · local time</Muted>
        </Card>
      );
    }
    case "check-in":
    case "check-out":
      return (
        <Card onPress={() => router.push({ pathname: "/stay/[id]", params: { id: item.stay.id } })}>
          <Strong>
            {item.kind === "check-in" ? `Check in at ${item.stay.name}` : `Check out of ${item.stay.name}`}
          </Strong>
          {item.kind === "check-in" && item.stay.room && <Muted>{item.stay.room}</Muted>}
        </Card>
      );
    case "gap":
      return (
        <Notice>
          {item.gap.kind === "no-transfer"
            ? `No transfer booked from ${item.gap.airport} airport to ${item.gap.stayName}. Ask the hotel or your agent.`
            : "No place to stay booked tonight. Check with your agent."}
        </Notice>
      );
  }
}
