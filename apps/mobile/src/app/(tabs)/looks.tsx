import {
  dayPhrase,
  everydayIdeas,
  isDressed,
  lookLine,
  LOOK_SLOTS,
  piecesOf,
  stopsOfPiece,
  type ClosetItem,
  type IsoDate,
  type LookSlot,
  type Stop,
  type TripDay,
} from "@trip/core";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DayPills } from "@/components/day-pills";
import { Drawer } from "@/components/drawer";
import { Icon } from "@/components/icons";
import { PressScale } from "@/components/motion";
import { PlanSheet } from "@/components/plan-sheet";
import { boardIn, Stage } from "@/components/stage";
import { StylistSheet } from "@/components/stylist-sheet";
import { Body, Button, Eyebrow, Hand, Screen, Segmented, Title } from "@/components/ui";
import { Fonts, TONES, useAppWidth, usePalette } from "@/constants/theme";
import { useBarHeight } from "@/lib/bar";
import { shortDate, todayIso, weekdayOf } from "@/lib/format";
import { useSeason } from "@/lib/season";
import { useStops } from "@/lib/stops";
import { temp } from "@/lib/weather";
import { lookKey, useTrip } from "@/state/trip-store";

/** The planner (OUT-01 to OUT-07): one day at a time, its look laid out as a collage over the shelf it came from. */
export default function LooksScreen() {
  const c = usePalette();
  const { trip } = useTrip();
  const { days, stops, stopOf } = useStops();
  const params = useLocalSearchParams<{ date?: string; slot?: string }>();

  if (!trip || days.length === 0) {
    return (
      <Screen>
        <Eyebrow>Looks</Eyebrow>
        <Title>Dress every day of a trip</Title>
        <Hand size={28}>one card a day, morning to night</Hand>
        <Body style={{ color: c.muted }}>
          Add a trip first. Its days, weather and plans are what the looks are built around.
        </Body>
        <Button label="New trip" onPress={() => router.push("/new-trip")} style={{ marginTop: 12 }} />
      </Screen>
    );
  }
  // A new trip, or a day asked for from another screen, starts the planner afresh.
  return (
    <Planner
      key={`${trip.source.importedAt}:${params.date ?? ""}:${params.slot ?? ""}`}
      days={days}
      stops={stops}
      stopOf={stopOf}
      asked={params.date}
      askedSlot={params.slot === "evening" ? "evening" : "day"}
    />
  );
}

function Planner({
  days,
  stops,
  stopOf,
  asked,
  askedSlot,
}: {
  days: TripDay[];
  stops: Stop[];
  stopOf: (date: string) => Stop | undefined;
  asked: string | undefined;
  askedSlot: LookSlot;
}) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const width = useAppWidth() - 48;
  const bar = useBarHeight();
  const t = useTrip();
  const season = useSeason();

  const [at, setAt] = useState(() => {
    const find = (date: string | undefined) => days.findIndex((d) => d.date === date);
    const today = find(asked) >= 0 ? find(asked) : find(todayIso());
    if (today >= 0) return today;
    return Math.max(
      0,
      days.findIndex((d) => !isDressed(t.looks[d.date])),
    );
  });
  const [slot, setSlot] = useState<LookSlot>(askedSlot);
  const [asking, setAsking] = useState(false);
  const [draft, setDraft] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [landed, setLanded] = useState<{ id: string; n: number } | null>(null);
  const [up, setUp] = useState(false);
  const [planFor, setPlanFor] = useState<IsoDate | null>(null);
  const [styling, setStyling] = useState(false);

  const day = days[Math.min(at, days.length - 1)]!;
  const stop = stopOf(day.date)!;
  const tone = TONES[stop.tone];
  const w = t.weather?.byDate[day.date];
  const fmt = (n: number) => temp(n, t.unit);
  const travel = day.items.some((i) => i.kind === "depart" || i.kind === "arrive");
  const own = t.plans[day.date] ?? [];
  const plans = [...(travel ? ["Travel day"] : []), ...own];
  const mine = piecesOf(t.looks[day.date]?.[slot], t.closet);

  // Which pieces were brought for this stop, and which only for another one.
  const placed = t.closet.map((i) => ({ i, at: stopsOfPiece(i, stops, t.looks) }));
  const here = placed.filter((p) => p.at.includes(stop.id)).map((p) => p.i);
  const free = placed.filter((p) => p.at.length === 0).map((p) => p.i);
  const elsewhere = placed.filter((p) => p.at.length > 0 && !p.at.includes(stop.id)).map((p) => p.i);
  const short = here.length > 0 ? here : t.closet;

  const showing = t.closet.length > 0 && (asking || mine.length === 0);
  const ideas = showing
    ? everydayIdeas({
        closet: t.closet,
        slot,
        weather: w,
        plans,
        here: new Set(here.map((i) => i.id)),
        elsewhere: new Set(elsewhere.map((i) => i.id)),
        worn: wornCount(t.looks),
        season: season.notes,
        count: 5,
        fmt,
      })
    : [];
  const idea = ideas.length ? ideas[draft % ideas.length] : undefined;
  const drafting = showing && idea !== undefined;
  const pieces: ClosetItem[] = drafting ? piecesOf(idea.pieces, t.closet) : mine;
  const line = drafting ? null : lookLine(mine, slot, w, plans, fmt);
  const chosen = mine.find((p) => p.id === picked);

  // Everything fits on one screen; shorter phones get tighter rows rather than a scrolling page.
  const room = H - insets.top - insets.bottom;
  const tight = room < 770;
  const tiny = room < 660;
  const top = insets.top + (tight ? 6 : 14);
  const tall = tiny ? 66 : tight ? 72 : 84;
  const head = tiny ? 84 : tight ? 86 : 104;
  const drawerHead = tight ? 40 : 46;
  const closed = drawerHead + (tiny ? 62 : tight ? 78 : 92) + bar + 8;
  const stageH = Math.max(210, Math.min(470, H - top - tall - 8 - head - closed - 24));
  // On the smallest screens the pieces get the room: a caption only when something needs changing.
  const caption = line !== null && (!tiny || line.needs) ? line.text : null;
  const bottom = drafting ? (tight ? 66 : 104) : caption || chosen ? 44 : 14;
  const { scale } = boardIn(width, stageH, bottom);

  const turn = () => {
    setAsking(false);
    setDraft(0);
    setPicked(null);
    setLanded(null);
  };
  const go = (i: number) => {
    if (i < 0 || i >= days.length || i === at) return;
    turn();
    setAt(i);
  };
  const land = (id: string) => {
    setLanded((l) => ({ id, n: (l?.n ?? 0) + 1 }));
    setPicked(null);
    setAsking(false);
  };
  const add = (id: string) => {
    setUp(false);
    t.addToLook(day.date, slot, id);
    land(id);
  };
  const takeOut = (id: string) => {
    setPicked(null);
    t.removeFromLook(day.date, slot, id);
  };
  const keep = () => {
    if (!idea) return;
    t.setLook(day.date, slot, idea.pieces);
    turn();
  };

  const pill = (label: string, onPress: () => void) => (
    <PressScale
      accessibilityRole="button"
      onPress={onPress}
      style={{
        height: 44,
        paddingHorizontal: 16,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: tone.ink,
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: tone.ink }}>{label}</Text>
    </PressScale>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.paper, paddingTop: top, overflow: "hidden" }}>
      <DayPills
        days={days}
        stopOf={stopOf}
        looks={t.looks}
        weather={t.weather?.byDate ?? {}}
        selected={at}
        tall={tall}
        onPick={go}
      />

      <View
        style={{
          height: head,
          marginHorizontal: 24,
          paddingTop: 4,
          flexDirection: "row",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Eyebrow numberOfLines={1} style={{ fontSize: 11, lineHeight: 14, flexShrink: 0 }}>
            {stop.title} · {shortDate(day.date)}
          </Eyebrow>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${weekdayOf(day.date)} ${shortDate(day.date)}`}
            onPress={() => router.push({ pathname: "/day/[date]", params: { date: day.date } })}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: Fonts.title,
                fontSize: tiny ? 32 : tight ? 36 : 44,
                lineHeight: tiny ? 36 : tight ? 42 : 50,
                color: c.ink,
              }}
            >
              {weekdayOf(day.date)}
            </Text>
            <Icon name="chevronRight" color={c.muted} size={16} strokeWidth={1.8} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Plans: ${dayPhrase(day, own)}. Change`}
            onPress={() => setPlanFor(day.date)}
            hitSlop={8}
            style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" }}
          >
            <Hand size={24} numberOfLines={1} style={{ flexShrink: 1 }}>
              {dayPhrase(day, own)}
            </Hand>
            <Icon name="pencil" color={c.muted} size={14} strokeWidth={1.8} />
          </Pressable>
        </View>
        {w && (
          <View style={{ alignItems: "flex-end", paddingTop: 14 }}>
            <Text style={{ fontFamily: Fonts.title, fontSize: 32, lineHeight: 36, color: c.ink }}>
              {fmt(w.hi)}
            </Text>
            <Text style={{ fontFamily: Fonts.body, fontSize: 13, lineHeight: 18, color: c.muted }}>
              {fmt(w.lo)} after dark
            </Text>
            {w.source === "typical" && (
              <Text style={{ fontFamily: Fonts.body, fontSize: 12, lineHeight: 16, color: c.faint }}>
                usually
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={{ marginHorizontal: 24, marginTop: 8 }}>
        <Stage
          id={`${lookKey(day.date, slot)}:${drafting ? draft : "own"}`}
          tone={stop.tone}
          width={width}
          height={stageH}
          bottom={bottom}
          pieces={pieces}
          spots={t.spots[lookKey(day.date, slot)] ?? {}}
          draft={drafting}
          picked={picked}
          landed={landed}
          onPick={(id) => (drafting ? id && keep() : setPicked(id))}
          onPlace={(id, spot, rest) => {
            t.placeInLook(day.date, slot, id, spot, rest);
            land(id);
          }}
          onTakeOut={takeOut}
          onSwipe={(dir) => (drafting ? setDraft(draft + 1) : go(at + dir))}
        >
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: 10,
              right: 10,
              top: 10,
              flexDirection: "row",
              justifyContent: "space-between",
              zIndex: 3,
            }}
          >
            <Segmented<LookSlot>
              value={slot}
              onChange={(v) => {
                turn();
                setSlot(v);
              }}
              ink={tone.ink}
              ground={tone.ground}
              options={LOOK_SLOTS.map((s) => ({ value: s, label: s === "day" ? "Day" : "Evening" }))}
            />
            {t.closet.length > 0 &&
              (drafting
                ? mine.length > 0
                  ? pill("Keep mine", turn)
                  : pill("Stylist", () => setStyling(true))
                : pill("Ideas", () => {
                    setPicked(null);
                    setDraft(0);
                    setAsking(true);
                  }))}
          </View>

          {pieces.length === 0 && (
            <View
              pointerEvents="none"
              style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}
            >
              <Hand size={26} style={{ color: tone.ink, textAlign: "center", paddingHorizontal: 30 }}>
                {t.closet.length ? "drag something up" : "your looks go here"}
              </Hand>
            </View>
          )}

          {!drafting && !chosen && caption && (
            <Text
              pointerEvents="none"
              accessibilityLiveRegion="polite"
              numberOfLines={2}
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                bottom: 12,
                fontFamily: Fonts.body,
                fontSize: 14,
                lineHeight: 18,
                textAlign: "center",
                color: tone.ink,
                zIndex: 2,
              }}
            >
              {caption}
            </Text>
          )}
          {!drafting && chosen && (
            <View
              style={{
                position: "absolute",
                left: 10,
                right: 10,
                bottom: 8,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                zIndex: 3,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${chosen.name}`}
                onPress={() => router.push({ pathname: "/piece/[id]", params: { id: chosen.id } })}
                style={{ flex: 1, minHeight: 44, justifyContent: "center", paddingLeft: 6 }}
              >
                <Text numberOfLines={1} style={{ fontFamily: Fonts.medium, fontSize: 15, color: tone.ink }}>
                  {chosen.name}
                </Text>
              </Pressable>
              <StageButton label="Take it out" onPress={() => takeOut(chosen.id)} tone={tone} filled />
            </View>
          )}
          {drafting && (
            <View
              style={{ position: "absolute", left: 10, right: 10, bottom: 10, gap: 8, zIndex: 3 }}
              pointerEvents="box-none"
            >
              {!tight && (
                <Hand size={23} numberOfLines={1} style={{ textAlign: "center", color: tone.ink }}>
                  {idea.why}
                </Hand>
              )}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <StageButton label="Keep it" onPress={keep} tone={tone} filled wide />
                {ideas.length > 1 && (
                  <StageButton label="Another" onPress={() => setDraft(draft + 1)} tone={tone} wide />
                )}
              </View>
            </View>
          )}
        </Stage>
      </View>

      <Drawer
        title={here.length > 0 ? `Packed for ${stop.title}` : "Your closet"}
        short={short}
        all={[...here, ...free, ...elsewhere]}
        used={new Set(mine.map((p) => p.id))}
        up={up}
        onUp={setUp}
        closed={closed}
        open={Math.min(540, H - top - tall - 20)}
        head={drawerHead}
        bar={bar}
        scale={scale}
        among={mine.length + 1}
        onAdd={add}
      />

      <PlanSheet date={planFor} onClose={() => setPlanFor(null)} />
      <StylistSheet visible={styling} days={days} onClose={() => setStyling(false)} />
    </View>
  );
}

/** How many looks each piece is already in. */
function wornCount(looks: ReturnType<typeof useTrip>["looks"]): Record<string, number> {
  const n: Record<string, number> = {};
  for (const look of Object.values(looks))
    for (const s of LOOK_SLOTS) for (const id of look[s] ?? []) n[id] = (n[id] ?? 0) + 1;
  return n;
}

function StageButton({
  label,
  onPress,
  tone,
  filled,
  wide,
}: {
  label: string;
  onPress: () => void;
  tone: { ground: string; ink: string };
  filled?: boolean;
  wide?: boolean;
}) {
  return (
    <PressScale
      accessibilityRole="button"
      onPress={onPress}
      to={0.96}
      style={{
        flex: wide ? 1 : undefined,
        height: 46,
        paddingHorizontal: 18,
        borderRadius: 23,
        borderWidth: 1,
        borderColor: tone.ink,
        backgroundColor: filled ? tone.ink : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: Fonts.medium, fontSize: 15, color: filled ? tone.ground : tone.ink }}>
        {label}
      </Text>
    </PressScale>
  );
}
