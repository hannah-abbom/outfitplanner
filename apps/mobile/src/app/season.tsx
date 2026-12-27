import { capital, listWords, piecesOf, TRENDS, type Trend } from "@trip/core";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";

import { Page } from "@/components/page";
import { PieceThumb } from "@/components/piece";
import { Body, Button, Card, Eyebrow, Muted, Serif } from "@/components/ui";
import { Fonts, Space, usePalette } from "@/constants/theme";
import { handOver } from "@/lib/capture";
import { shortDate } from "@/lib/format";
import { useSeason } from "@/lib/season";
import { useStore } from "@/state/trip-store";

/** What's in this season, starting from what's already in the closet (OUT-05). */
export default function SeasonScreen() {
  const c = usePalette();
  const { closet } = useStore();
  const { trends, yours, missing, freshness } = useSeason();
  const have = new Set(yours.map((m) => m.trend.id));
  const rest = trends.filter((t) => !have.has(t.id));
  const partners = missing ? piecesOf(missing.goesWith, closet).slice(0, 3) : [];

  return (
    <Page title="What’s in" aside={yours.length ? "and already in your closet" : "this season"}>
      {trends.length === 0 && (
        <Body style={{ color: c.muted }}>
          These notes were last checked on {shortDate(TRENDS.checkedOn)}, too long ago to call this season’s.
        </Body>
      )}

      {yours.map((m, n) => (
        <TrendRow key={m.trend.id} trend={m.trend} first={n === 0}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -Space.xl }}
            contentContainerStyle={{ gap: 10, paddingHorizontal: Space.xl }}
          >
            {piecesOf(
              m.pieces.map((p) => p.id),
              closet,
            ).map((p) => (
              <View key={p.id} style={{ width: 92, gap: 6 }}>
                <PieceThumb
                  item={p}
                  width={92}
                  onPress={() => router.push({ pathname: "/piece/[id]", params: { id: p.id } })}
                />
                <Muted numberOfLines={2} style={{ fontSize: 12, lineHeight: 15 }}>
                  {p.name}
                </Muted>
              </View>
            ))}
          </ScrollView>
        </TrendRow>
      ))}

      {missing && (
        <Card style={{ gap: 10, marginTop: Space.sm }}>
          <Eyebrow>One piece away</Eyebrow>
          <Serif size={26}>{capital(missing.piece.name)}</Serif>
          <Body style={{ color: c.muted }}>
            Would finish “{missing.trend.name}”, with your {listWords(partners.map((p) => p.name))}.
          </Body>
          <Button
            label="Add to things to get"
            kind="secondary"
            onPress={() => {
              const id = handOver([
                {
                  name: capital(missing.piece.name),
                  category: missing.piece.categories[0],
                  color: missing.piece.colors[0] ?? null,
                  status: "to-get",
                },
              ]);
              router.push({ pathname: "/piece/[id]", params: { id } });
            }}
          />
        </Card>
      )}

      {rest.length > 0 && (
        <Eyebrow style={{ color: c.ink, marginTop: Space.lg }}>
          {yours.length ? "Also in, not in your closet" : "In right now"}
        </Eyebrow>
      )}
      {rest.map((t, n) => (
        <TrendRow key={t.id} trend={t} first={n === 0} />
      ))}

      <Muted style={{ marginTop: Space.md }}>
        Checked on {shortDate(TRENDS.checkedOn)}.{freshness === "stale" ? " It may have moved on since." : ""}{" "}
        {TRENDS.caveat}
      </Muted>
    </Page>
  );
}

function TrendRow({ trend, first, children }: { trend: Trend; first: boolean; children?: ReactNode }) {
  const c = usePalette();
  const [open, setOpen] = useState(false);
  const n = trend.sources.length;
  return (
    <View
      style={{ gap: 8, paddingVertical: Space.md, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}
    >
      <Serif size={children ? 26 : 21}>{trend.name}</Serif>
      <Body style={{ fontSize: 15, lineHeight: 21, color: c.muted }}>{trend.wear}</Body>
      {children && <View style={{ marginTop: 4 }}>{children}</View>}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Where “${trend.name}” comes from`}
        onPress={() => setOpen(!open)}
        hitSlop={8}
        style={{ alignSelf: "flex-start", minHeight: 28, justifyContent: "center" }}
      >
        <Muted style={{ fontSize: 13 }}>{open ? "Hide sources" : `${n} source${n === 1 ? "" : "s"}`}</Muted>
      </Pressable>
      {open &&
        trend.sources.map((s) => (
          <Pressable
            key={s.url}
            accessibilityRole="link"
            onPress={() => Linking.openURL(s.url)}
            style={{ minHeight: 32, justifyContent: "center" }}
          >
            <Text
              style={{
                fontFamily: Fonts.body,
                fontSize: 14,
                lineHeight: 19,
                color: c.ink,
                textDecorationLine: "underline",
              }}
            >
              {s.title}
            </Text>
          </Pressable>
        ))}
    </View>
  );
}
