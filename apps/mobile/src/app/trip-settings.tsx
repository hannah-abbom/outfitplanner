import { CountryCode, IsoDate, type Traveler } from "@trip/core";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { Page } from "@/components/page";
import { Body, Button, Card, Eyebrow, Field, Notice, Segmented } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { useStore, useTrip } from "@/state/trip-store";

type Draft = { name: string; nationalities: string; passportExpiry: string };

/** Naming the trip and saying who's traveling (TRP-02). Never asks for passport numbers. */
export default function TripSettingsScreen() {
  const c = usePalette();
  const { trip, id, setTrip, setTravelers, unit, setUnit } = useTrip();
  const { updateTrip } = useStore();
  const [name, setName] = useState(trip?.name ?? "");
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    trip?.travelers.length
      ? trip.travelers.map((t) => ({
          name: t.name,
          nationalities: t.nationalities.join(", "),
          passportExpiry: t.passportExpiry ?? "",
        }))
      : [
          { name: "", nationalities: "", passportExpiry: "" },
          { name: "", nationalities: "", passportExpiry: "" },
        ],
  );
  const [travelerError, setTravelerError] = useState<string | null>(null);

  function save() {
    const out: Traveler[] = [];
    for (const d of drafts) {
      if (!d.name.trim() && !d.nationalities.trim()) continue;
      const codes = d.nationalities
        .split(/[,\s/]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      if (!d.name.trim()) return setTravelerError("Give each traveler a name.");
      if (codes.length === 0 || !codes.every((x) => CountryCode.safeParse(x).success)) {
        return setTravelerError(
          `Use two-letter country codes for ${d.name.trim()}'s passports, like PA or US.`,
        );
      }
      const expiry = d.passportExpiry.trim();
      if (expiry && !IsoDate.safeParse(expiry).success)
        return setTravelerError(`Write ${d.name.trim()}'s passport expiry as YYYY-MM-DD, or leave it empty.`);
      out.push({ name: d.name.trim(), nationalities: codes, passportExpiry: expiry || null });
    }
    if (out.length === 0) return setTravelerError("Add at least one traveler.");
    setTravelerError(null);
    setTravelers(out);
    if (id && name.trim() && name.trim() !== trip?.name)
      updateTrip(id, (t) => ({ ...t, trip: { ...t.trip, name: name.trim() } }));
    router.back();
  }

  if (!trip)
    return (
      <Page title="No trip yet">
        <Button label="New trip" onPress={() => router.replace("/new-trip")} />
      </Page>
    );

  return (
    <Page title="This trip">
      <Eyebrow style={{ color: c.ink, marginTop: Space.lg }}>Trip name</Eyebrow>
      <Field
        value={name}
        onChangeText={setName}
        accessibilityLabel="Trip name"
        style={{ fontFamily: Fonts.title, fontSize: 24, minHeight: 58 }}
      />

      <Eyebrow style={{ color: c.ink, marginTop: Space.lg }}>Who’s traveling</Eyebrow>
      <Body style={{ color: c.muted, fontSize: 14 }}>
        Entry rules depend on each passport. We never ask for passport numbers.
      </Body>
      {drafts.map((d, i) => (
        <Card key={i} style={{ gap: Space.sm }}>
          <Field
            value={d.name}
            onChangeText={(v) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, name: v } : x)))}
            placeholder="Name"
            accessibilityLabel={`Traveler ${i + 1} name`}
            style={{ backgroundColor: c.paper }}
          />
          <Field
            value={d.nationalities}
            onChangeText={(v) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, nationalities: v } : x)))}
            placeholder="Passport country codes, e.g. PA or US"
            autoCapitalize="characters"
            accessibilityLabel={`Traveler ${i + 1} passports`}
            style={{ backgroundColor: c.paper }}
          />
          <Field
            value={d.passportExpiry}
            onChangeText={(v) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, passportExpiry: v } : x)))}
            placeholder="Passport expiry YYYY-MM-DD (optional)"
            accessibilityLabel={`Traveler ${i + 1} passport expiry`}
            style={{ backgroundColor: c.paper }}
          />
        </Card>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => setDrafts([...drafts, { name: "", nationalities: "", passportExpiry: "" }])}
        style={{ minHeight: 44, justifyContent: "center" }}
      >
        <Text style={{ fontFamily: Fonts.body, fontSize: 15, color: c.ink }}>Add another traveler</Text>
      </Pressable>
      {travelerError && <Notice>{travelerError}</Notice>}
      <Button label="Save" onPress={save} />

      <Eyebrow style={{ color: c.ink, marginTop: Space.lg }}>Temperatures</Eyebrow>
      <Segmented
        value={unit}
        onChange={setUnit}
        options={[
          { value: "C", label: "Celsius" },
          { value: "F", label: "Fahrenheit" },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setTrip(null);
          router.replace("/");
        }}
        style={{ alignSelf: "center", padding: Space.md, marginTop: Space.lg, minHeight: 44 }}
      >
        <Text style={{ fontFamily: Fonts.body, fontSize: 15, color: c.ink, textDecorationLine: "underline" }}>
          Remove this trip
        </Text>
      </Pressable>
    </Page>
  );
}
