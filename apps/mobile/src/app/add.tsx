import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { Icon, type IconName } from "@/components/icons";
import { Page } from "@/components/page";
import { Button, Eyebrow, Field, Muted, Notice, Row, Strong } from "@/components/ui";
import { Space, usePalette } from "@/constants/theme";
import {
  CaptureError,
  pickPhotos,
  readLink,
  setDraft,
  setDrafts,
  takePhoto,
  type Draft,
} from "@/lib/capture";
import { warmUpCutOut } from "@/lib/cutout";
import { useTrip } from "@/state/trip-store";

/** The plus button: clothes first, because the closet is what the planner is built from; then trips. */
export default function AddScreen() {
  const c = usePalette();
  const { trip } = useTrip();
  const [link, setLink] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Load the sticker cutter while they choose photos, so the first sticker is quick.
  useEffect(() => warmUpCutOut(), []);

  /** One piece opens in the editor; several go to the screen that sorts them together. */
  async function go(get: () => Promise<Draft[]>) {
    setError(null);
    setBusy(true);
    try {
      const got = await get();
      const [first] = got;
      if (!first) return;
      if (got.length > 1) {
        setDrafts(got);
        router.replace("/photos");
      } else {
        setDraft(first);
        router.replace({ pathname: "/piece/[id]", params: { id: "new" } });
      }
    } catch (e) {
      setError(e instanceof CaptureError ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const one = (d: Draft | null): Draft[] => (d ? [d] : []);

  return (
    <Page title="Add" aside="photos in, stickers out">
      <Eyebrow style={{ marginTop: Space.md, color: c.ink }}>To your closet</Eyebrow>
      <View>
        <Option
          icon="image"
          title="Photos and screenshots"
          detail="Pick as many as you like"
          onPress={() => void go(pickPhotos)}
        />
        <Option
          icon="camera"
          title="Take a photo"
          detail="Lay the piece flat in good light"
          onPress={() => void go(async () => one(await takePhoto()))}
        />
        <Option
          icon="link"
          title="Paste a link"
          detail="From the shop’s product page"
          onPress={() => setShowLink(!showLink)}
        />
        {showLink && (
          <View style={{ gap: Space.sm, paddingVertical: Space.md }}>
            <Field
              value={link}
              onChangeText={setLink}
              placeholder="https://"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              accessibilityLabel="Product link"
            />
            <Button
              label="Add from link"
              onPress={() => void go(async () => one(await readLink(link)))}
              disabled={!link.trim()}
            />
          </View>
        )}
        <Option
          icon="hanger"
          title="Type it in"
          detail="Name it and pick a colour"
          onPress={() => void go(async () => [{ source: "manual" }])}
          last
        />
      </View>

      {busy && <ActivityIndicator color={c.accent} />}
      {error && <Notice>{error}</Notice>}

      <Eyebrow style={{ marginTop: Space.lg, color: c.ink }}>Trips</Eyebrow>
      <View>
        <Option
          icon="arch"
          title="New trip"
          detail="Where you’re going, and for how long"
          onPress={() => router.replace("/new-trip")}
        />
        <Option
          icon="file"
          title="Import an itinerary"
          detail="From your travel agent’s Travefy link"
          onPress={() => router.replace({ pathname: "/new-trip", params: { from: "link" } })}
          last={!trip}
        />
        {trip && (
          <Option
            icon="shield"
            title="Who’s traveling"
            detail={`Passports for ${trip.name}`}
            onPress={() => router.replace("/trip-settings")}
            last
          />
        )}
      </View>
      <Muted style={{ marginTop: Space.sm }}>Everything stays on this device.</Muted>
    </Page>
  );
}

function Option({
  icon,
  title,
  detail,
  onPress,
  last,
}: {
  icon: IconName;
  title: string;
  detail: string;
  onPress: () => void;
  last?: boolean;
}) {
  const c = usePalette();
  return (
    <Row onPress={onPress} {...(last ? { last } : {})} accessibilityLabel={title}>
      <Icon name={icon} color={c.ink} size={22} strokeWidth={1.6} />
      <View style={{ flex: 1 }}>
        <Strong>{title}</Strong>
        <Muted>{detail}</Muted>
      </View>
      <Icon name="chevronRight" color={c.faint} size={16} strokeWidth={1.6} />
    </Row>
  );
}
