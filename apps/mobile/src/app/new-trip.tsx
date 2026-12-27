import { addDays, inWords, makeTrip, STOP_TONES, type NewStop, type Trip } from "@trip/core";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Calendar } from "@/components/calendar";
import { Icon } from "@/components/icons";
import { StopLabel } from "@/components/label";
import { Page } from "@/components/page";
import { Button, Eyebrow, Field, Hand, Muted, Notice, Segmented } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { rangeLabel, todayIso } from "@/lib/format";
import { ImportError, importFromLink } from "@/lib/import";
import { findPlaces } from "@/lib/places";
import { useStore } from "@/state/trip-store";

type Way = "hand" | "link";

/** The stops of a trip typed in by hand, to change them. */
const stopsFrom = (trip: Trip): NewStop[] =>
  trip.stays.map((s) => ({
    place: s.name,
    nights: s.nights,
    found: s.location
      ? { name: s.name, location: s.location, country: s.country, timeZone: s.timeZone ?? null }
      : null,
  }));

/** A trip in three answers (TRP-01): when you leave, where you'll be, and for how long. Or from an agent's link. */
export default function NewTripScreen() {
  const c = usePalette();
  const { trips, addTrip, updateTrip } = useStore();
  const params = useLocalSearchParams<{ from?: string; edit?: string }>();
  const editing = trips.find((t) => t.id === params.edit && t.trip.source.kind === "manual");
  const [way, setWay] = useState<Way>(params.from === "link" ? "link" : "hand");
  const [name, setName] = useState(editing?.trip.name ?? "");
  const [start, setStart] = useState(editing?.trip.start ?? addDays(todayIso(), 30));
  const [stops, setStops] = useState<NewStop[]>(() =>
    editing ? stopsFrom(editing.trip) : [{ place: "", nights: 3 }],
  );
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const real = stops.filter((s) => s.place.trim());
  const nights = real.reduce((n, s) => n + s.nights, 0);
  const end = addDays(start, nights);
  const edit = (i: number, change: Partial<NewStop>) =>
    setStops((all) => all.map((s, j) => (j === i ? { ...s, ...change } : s)));

  async function create() {
    setBusy(true);
    const found = await findPlaces(real);
    const trip = makeTrip({ name, start, stops: found }, new Date().toISOString());
    if (editing)
      updateTrip(editing.id, (t) => ({
        ...t,
        trip: { ...trip, travelers: t.trip.travelers },
        weather: null,
      }));
    else addTrip(trip);
    router.dismissTo("/");
  }
  async function importIt() {
    setBusy(true);
    setError(null);
    try {
      addTrip(await importFromLink(link));
      router.dismissTo("/");
    } catch (e) {
      setError(e instanceof ImportError ? e.message : "Something went wrong importing that link. Try again.");
      setBusy(false);
    }
  }

  return (
    <Page
      title={editing ? "Change the trip" : "New trip"}
      aside="where to, and for how long"
      footer={
        way === "hand" ? (
          <Button
            label={
              busy
                ? "Looking up the places"
                : editing
                  ? "Save"
                  : real.length
                    ? "Make the trip"
                    : "Name a place first"
            }
            disabled={busy || real.length === 0}
            onPress={() => void create()}
          />
        ) : (
          <Button label="Import" disabled={busy || !link.trim()} onPress={() => void importIt()} />
        )
      }
    >
      {!editing && (
        <Segmented<Way>
          value={way}
          onChange={setWay}
          options={[
            { value: "hand", label: "Type it in" },
            { value: "link", label: "From an agent’s link" },
          ]}
          style={{ marginVertical: 4 }}
        />
      )}
      {way === "link" ? (
        <View style={{ gap: Space.md }}>
          <Field
            value={link}
            onChangeText={setLink}
            placeholder="https://travefy.com/trip/itinerary/…"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            accessibilityLabel="Itinerary link"
          />
          {error && <Notice>{error}</Notice>}
          {busy && <ActivityIndicator color={c.accent} />}
          <Muted>
            Works with shared Travefy itineraries. Flights are joined, every night gets its stay, and missing
            transfers are flagged. The same link again updates the trip and keeps your looks.
          </Muted>
        </View>
      ) : (
        <>
          <Eyebrow style={{ color: c.ink, marginTop: 8 }}>Where</Eyebrow>
          {stops.map((s, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
              <StopLabel stop={{ title: s.place, tone: STOP_TONES[i % 5] ?? "wine" }} size="xs" />
              <View style={{ flex: 1, gap: 8 }}>
                <Field
                  value={s.place}
                  onChangeText={(place) => edit(i, { place, found: null })}
                  placeholder={i ? "And then?" : "A city, an island, a valley"}
                  autoCapitalize="words"
                  accessibilityLabel={`Stop ${i + 1}`}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Step
                    label="One night less"
                    sign="-"
                    off={s.nights <= 1}
                    onPress={() => edit(i, { nights: s.nights - 1 })}
                  />
                  <Text
                    style={{
                      minWidth: 74,
                      textAlign: "center",
                      fontFamily: Fonts.body,
                      fontSize: 15,
                      color: c.ink,
                    }}
                  >
                    {s.nights} night{s.nights === 1 ? "" : "s"}
                  </Text>
                  <Step
                    label="One night more"
                    sign="+"
                    off={s.nights >= 60}
                    onPress={() => edit(i, { nights: s.nights + 1 })}
                  />
                  <View style={{ flex: 1 }} />
                  {stops.length > 1 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove stop ${i + 1}`}
                      onPress={() => setStops(stops.filter((_, j) => j !== i))}
                      style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
                    >
                      <Icon name="close" color={c.muted} size={15} strokeWidth={1.8} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          ))}
          <Button
            label="Another stop"
            kind="secondary"
            onPress={() => setStops([...stops, { place: "", nights: 3 }])}
          />

          <View style={{ marginTop: Space.lg, gap: 4 }}>
            <Eyebrow style={{ color: c.ink }}>Leaving</Eyebrow>
            {nights > 0 && (
              <Hand size={24}>
                {rangeLabel(start, end)}, {inWords(nights)} night{nights === 1 ? "" : "s"}
              </Hand>
            )}
          </View>
          <Calendar value={start} end={end} onPick={setStart} />

          <Eyebrow style={{ color: c.ink, marginTop: Space.lg }}>What to call it</Eyebrow>
          <Field
            value={name}
            onChangeText={setName}
            placeholder={real.map((s) => s.place.trim()).join(" & ") || "Optional"}
            accessibilityLabel="Trip name"
          />
          <Muted>
            Place names are looked up once, for the weather and the time there. Nothing else is sent.
          </Muted>
        </>
      )}
    </Page>
  );
}

function Step({
  label,
  sign,
  off,
  onPress,
}: {
  label: string;
  sign: "+" | "-";
  off: boolean;
  onPress: () => void;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={off}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: c.ink,
        opacity: off ? 0.3 : 1,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: Fonts.body, fontSize: 20, lineHeight: 24, color: c.ink }}>
        {sign === "-" ? "−" : "+"}
      </Text>
    </Pressable>
  );
}
