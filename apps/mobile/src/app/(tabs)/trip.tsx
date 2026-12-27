import { dueSoon, packingList, requirementsFor, tripCountries } from "@trip/core";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon } from "@/components/icons";
import { Bookings } from "@/components/trip/bookings";
import { Itinerary } from "@/components/trip/itinerary";
import { Ready } from "@/components/trip/ready";
import { Body, Button, Card, Eyebrow, Hand, Muted, Screen, Segmented, Strong, Title } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { rangeLabel } from "@/lib/format";
import { useStops } from "@/lib/stops";
import { useStore, useTrip } from "@/state/trip-store";

type Section = "days" | "bookings" | "ready";

/** The open trip's practical side: where and when, what's booked, what's packed, and what each passport needs. */
export default function TripScreen() {
  const c = usePalette();
  const { trip, done, looks, packed, id } = useTrip();
  const { closet } = useStore();
  const { stops } = useStops();
  const params = useLocalSearchParams<{ view?: string }>();
  // A link from Home can open a section; after that, the tabs here decide.
  const asked: Section = params.view === "ready" || params.view === "bookings" ? params.view : "days";
  const [picked, setPicked] = useState<{ view: string | undefined; section: Section } | null>(null);
  const section = picked && picked.view === params.view ? picked.section : asked;
  const setSection = (s: Section) => setPicked({ view: params.view, section: s });

  if (!trip) {
    return (
      <Screen>
        <Eyebrow>Trip</Eyebrow>
        <Title>No trip yet</Title>
        <Hand size={28}>where to first?</Hand>
        <Body style={{ color: c.muted }}>
          Every day, booking and entry rule of a trip lives here once you add one.
        </Body>
        <Button label="New trip" onPress={() => router.push("/new-trip")} style={{ marginTop: 12 }} />
      </Screen>
    );
  }

  // One count per task, even when it applies to both travelers.
  const open = new Set(
    dueSoon(requirementsFor(trip))
      .filter((r) => !done[r.id])
      .map((r) => r.id.slice(r.traveler.length + 1)),
  ).size;
  const lines = packingList(closet, stops, looks, packed);
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={12}>
      <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: c.ink }}>{label}</Text>
    </Pressable>
  );
  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 18 }}>
        <Eyebrow style={{ flex: 1 }}>{rangeLabel(trip.start, trip.end)}</Eyebrow>
        {trip.source.kind === "manual" &&
          link("Stops", () => router.push({ pathname: "/new-trip", params: { edit: id ?? "" } }))}
        {link("Settings", () => router.push("/trip-settings"))}
      </View>
      <Title numberOfLines={3}>{trip.name}</Title>
      <Muted>
        {[tripCountries(stops), trip.travelers.map((t) => t.name).join(" and ")]
          .filter(Boolean)
          .join(" · ") || "Add who’s traveling in Settings"}
      </Muted>
      <Card
        onPress={() => router.push("/suitcase")}
        accessibilityLabel="Open the suitcase"
        style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 }}
      >
        <Icon name="suitcase" color={c.ink} size={22} strokeWidth={1.6} />
        <View style={{ flex: 1 }}>
          <Strong>The suitcase</Strong>
          <Muted>
            {lines.length
              ? `${lines.filter((l) => l.packed).length} of ${lines.length} pieces packed`
              : "Fills up as you plan the looks"}
          </Muted>
        </View>
        <Icon name="chevronRight" color={c.faint} size={16} strokeWidth={1.8} />
      </Card>
      <View style={{ marginTop: Space.sm }}>
        <Segmented<Section>
          value={section}
          onChange={setSection}
          options={[
            { value: "days", label: "Days" },
            { value: "bookings", label: "Bookings" },
            { value: "ready", label: open ? `Ready · ${open}` : "Ready" },
          ]}
        />
      </View>
      {section === "days" && <Itinerary />}
      {section === "bookings" && <Bookings />}
      {section === "ready" && <Ready />}
    </Screen>
  );
}
