import {
  CATEGORIES,
  CATEGORY_LABEL,
  guessFromName,
  plainName,
  type Category,
  type ClosetItem,
} from "@trip/core";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Icon } from "@/components/icons";
import { Arrive } from "@/components/motion";
import { Page } from "@/components/page";
import { PhotoTap } from "@/components/photo-tap";
import { Sticker } from "@/components/piece";
import { Body, Button, Chip, Field, Muted, Segmented } from "@/components/ui";
import { Fonts, Radius, useAppWidth, usePalette } from "@/constants/theme";
import { handedOver, pickPhotos, type Draft } from "@/lib/capture";
import { canCutOut, cutOut, type Cut, type CutFrom, type Point } from "@/lib/cutout";
import { keepImage } from "@/lib/keep";
import { newId, useStore } from "@/state/trip-store";

interface Shot {
  id: string;
  photo: string;
  source: ClosetItem["source"];
  state: "waiting" | "cutting" | "done" | "failed";
  cut: Cut | null;
  from: CutFrom;
  category: Category | null;
  /** Empty until they type one; the plain name stands in. */
  name: string;
  /** They said one shoe is right. */
  fine: boolean;
}

const toShot = (d: Draft): Shot[] =>
  d.image
    ? [
        {
          id: newId("p"),
          photo: d.image,
          source: d.source ?? "photo",
          state: canCutOut ? "waiting" : "done",
          cut: null,
          from: {},
          category: null,
          name: "",
          fine: false,
        },
      ]
    : [];

const nameOf = (s: Shot) => s.name.trim() || (s.category ? plainName(s.category, s.cut?.color ?? null) : "");
const oneShoe = (s: Shot) => s.category === "shoes" && !s.fine && s.cut?.count === 1;

function pieceOf(s: Shot, asSticker: boolean): ClosetItem {
  const name = nameOf(s);
  const guess = guessFromName(name);
  return {
    id: s.id,
    name,
    category: s.category ?? guess.category,
    color: guess.color ?? s.cut?.color ?? null,
    warmth: guess.warmth,
    tags: guess.tags,
    image: asSticker && s.cut ? s.cut.uri : s.photo,
    ...(asSticker && s.cut ? { original: s.photo } : {}),
    source: s.source,
    link: null,
    brand: null,
    note: null,
    status: "owned",
    addedAt: new Date().toISOString(),
  };
}

/**
 * Many photos at once (WRD-08): each is cut out in turn, and one tap says what it is. Its colour names it; the name
 * can be changed here or later.
 */
export default function PhotosScreen() {
  const c = usePalette();
  const width = useAppWidth();
  const { savePiece } = useStore();
  const { batch } = useLocalSearchParams<{ batch?: string }>();
  const [shots, setShots] = useState<Shot[]>(() => handedOver(batch).flatMap(toShot));
  const [asSticker, setAsSticker] = useState(true);
  const [chosen, setChosen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const edit = useCallback(
    (id: string, change: Partial<Shot>) =>
      setShots((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s))),
    [],
  );
  const make = useCallback(
    async (shot: Shot, from: CutFrom) => {
      edit(shot.id, { state: "cutting", from });
      try {
        const cut = await cutOut(shot.photo, from);
        edit(shot.id, cut ? { state: "done", cut } : { state: "failed" });
      } catch {
        edit(shot.id, { state: "failed" });
      }
    },
    [edit],
  );

  // One after another, in the order they were picked.
  useEffect(() => {
    const next = shots.find((s) => s.state === "waiting");
    if (!next || shots.some((s) => s.state === "cutting")) return;
    const t = setTimeout(() => void make(next, {}), 0);
    return () => clearTimeout(t);
  }, [shots, make]);

  const ready = shots.filter((s) => s.category && s.state !== "waiting" && s.state !== "cutting");
  const toCheck = shots.filter((s) => s.state === "failed" || oneShoe(s)).length;
  // The card at the bottom: what they tapped, or the first one that still needs saying what it is.
  const current =
    shots.find((s) => s.id === chosen) ??
    shots.find((s) => !s.category && s.state !== "waiting") ??
    shots.find((s) => !s.category);
  const tile = (width - 48 - 20) / 3;

  async function save() {
    setSaving(true);
    for (const s of ready) {
      const piece = pieceOf(s, asSticker);
      const [image, original] = await Promise.all([keepImage(piece.image), keepImage(piece.original)]);
      savePiece({ ...piece, image, original });
    }
    router.replace("/closet");
  }
  const more = async () => {
    const picked = await pickPhotos().catch(() => []);
    setShots((all) => [...all, ...picked.flatMap(toShot)]);
  };

  return (
    <Page
      title="Add pieces"
      aside={canCutOut ? "photos in, stickers out" : "one tap each"}
      footer={
        shots.length > 0 && (
          <View style={{ gap: 10 }}>
            {current && (
              <Card
                key={current.id}
                shot={current}
                busy={current.state === "cutting" || current.state === "waiting"}
                onKind={(category) => {
                  edit(current.id, { category });
                  // On to the next one by itself, unless this needs a second look.
                  if (!oneShoe({ ...current, category })) setChosen(null);
                  else setChosen(current.id);
                }}
                onName={(name) => edit(current.id, { name })}
                onFrom={(from) => void make(current, from)}
                onFine={() => {
                  edit(current.id, { fine: true });
                  setChosen(null);
                }}
                onRemove={() => {
                  setShots((all) => all.filter((s) => s.id !== current.id));
                  setChosen(null);
                }}
              />
            )}
            <Button
              label={
                saving
                  ? "Putting them away"
                  : ready.length
                    ? `Put ${ready.length} in the closet`
                    : "Say what each one is"
              }
              disabled={saving || ready.length === 0}
              onPress={() => void save()}
            />
          </View>
        )
      }
    >
      <View
        style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}
      >
        <Muted>
          {shots.length} photo{shots.length === 1 ? "" : "s"}
          {toCheck ? `, ${toCheck} to check` : ""}
        </Muted>
        {canCutOut && shots.length > 0 && (
          <Segmented<"sticker" | "photo">
            value={asSticker ? "sticker" : "photo"}
            onChange={(v) => setAsSticker(v === "sticker")}
            options={[
              { value: "sticker", label: "Stickers" },
              { value: "photo", label: "Photos" },
            ]}
          />
        )}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {shots.map((s) => (
          <Tile
            key={s.id}
            shot={s}
            size={tile}
            asSticker={asSticker}
            on={current?.id === s.id}
            onPress={() => setChosen(s.id)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => void more()}
          style={{
            width: tile,
            height: 126,
            borderRadius: Radius.md,
            borderWidth: 1.5,
            borderStyle: "dashed",
            borderColor: c.dot,
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Icon name="plus" color={c.muted} size={22} strokeWidth={1.6} />
          <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: c.muted }}>
            {shots.length ? "More photos" : "Choose photos"}
          </Text>
        </Pressable>
      </View>
    </Page>
  );
}

function Tile({
  shot,
  size,
  asSticker,
  on,
  onPress,
}: {
  shot: Shot;
  size: number;
  asSticker: boolean;
  on: boolean;
  onPress: () => void;
}) {
  const c = usePalette();
  const busy = shot.state === "waiting" || shot.state === "cutting";
  const check = shot.state === "failed" || oneShoe(shot);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on, busy }}
      accessibilityLabel={nameOf(shot) || "A piece that needs a kind"}
      onPress={onPress}
      style={{ width: size, gap: 6 }}
    >
      <View
        style={{
          width: size,
          height: 126,
          borderRadius: Radius.md,
          backgroundColor: check ? c.alert : c.surface,
          borderWidth: on ? 2 : 0,
          borderColor: c.ink,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {shot.cut && asSticker ? (
          <Arrive key={shot.cut.uri}>
            <Sticker item={pieceOf(shot, true)} w={size - 20} h={108} />
          </Arrive>
        ) : (
          <Image
            source={{ uri: shot.photo }}
            style={{ width: "100%", height: "100%", opacity: busy ? 0.45 : 1 }}
            contentFit="cover"
          />
        )}
        {busy && (
          <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
            {shot.state === "cutting" && <ActivityIndicator color={c.ink} />}
          </View>
        )}
        {shot.cut && asSticker && (
          <Image
            source={{ uri: shot.photo }}
            style={{ position: "absolute", left: 6, bottom: 6, width: 28, height: 36, borderRadius: 5 }}
            contentFit="cover"
          />
        )}
      </View>
      <Text
        numberOfLines={1}
        style={{ fontFamily: Fonts.body, fontSize: 13, color: shot.category ? c.ink : c.faint }}
      >
        {nameOf(shot) || (busy ? "Cutting out" : "What is it?")}
      </Text>
    </Pressable>
  );
}

function Card({
  shot,
  busy,
  onKind,
  onName,
  onFrom,
  onFine,
  onRemove,
}: {
  shot: Shot;
  busy: boolean;
  onKind: (k: Category) => void;
  onName: (name: string) => void;
  onFrom: (from: CutFrom) => void;
  onFine: () => void;
  onRemove: () => void;
}) {
  const c = usePalette();
  const failed = shot.state === "failed";
  const shoe = oneShoe(shot);
  const alert = failed || shoe;
  const ink = alert ? c.onAlert : c.ink;
  const onTap = (at: Point) =>
    onFrom(shoe ? { ...shot.from, plus: [...(shot.from.plus ?? []), at] } : { at });
  const leaveOut = (
    <Pressable
      accessibilityRole="button"
      onPress={onRemove}
      style={{ alignSelf: "flex-start", minHeight: 34, justifyContent: "center", paddingHorizontal: 6 }}
    >
      <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: ink, textDecorationLine: "underline" }}>
        Leave this one out
      </Text>
    </Pressable>
  );
  return (
    <Arrive
      by="rise"
      style={{
        borderRadius: Radius.lg,
        padding: 14,
        gap: 12,
        backgroundColor: alert ? c.alert : c.surface,
      }}
    >
      <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
        {canCutOut && (
          <PhotoTap
            uri={shot.photo}
            width={alert ? 104 : 64}
            most={alert ? 136 : 72}
            points={[...(shot.from.at ? [shot.from.at] : []), ...(shot.from.plus ?? [])]}
            disabled={busy}
            label={shoe ? "Tap the other shoe in the photo" : "Tap the piece in the photo to cut it out"}
            onTap={onTap}
          />
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontFamily: Fonts.medium, fontSize: 17, lineHeight: 22, color: ink }}>
            {shoe
              ? "Is the other shoe missing?"
              : failed
                ? "Which piece is it?"
                : shot.category
                  ? nameOf(shot)
                  : "What is this one?"}
          </Text>
          <Body style={{ fontSize: 14, lineHeight: 19, color: alert ? c.onAlert : c.muted }}>
            {busy
              ? "Cutting it out of the photo."
              : shoe
                ? "Tap it in the photo and it joins this one."
                : failed
                  ? "Tap it in the photo to lift it out. Or keep the photo as it is."
                  : canCutOut
                    ? "Pick a kind. If it’s cut out wrong, tap the piece in the photo."
                    : "Pick a kind."}
          </Body>
          {shoe && <Chip label="It’s fine" onPress={onFine} />}
        </View>
      </View>
      {!shoe && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {CATEGORIES.map((k) => (
            <Chip key={k} label={CATEGORY_LABEL[k]} on={shot.category === k} onPress={() => onKind(k)} />
          ))}
          {leaveOut}
        </View>
      )}
      {shot.category && !shoe && (
        <Field
          value={shot.name}
          onChangeText={onName}
          placeholder={nameOf({ ...shot, name: "" })}
          accessibilityLabel="Name"
          style={{ backgroundColor: c.paper }}
        />
      )}
      {shoe && leaveOut}
    </Arrive>
  );
}
