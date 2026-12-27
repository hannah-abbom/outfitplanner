import { CATEGORIES, CATEGORY_LABEL, packingList, type Category, type ClosetItem } from "@trip/core";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dial } from "@/components/dial";
import { Icon } from "@/components/icons";
import { StopDot } from "@/components/label";
import { PressScale } from "@/components/motion";
import { Sticker } from "@/components/piece";
import { Body, Button, Chip, Eyebrow, Field, Hand, Muted, Screen, Title } from "@/components/ui";
import { Fonts, Radius, useAppWidth, usePalette } from "@/constants/theme";
import { useBarHeight } from "@/lib/bar";
import { sampleCloset } from "@/lib/sample";
import { useSeason } from "@/lib/season";
import { useStops } from "@/lib/stops";
import { useStore, useTrip } from "@/state/trip-store";

type Kind = Category | "all";
const ONE: Record<Category, string> = {
  top: "a top",
  bottom: "a bottom",
  dress: "a dress",
  set: "a set",
  layer: "a layer",
  shoes: "shoes",
  swim: "swimwear",
  bag: "a bag",
  accessory: "an accessory",
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Everything you own or plan to get (WRD-01 to WRD-04, WRD-09), by kind on a dial and by stop underneath. */
export default function ClosetScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const width = useAppWidth();
  const bar = useBarHeight();
  const { closet, savePiece } = useStore();
  const { looks, packed } = useTrip();
  const { stops } = useStops();
  const season = useSeason();
  const [kind, setKind] = useState<Kind>("all");
  const [stop, setStop] = useState<string | null>(null);
  const [search, setSearch] = useState<string | null>(null);

  if (closet.length === 0) {
    return (
      <Screen>
        <Eyebrow>Closet</Eyebrow>
        <Title>Start with what you own</Title>
        <Hand size={28}>photos in, stickers out</Hand>
        <Body style={{ color: c.muted }}>
          Add photos of your clothes, or screenshots of things you’ve bought. Each one becomes a sticker you
          can put on a day, and the closet comes along on every trip.
        </Body>
        <View style={{ gap: 10, marginTop: 12 }}>
          <Button label="Add clothes" onPress={() => router.push("/add")} />
          <Button
            label="Try sample pieces"
            kind="secondary"
            onPress={() => sampleCloset().forEach(savePiece)}
          />
        </View>
      </Screen>
    );
  }

  const kinds = CATEGORIES.filter((k) => closet.some((i) => i.category === k));
  const shownKind: Kind = kind === "all" || kinds.includes(kind) ? kind : "all";
  const lines = new Map(packingList(closet, stops, looks, packed).map((l) => [l.item.id, l]));
  const wanted = search?.trim().toLowerCase() ?? "";
  const ofKind = closet.filter((i) =>
    wanted
      ? [i.name, i.brand, i.color, i.note].some((x) => x?.toLowerCase().includes(wanted))
      : shownKind === "all" || i.category === shownKind,
  );
  const stopsHere = stops
    .map((s) => ({ s, n: ofKind.filter((i) => lines.get(i.id)?.stops.includes(s.id)).length }))
    .filter((x) => x.n > 0);
  const unplaced = ofKind.filter((i) => !lines.get(i.id)?.stops.length).length;
  const chosen = stop === "none" ? unplaced > 0 : stopsHere.some((x) => x.s.id === stop);
  const shown = ofKind.filter((i) => {
    if (!chosen) return true;
    const at = lines.get(i.id)?.stops ?? [];
    return stop === "none" ? at.length === 0 : at.includes(stop ?? "");
  });
  const toGet = closet.filter((i) => i.status === "to-get").length;
  const packedHere = ofKind.filter((i) => lines.get(i.id)?.packed).length;
  const label =
    shownKind === "all"
      ? plural(ofKind.length, "piece")
      : `${ofKind.length} ${CATEGORY_LABEL[shownKind].toLowerCase()}`;
  const card = (width - 48 - 14) / 2;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.paper }}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: bar + 30 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-end",
          paddingHorizontal: 24,
        }}
      >
        <View style={{ gap: 2 }}>
          <Eyebrow>
            {plural(closet.length, "piece")}
            {toGet ? ` · ${toGet} to get` : ""}
          </Eyebrow>
          <Title style={{ fontSize: 46, lineHeight: 52 }}>Closet</Title>
        </View>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={search === null ? "Search the closet" : "Close search"}
          onPress={() => setSearch(search === null ? "" : null)}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: c.ink,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 6,
          }}
        >
          <Icon name={search === null ? "search" : "close"} color={c.ink} size={19} strokeWidth={1.8} />
        </PressScale>
      </View>

      {search !== null ? (
        <View style={{ paddingHorizontal: 24, paddingVertical: 16 }}>
          <Field
            autoFocus
            value={search}
            onChangeText={setSearch}
            placeholder="A name, a brand, a colour"
            accessibilityLabel="Search the closet"
          />
        </View>
      ) : (
        <View style={{ height: 178 }}>
          <Dial
            width={width}
            names={[
              { key: "all", label: "All" },
              ...kinds.map((k) => ({ key: k, label: CATEGORY_LABEL[k] })),
            ]}
            value={shownKind}
            onChange={(k) => {
              setKind(k as Kind);
              setStop(null);
            }}
          />
          <Eyebrow style={{ textAlign: "center", fontSize: 11, marginTop: -6 }}>
            {label}
            {stops.length > 0 ? ` · ${packedHere} packed` : ""}
          </Eyebrow>
          {kinds.length > 2 && (
            <Hand size={20} style={{ position: "absolute", right: 24, top: 142 }}>
              turn the dial
            </Hand>
          )}
        </View>
      )}

      {stops.length > 0 && (stopsHere.length > 0 || unplaced > 0) && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 24, paddingBottom: 14 }}
        >
          {stopsHere.map(({ s, n }) => (
            <Chip
              key={s.id}
              label={`${s.title} ${n}`}
              mark={<StopDot tone={s.tone} />}
              on={stop === s.id}
              onPress={() => setStop(stop === s.id ? null : s.id)}
            />
          ))}
          {unplaced > 0 && (
            <Chip
              label={`Not placed ${unplaced}`}
              mark={stop === "none" ? undefined : <StopDot tone={null} />}
              on={stop === "none"}
              onPress={() => setStop(stop === "none" ? null : "none")}
            />
          )}
        </ScrollView>
      )}

      {search === null && shownKind === "all" && !chosen && season.yours.length > 0 && (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`What’s in this season: ${plural(season.yours.length, "trend")} you already have`}
          onPress={() => router.push("/season")}
          to={0.98}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            minHeight: 60,
            marginHorizontal: 24,
            marginBottom: 14,
            paddingHorizontal: 18,
            borderRadius: Radius.md,
            borderWidth: 1,
            borderColor: c.ink,
          }}
        >
          <Text style={{ fontFamily: Fonts.title, fontSize: 22, lineHeight: 28, color: c.ink }}>
            What’s in
          </Text>
          <Text
            numberOfLines={1}
            style={{ flex: 1, fontFamily: Fonts.body, fontSize: 14, color: c.muted, textAlign: "right" }}
          >
            {season.yours.length} you already have
          </Text>
          <Icon name="chevronRight" color={c.ink} size={16} strokeWidth={1.8} />
        </PressScale>
      )}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, paddingHorizontal: 24 }}>
        {shown.map((i) => {
          const l = lines.get(i.id);
          const first = stops.find((s) => s.id === l?.stops[0]);
          return (
            <PieceCard
              key={i.id}
              item={i}
              width={card}
              dot={stops.length > 0 ? (first?.tone ?? null) : undefined}
              detail={
                stops.length === 0
                  ? (i.brand ?? CATEGORY_LABEL[i.category])
                  : [
                      first
                        ? first.title + (l && l.stops.length > 1 ? ` +${l.stops.length - 1}` : "")
                        : "Not placed",
                      i.status === "to-get" ? "to get" : l?.packed ? "packed" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")
              }
            />
          );
        })}
        {search === null && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/add")}
            style={{
              width: card,
              minHeight: 160,
              borderRadius: Radius.md,
              borderWidth: 1.5,
              borderStyle: "dashed",
              borderColor: c.dot,
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Icon name="plus" color={c.muted} size={26} strokeWidth={1.6} />
            <Text style={{ fontFamily: Fonts.medium, fontSize: 15, color: c.muted }}>
              Add {shownKind === "all" ? "pieces" : ONE[shownKind]}
            </Text>
          </Pressable>
        )}
        {search !== null && shown.length === 0 && <Muted>Nothing in your closet matches that.</Muted>}
      </View>
    </ScrollView>
  );
}

function PieceCard({
  item,
  width,
  dot,
  detail,
}: {
  item: ClosetItem;
  width: number;
  /** The stop's colours, null for no stop, or nothing at all when there's no trip. */
  dot: Parameters<typeof StopDot>[0]["tone"] | undefined;
  detail: string;
}) {
  const c = usePalette();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${detail}`}
      onPress={() => router.push({ pathname: "/piece/[id]", params: { id: item.id } })}
      to={0.97}
      style={{ width, padding: 14, gap: 6, borderRadius: Radius.md, backgroundColor: c.surface }}
    >
      <View style={{ height: 138, alignItems: "center", justifyContent: "center" }}>
        <Sticker item={item} w={width - 40} h={134} />
      </View>
      <Text
        numberOfLines={2}
        style={{ fontFamily: Fonts.medium, fontSize: 15, lineHeight: 19, color: c.ink }}
      >
        {item.name}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {dot !== undefined && <StopDot tone={dot} />}
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: Fonts.body, fontSize: 13, color: c.muted }}>
          {detail}
        </Text>
      </View>
    </PressScale>
  );
}
