import type { DayItem, Stop, TripDay } from "@trip/core";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/icons";
import { StopLabel } from "@/components/label";
import { Sheet } from "@/components/sheet";
import { Button, Eyebrow, Field, Mono, Muted, Row, Serif, Strong } from "@/components/ui";
import { WeatherBadge } from "@/components/weather";
import { Fonts, Radius, Space, usePalette } from "@/constants/theme";
import { dateBlock, nights, shortDate } from "@/lib/format";
import { useStops } from "@/lib/stops";
import { useTrip } from "@/state/trip-store";

/** The trip stop by stop, then day by day in local time with the weather (TRP-03, TRP-05). */
export function Itinerary() {
  const { stops } = useStops();
  const [naming, setNaming] = useState<Stop | null>(null);
  return (
    <View style={{ gap: 30, marginTop: Space.md }}>
      {stops.map((s) => (
        <View key={s.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            <StopLabel stop={s} size="xs" />
            <View style={{ flex: 1, gap: 2 }}>
              <Eyebrow style={{ fontSize: 11 }}>
                {shortDate(s.start)}
                {s.nights ? ` · ${nights(s.nights)}` : ""}
              </Eyebrow>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${s.title}. Change its name`}
                onPress={() => setNaming(s)}
                hitSlop={6}
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Serif size={28} numberOfLines={2} style={{ flexShrink: 1 }}>
                  {s.title}
                </Serif>
                <PencilMark />
              </Pressable>
              {s.stays.map(
                (stay) =>
                  stay.name !== s.title && (
                    <Pressable
                      key={stay.id}
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: "/stay/[id]", params: { id: stay.id } })}
                      hitSlop={4}
                    >
                      <Muted numberOfLines={1} style={{ textDecorationLine: "underline" }}>
                        {stay.name}
                      </Muted>
                    </Pressable>
                  ),
              )}
            </View>
          </View>
          {s.days.map((d, i) => (
            <DayRow key={d.date} day={d} last={i === s.days.length - 1} />
          ))}
        </View>
      ))}
      {naming && <NameSheet key={naming.id} stop={naming} onClose={() => setNaming(null)} />}
    </View>
  );
}

function PencilMark() {
  const c = usePalette();
  return <Icon name="pencil" color={c.muted} size={14} strokeWidth={1.8} />;
}

function NameSheet({ stop, onClose }: { stop: Stop; onClose: () => void }) {
  const { setTitle } = useTrip();
  const [name, setName] = useState(stop.title);
  const save = () => {
    setTitle(stop.id, name.trim());
    onClose();
  };
  return (
    <Sheet visible onClose={onClose}>
      <View style={{ flexDirection: "row", gap: 18, alignItems: "center" }}>
        <StopLabel stop={{ title: name.trim() || stop.title, tone: stop.tone }} size="sm" />
        <View style={{ flex: 1, gap: 8 }}>
          <Eyebrow>On the label</Eyebrow>
          <Field
            autoFocus
            value={name}
            onChangeText={setName}
            onSubmitEditing={save}
            maxLength={24}
            accessibilityLabel="Name of the stop"
          />
          <Muted>Short works best. Two words sit on two lines.</Muted>
        </View>
      </View>
      <Button label="Save" onPress={save} />
    </Sheet>
  );
}

function itemLine(item: DayItem): { time: string | null; text: string; warn?: boolean } {
  switch (item.kind) {
    case "depart":
      return {
        time: item.time,
        text: `${item.flight.from.code} to ${item.flight.to.code}${item.flight.flightNumber ? `, ${item.flight.flightNumber}` : ""}`,
      };
    case "arrive":
      return { time: item.time, text: `Land in ${item.flight.to.city ?? item.flight.to.code}` };
    case "check-in":
      return { time: null, text: `Check in at ${item.stay.name}` };
    case "check-out":
      return { time: null, text: `Check out of ${item.stay.name}` };
    case "gap":
      return item.gap.kind === "no-transfer"
        ? { time: null, text: `No transfer booked to ${item.gap.stayName}`, warn: true }
        : { time: null, text: "No place to stay booked tonight", warn: true };
  }
}

function DayRow({ day, last }: { day: TripDay; last: boolean }) {
  const c = usePalette();
  const { plans } = useTrip();
  const block = dateBlock(day.date);
  const lines = day.items.filter((i) => i.kind !== "check-out" || day.items.length === 1).map(itemLine);
  const planned = plans[day.date] ?? [];
  return (
    <Row
      last={last}
      onPress={() => router.push({ pathname: "/day/[date]", params: { date: day.date } })}
      style={{ alignItems: "flex-start" }}
    >
      <View style={{ width: 52, alignItems: "center" }}>
        <Text style={{ fontFamily: Fonts.title, fontSize: 26, lineHeight: 30, color: c.ink }}>
          {block.day}
        </Text>
        <Eyebrow style={{ fontSize: 11, letterSpacing: 1.5 }}>{block.weekday}</Eyebrow>
      </View>
      <View style={{ flex: 1, gap: 4, paddingTop: 4 }}>
        {lines.length === 0 && planned.length === 0 && <Muted>A free day</Muted>}
        {lines.map((l, i) =>
          l.warn ? (
            <View
              key={i}
              style={{
                alignSelf: "flex-start",
                backgroundColor: c.alert,
                borderRadius: Radius.sm,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Text style={{ fontFamily: Fonts.body, fontSize: 14, lineHeight: 18, color: c.onAlert }}>
                {l.text}
              </Text>
            </View>
          ) : (
            <View key={i} style={{ flexDirection: "row", gap: 8 }}>
              {l.time && <Mono style={{ paddingTop: 2 }}>{l.time}</Mono>}
              <Strong style={{ flex: 1, fontFamily: Fonts.body, fontSize: 15 }}>{l.text}</Strong>
            </View>
          ),
        )}
        {planned.length > 0 && <Muted>{planned.join(", ")}</Muted>}
      </View>
      <WeatherBadge date={day.date} />
    </Row>
  );
}
