import {
  essentialsFor,
  isDressed,
  packingList,
  requirementsFor,
  type PackItem,
  type PackLine,
} from "@trip/core";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { BackHeader } from "@/components/back-header";
import { CheckRow, Tick } from "@/components/check";
import { StopDot } from "@/components/label";
import { Sticker } from "@/components/piece";
import {
  Body,
  Button,
  Eyebrow,
  Hand,
  Muted,
  ProgressLine,
  Screen,
  Strong,
  Tag,
  Title,
} from "@/components/ui";
import { Fonts, usePalette } from "@/constants/theme";
import { dateBlock } from "@/lib/format";
import { useStops } from "@/lib/stops";
import { useTrip } from "@/state/trip-store";

/** What's going (PCK-01, PCK-02): each piece once, under the first stop that needs it, then papers and the rest. */
export default function SuitcaseScreen() {
  const c = usePalette();
  const t = useTrip();
  const { days, stops } = useStops();
  if (!t.trip) {
    return (
      <Screen tabs={false}>
        <BackHeader label="Back" />
        <Title>The suitcase</Title>
        <Muted>Add a trip first, then the pieces you put on its days land here.</Muted>
      </Screen>
    );
  }
  const lines = packingList(t.closet, stops, t.looks, t.packed);
  const packed = lines.filter((l) => l.packed).length;
  const bare = days.filter((d) => !isDressed(t.looks[d.date])).length;
  const extras = essentialsFor(t.trip, requirementsFor(t.trip));
  const groups = [
    ...stops.map((s) => ({
      key: s.id,
      title: s.title,
      tone: s.tone,
      of: lines.filter((l) => l.stops[0] === s.id),
    })),
    { key: "extra", title: "Extras", tone: null, of: lines.filter((l) => l.stops.length === 0) },
  ].filter((g) => g.of.length > 0);

  return (
    <Screen tabs={false}>
      <BackHeader label="Back" />
      <View style={{ gap: 4 }}>
        <Eyebrow>{t.trip.name}</Eyebrow>
        <Title>The suitcase</Title>
        <Hand size={28}>{caseLine(packed, lines.length)}</Hand>
      </View>
      {lines.length > 0 && (
        <View style={{ gap: 10, marginTop: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
            <Text style={{ fontFamily: Fonts.title, fontSize: 40, lineHeight: 44, color: c.ink }}>
              {packed}
            </Text>
            <Muted style={{ fontSize: 16 }}>
              of {lines.length} piece{lines.length === 1 ? "" : "s"} packed
            </Muted>
          </View>
          <ProgressLine value={packed / lines.length} />
        </View>
      )}
      {bare > 0 && (
        <View style={{ gap: 10, marginTop: 6 }}>
          <Muted>
            {bare} day{bare === 1 ? "" : "s"} still without a look. Their pieces join as you dress them.
          </Muted>
          <Button label="Plan the looks" kind="secondary" onPress={() => router.navigate("/looks")} />
        </View>
      )}

      {groups.map((g) => (
        <View key={g.key} style={{ marginTop: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
            <StopDot tone={g.tone} />
            <Eyebrow style={{ color: c.ink }}>
              {g.title} · {g.of.length}
            </Eyebrow>
          </View>
          {g.of.map((l, i) => (
            <PieceRow
              key={l.item.id}
              line={l}
              last={i === g.of.length - 1}
              onToggle={() => t.togglePacked(`piece:${l.item.id}`)}
            />
          ))}
        </View>
      ))}

      <Extras title="Papers" items={extras.filter((i) => i.category === "documents")} />
      <Extras title="Essentials" items={extras.filter((i) => i.category === "essentials")} />
    </Screen>
  );
}

function caseLine(packed: number, of: number): string {
  if (!of) return "empty so far";
  if (packed === of) return "all in";
  return packed / of >= 0.5 ? "more than half in" : packed ? "getting there" : "wide open";
}

function wornLine({ wears, dates }: PackLine): string {
  if (!wears) return "Not in a look yet";
  return `Worn ${wears === 1 ? "once" : wears === 2 ? "twice" : `${wears} times`}, on ${dates
    .map((d) => dateBlock(d).day)
    .join(", ")}`;
}

function PieceRow({ line, last, onToggle }: { line: PackLine; last: boolean; onToggle: () => void }) {
  const c = usePalette();
  const { item, packed } = line;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.line,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name}`}
        onPress={() => router.push({ pathname: "/piece/[id]", params: { id: item.id } })}
        style={{ paddingVertical: 8 }}
      >
        <Sticker item={item} w={48} h={52} />
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: packed }}
        accessibilityLabel={`${item.name}. ${wornLine(line)}`}
        onPress={onToggle}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68 }}
      >
        <View style={{ flex: 1, gap: 2, opacity: packed ? 0.55 : 1 }}>
          <Strong numberOfLines={2}>{item.name}</Strong>
          <Muted style={{ fontSize: 13 }}>{wornLine(line)}</Muted>
        </View>
        {item.status === "to-get" && !packed && (
          <View>
            <Tag tone="todo">To get</Tag>
          </View>
        )}
        <Tick on={packed} />
      </Pressable>
    </View>
  );
}

function Extras({ title, items }: { title: string; items: PackItem[] }) {
  const c = usePalette();
  const t = useTrip();
  if (!items.length) return null;
  return (
    <View style={{ marginTop: 18 }}>
      <Eyebrow style={{ color: c.ink, marginBottom: 2 }}>{title}</Eyebrow>
      {items.map((item, i) => (
        <CheckRow
          key={item.id}
          on={!!t.packed[item.id]}
          onToggle={() => t.togglePacked(item.id)}
          last={i === items.length - 1}
          label={item.label}
        >
          <Body>
            {item.label}
            {item.quantity > 1 ? ` ×${item.quantity}` : ""}
          </Body>
          {item.detail && <Muted>{item.detail}</Muted>}
        </CheckRow>
      ))}
    </View>
  );
}
