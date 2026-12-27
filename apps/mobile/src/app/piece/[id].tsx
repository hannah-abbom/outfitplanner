import {
  CATEGORIES,
  CATEGORY_LABEL,
  COLORS,
  guessFromName,
  STYLE_TAGS,
  type Category,
  type ClosetItem,
  type StyleTag,
  type Warmth,
} from "@trip/core";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Page } from "@/components/page";
import { StickerMaker } from "@/components/sticker-maker";
import { Button, Chip, Eyebrow, Field, Muted, Segmented } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { handedOver } from "@/lib/capture";
import { keepImage } from "@/lib/keep";
import { newId, useStore } from "@/state/trip-store";

const TAG_LABEL: Record<StyleTag, string> = {
  casual: "Casual",
  dressy: "Dressy",
  active: "Active",
  beach: "Beach",
  rain: "Rain-ready",
};

/** Adding or editing one piece. A first guess fills in from the name, so it's mostly a confirmation. */
export default function PieceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = usePalette();
  const { closet, savePiece, removePiece } = useStore();
  const existing = closet.find((i) => i.id === id);

  const [item, setItem] = useState<ClosetItem>(() => {
    if (existing) return existing;
    const d = handedOver(id)[0] ?? {};
    const name = d.name ?? "";
    const guess = guessFromName(name);
    return {
      id: newId("p"),
      name,
      category: d.category ?? guess.category,
      color: d.color ?? guess.color,
      warmth: d.warmth ?? guess.warmth,
      tags: d.tags ?? guess.tags,
      image: d.image ?? null,
      source: d.source ?? "manual",
      link: d.link ?? null,
      brand: d.brand ?? null,
      note: d.note ?? null,
      status: d.status ?? "owned",
      addedAt: new Date().toISOString(),
    };
  });
  // Fields the person picked by hand stop following the name.
  const [touched, setTouched] = useState<Set<string>>(
    () => new Set(existing ? ["category", "color", "warmth", "tags"] : []),
  );
  const set = <K extends keyof ClosetItem>(key: K, value: ClosetItem[K]) => {
    setTouched((t) => new Set(t).add(key));
    setItem((i) => ({ ...i, [key]: value }));
  };
  const rename = (name: string) => {
    const g = guessFromName(name);
    setItem((i) => ({
      ...i,
      name,
      category: touched.has("category") ? i.category : g.category,
      color: touched.has("color") || (!g.color && i.color) ? i.color : g.color,
      warmth: touched.has("warmth") ? i.warmth : g.warmth,
      tags: touched.has("tags") ? i.tags : g.tags,
    }));
  };

  const valid = item.name.trim().length > 0;
  const [saving, setSaving] = useState(false);

  return (
    <Page title={existing ? "Edit piece" : "New piece"}>
      <StickerMaker
        item={item}
        auto={!existing}
        onChange={(images, color) =>
          setItem((i) => ({
            ...i,
            ...images,
            color: i.color ?? (touched.has("color") ? null : (color ?? null)),
          }))
        }
      />
      {!item.image && <Muted style={{ textAlign: "center" }}>No photo yet: drawn in its colour.</Muted>}

      <Eyebrow style={{ marginTop: Space.sm }}>Name</Eyebrow>
      <Field
        value={item.name}
        onChangeText={rename}
        placeholder="e.g. Ivory linen shirt"
        accessibilityLabel="Name"
        style={{ fontFamily: Fonts.title, fontSize: 24, minHeight: 58 }}
      />

      <Eyebrow style={{ marginTop: Space.sm }}>What it is</Eyebrow>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {CATEGORIES.map((k: Category) => (
          <Chip
            key={k}
            label={CATEGORY_LABEL[k]}
            on={item.category === k}
            onPress={() => set("category", k)}
          />
        ))}
      </View>

      <Eyebrow style={{ marginTop: Space.sm }}>Colour{item.color ? ` · ${item.color}` : ""}</Eyebrow>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {Object.entries(COLORS).map(([name, hex]) => {
          const on = item.color === name;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityState={{ selected: on }}
              onPress={() => set("color", on ? null : name)}
              hitSlop={4}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: hex,
                borderWidth: on ? 3 : 1,
                borderColor: on ? c.accent : c.drawn,
              }}
            />
          );
        })}
      </View>

      <Eyebrow style={{ marginTop: Space.sm }}>Warmth</Eyebrow>
      <Segmented<Warmth>
        value={item.warmth}
        onChange={(v) => set("warmth", v)}
        options={[
          { value: "light", label: "Light" },
          { value: "mid", label: "Mid" },
          { value: "warm", label: "Warm" },
        ]}
      />

      <Eyebrow style={{ marginTop: Space.sm }}>Good for</Eyebrow>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {STYLE_TAGS.map((tag) => {
          const on = item.tags.includes(tag);
          return (
            <Chip
              key={tag}
              label={TAG_LABEL[tag]}
              on={on}
              onPress={() => set("tags", on ? item.tags.filter((x) => x !== tag) : [...item.tags, tag])}
            />
          );
        })}
      </View>

      <Eyebrow style={{ marginTop: Space.sm }}>Do you have it?</Eyebrow>
      <Segmented<ClosetItem["status"]>
        value={item.status}
        onChange={(v) => set("status", v)}
        options={[
          { value: "owned", label: "I have it" },
          { value: "to-get", label: "To get" },
        ]}
      />

      <Eyebrow style={{ marginTop: Space.sm }}>Note</Eyebrow>
      <Field
        value={item.note ?? ""}
        onChangeText={(v) => set("note", v.trim() ? v : null)}
        placeholder="e.g. For Cape Town, or goes with the blue trikini"
        accessibilityLabel="Note"
      />
      <Muted>The stylist reads this when it suggests looks.</Muted>

      <Eyebrow style={{ marginTop: Space.sm }}>Brand and link</Eyebrow>
      <Field
        value={item.brand ?? ""}
        onChangeText={(v) => set("brand", v.trim() ? v : null)}
        placeholder="Brand (optional)"
        accessibilityLabel="Brand"
      />
      <Field
        value={item.link ?? ""}
        onChangeText={(v) => set("link", v.trim() ? v.trim() : null)}
        placeholder="Product link (optional)"
        autoCapitalize="none"
        keyboardType="url"
        accessibilityLabel="Product link"
      />

      <Button
        label={saving ? "Saving" : existing ? "Save" : "Add to closet"}
        disabled={!valid || saving}
        onPress={async () => {
          setSaving(true);
          // Photos and stickers go to the device's image store; the closet keeps a short reference to them.
          const [image, original] = await Promise.all([keepImage(item.image), keepImage(item.original)]);
          savePiece({ ...item, image, original, name: item.name.trim() });
          router.back();
        }}
        style={{ marginTop: Space.md }}
      />
      {existing && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            removePiece(item.id);
            router.back();
          }}
          style={{ alignSelf: "center", padding: Space.md, minHeight: 44 }}
        >
          <Text
            style={{ fontFamily: Fonts.body, fontSize: 15, color: c.ink, textDecorationLine: "underline" }}
          >
            Remove from closet
          </Text>
        </Pressable>
      )}
    </Page>
  );
}
