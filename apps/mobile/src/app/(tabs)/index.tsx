import {
  aheadLine,
  boxFor,
  capital,
  daysBetween,
  daysUntil,
  handful,
  headline,
  inWords,
  leanOf,
  listWords,
  lookLine,
  nextUp,
  packingList,
  piecesOf,
  stopsOfPiece,
  stopWeather,
  tripCountries,
  weatherLabel,
  whatsLeft,
  type ClosetItem,
  type IsoDate,
  type LeftItem,
  type Stop,
} from "@trip/core";
import { router, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Tick } from "@/components/check";
import { Icon } from "@/components/icons";
import { StopLabel } from "@/components/label";
import { PressScale } from "@/components/motion";
import { PieceThumb, Sticker } from "@/components/piece";
import { Remember } from "@/components/remember";
import { DayStrip, Grain, skyNow, sunAt } from "@/components/sky";
import { TripLabels } from "@/components/trip-labels";
import {
  Body,
  Button,
  Eyebrow,
  Hand,
  Muted,
  ProgressLine,
  Screen,
  SectionHeader,
  Serif,
  Title,
} from "@/components/ui";
import { Wash } from "@/components/wash";
import { Fonts, Radius, SKIES, TONES, useAppWidth, usePalette } from "@/constants/theme";
import { clock, dayLabel, longDay, rangeLabel, shortDate, todayIso, weekdayOf } from "@/lib/format";
import { sampleTrip } from "@/lib/import";
import { tripNow, useTick } from "@/lib/now";
import { sampleCloset } from "@/lib/sample";
import { useSeason } from "@/lib/season";
import { useStops } from "@/lib/stops";
import { temp } from "@/lib/weather";
import { useStore, type TripState } from "@/state/trip-store";

const LEFT_SHOWN = 5;

/** Home follows the trip: the countdown before it, the day itself during it, and where to next after it. */
export default function HomeScreen() {
  const { trips, active } = useStore();
  const today = todayIso();
  const ahead = trips
    .filter((t) => t.trip.end >= today)
    .sort((a, b) => a.trip.start.localeCompare(b.trip.start));
  const t = ahead.find((x) => x.id === active?.id) ?? ahead[0];
  if (!t) return <Between />;
  return t.trip.start <= today ? <During t={t} /> : <Before t={t} today={today} />;
}

/** Opens a screen on the trip it's about, which may not be the one that's open. */
function useOpen() {
  const { setActive } = useStore();
  return (t: TripState, href: Href) => {
    setActive(t.id);
    router.push(href);
  };
}

function Section({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHeader
        title={title}
        {...(action && onAction ? { action, onAction } : {})}
        style={{ marginTop: 0 }}
      />
      {children}
    </View>
  );
}

/** Your initial, in a circle: who's traveling, units, and the trip's name. */
function Me({ ink, t }: { ink: string; t?: TripState | undefined }) {
  const open = useOpen();
  const name = t?.trip.travelers[0]?.name.trim();
  if (!t) return null;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel="Travelers and settings"
      hitSlop={6}
      onPress={() => open(t, "/trip-settings")}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: ink,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {name ? (
        <Text style={{ fontFamily: Fonts.title, fontSize: 16, color: ink }}>{name.charAt(0)}</Text>
      ) : (
        <Icon name="pencil" color={ink} size={16} strokeWidth={1.8} />
      )}
    </PressScale>
  );
}

function Top({ t }: { t?: TripState | undefined }) {
  const c = usePalette();
  return (
    <View
      style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 36 }}
    >
      <Eyebrow>{longDay(todayIso())}</Eyebrow>
      <Me ink={c.ink} t={t} />
    </View>
  );
}

function Before({ t, today }: { t: TripState; today: IsoDate }) {
  const c = usePalette();
  const open = useOpen();
  const { unit } = useStore();
  const { days, stops } = useStops(t);
  const until = daysUntil(t.trip, today);
  const next = nextUp(days, stops, t.trip.start);
  const first = stops.find((s) => s.kind === "place");
  const w = stopWeather(first, t.weather?.byDate ?? {});
  return (
    <Screen gap={28}>
      <Top t={t} />
      <View style={{ gap: 6 }}>
        <Title style={{ fontSize: 54, lineHeight: 56 }}>
          {until === 1 ? "Tomorrow" : `${capital(inWords(until))} days\nto go`}
        </Title>
        <Hand size={30}>until {first?.country ?? first?.title ?? t.trip.name}</Hand>
      </View>

      {next && (
        <NextCard
          stop={next.stop}
          caps={`Next up · ${until < 7 ? weekdayOf(next.date) : shortDate(next.date)}`}
          title={next.title}
          detail={next.detail}
          onPress={() =>
            open(
              t,
              next.flightId
                ? { pathname: "/flight/[id]", params: { id: next.flightId } }
                : { pathname: "/day/[date]", params: { date: next.date } },
            )
          }
        />
      )}
      <Case t={t} />
      <Left t={t} today={today} />
      <Trips />
      {first && w && (
        <View
          style={{
            flexDirection: "row",
            gap: 14,
            alignItems: "center",
            padding: 16,
            borderRadius: Radius.md,
            backgroundColor: c.accentSoft,
          }}
        >
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent }} />
          <Body style={{ flex: 1, fontSize: 15, lineHeight: 22 }}>
            First stop, {first.title}: <Text style={{ fontFamily: Fonts.medium }}>{temp(w.lo, unit)}</Text> to{" "}
            <Text style={{ fontFamily: Fonts.medium }}>{temp(w.hi, unit)}</Text>
            {w.wet ? ", with some rain about." : " and dry."}
          </Body>
        </View>
      )}
    </Screen>
  );
}

function NextCard({
  stop,
  caps,
  title,
  detail,
  onPress,
}: {
  stop: Stop | undefined;
  caps: string;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const c = usePalette();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${caps}: ${title}. ${detail}`}
      onPress={onPress}
      to={0.98}
      style={{
        flexDirection: "row",
        gap: 16,
        alignItems: "center",
        padding: 16,
        borderRadius: Radius.md,
        backgroundColor: c.surface,
      }}
    >
      {stop && <StopLabel stop={stop} size="xs" />}
      <View style={{ flex: 1, gap: 4 }}>
        <Eyebrow style={{ fontSize: 11 }}>{caps}</Eyebrow>
        <Serif size={24}>{title}</Serif>
        <Muted style={{ fontSize: 15, lineHeight: 21 }}>{detail}</Muted>
      </View>
    </PressScale>
  );
}

/** The suitcase at a glance: how much is in it, and what isn't. */
function Case({ t }: { t: TripState }) {
  const c = usePalette();
  const open = useOpen();
  const { closet } = useStore();
  const { stops } = useStops(t);
  const lines = packingList(closet, stops, t.looks, t.packed);
  const packed = lines.filter((l) => l.packed).length;
  const toBuy = lines.filter((l) => l.item.status === "to-get" && !l.packed).length;
  const toPack = lines.length - packed - toBuy;
  const extra = lines.filter((l) => l.stops.length === 0).length;
  const chip = (text: string, filled = false) => (
    <View
      style={{
        borderRadius: Radius.pill,
        paddingHorizontal: 13,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: c.muted,
        backgroundColor: filled ? c.muted : "transparent",
      }}
    >
      <Eyebrow style={{ letterSpacing: 2, lineHeight: 14, color: filled ? c.paper : c.muted }}>
        {text}
      </Eyebrow>
    </View>
  );
  return (
    <Section title="The suitcase" action="Open" onAction={() => open(t, "/suitcase")}>
      {lines.length === 0 ? (
        <>
          <Muted style={{ fontSize: 16, lineHeight: 22 }}>
            Dress a day and its pieces land in here, ready to tick off.
          </Muted>
          <Button label="Plan the first look" onPress={() => open(t, "/looks")} />
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${packed} of ${lines.length} pieces packed. Open the suitcase`}
          onPress={() => open(t, "/suitcase")}
          style={{ gap: 12 }}
        >
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
            <Text style={{ fontFamily: Fonts.title, fontSize: 40, lineHeight: 44, color: c.ink }}>
              {packed}
            </Text>
            <Muted style={{ fontSize: 16 }}>
              of {lines.length} piece{lines.length === 1 ? "" : "s"} packed
            </Muted>
          </View>
          <ProgressLine value={packed / lines.length} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {toPack > 0 && chip(`${toPack} to pack`, true)}
            {toBuy > 0 && chip(`${toBuy} to buy`)}
            {extra > 0 && chip(`${extra} extra`)}
          </View>
        </Pressable>
      )}
    </Section>
  );
}

/** Everything still to sort out. What can be ticked here is ticked here; the rest opens where it's done. */
function Left({ t, today }: { t: TripState; today: IsoDate }) {
  const c = usePalette();
  const open = useOpen();
  const { closet, savePiece, updateTrip } = useStore();
  const { stops } = useStops(t);
  const [all, setAll] = useState(false);
  const left = whatsLeft({ trip: t.trip, done: t.done, looks: t.looks, titles: t.titles }, closet, today);
  const rows = left.flatMap((item) => leftRows(item));
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, LEFT_SHOWN);

  /** "To buy, for Cape Town". */
  const forWhere = (i: ClosetItem) => {
    const ids = stopsOfPiece(i, stops, t.looks);
    const names = stops.filter((s) => ids.includes(s.id)).map((s) => s.title);
    return names.length ? `To buy, for ${listWords(names)}` : "To buy";
  };

  function leftRows(item: LeftItem): { key: string; node: (last: boolean) => ReactNode }[] {
    if (item.kind === "task") {
      const key = item.id.slice("task:".length);
      const when =
        item.dueFrom && item.dueBy
          ? `Between ${shortDate(item.dueFrom)} and ${shortDate(item.dueBy)}`
          : item.dueBy
            ? `By ${dayLabel(item.dueBy)}`
            : "Before you go";
      const tick = () =>
        updateTrip(t.id, (x) => ({
          ...x,
          done: { ...x.done, ...Object.fromEntries(item.travelers.map((who) => [`${who}:${key}`, true])) },
        }));
      return [
        {
          key: item.id,
          node: (last) => (
            <LeftRow
              last={last}
              onTick={tick}
              title={item.title}
              detail={t.trip.travelers.length > 1 ? `${when} · ${item.travelers.join(" and ")}` : when}
              onPress={() => open(t, { pathname: "/trip", params: { view: "ready" } })}
            />
          ),
        },
      ];
    }
    if (item.kind === "buy")
      return item.items.map((i) => ({
        key: `buy:${i.id}`,
        node: (last) => (
          <LeftRow
            last={last}
            onTick={() => savePiece({ ...i, status: "owned" })}
            title={i.name}
            detail={forWhere(i)}
            onPress={() => router.push({ pathname: "/piece/[id]", params: { id: i.id } })}
          />
        ),
      }));
    if (item.kind === "gap") {
      const g = item.gap;
      const no = g.kind === "no-transfer";
      return [
        {
          key: item.id,
          node: (last) => (
            <LeftRow
              last={last}
              title={no ? `No transfer from ${g.airport}` : "No bed booked"}
              detail={no ? `To ${g.stayName}, ${dayLabel(g.date)}` : dayLabel(g.date)}
              onPress={() => open(t, { pathname: "/day/[date]", params: { date: g.date } })}
            />
          ),
        },
      ];
    }
    const [first] = item.days;
    return [
      {
        key: item.id,
        node: (last) => (
          <LeftRow
            last={last}
            title={`${item.days.length} day${item.days.length === 1 ? "" : "s"} without a look`}
            detail={first ? `Start with ${dayLabel(first)}` : ""}
            onPress={() => open(t, { pathname: "/looks", params: { date: first ?? "" } })}
          />
        ),
      },
    ];
  }

  return (
    <View>
      <Eyebrow style={{ color: c.ink, marginBottom: 6 }}>Left to do · {rows.length}</Eyebrow>
      {shown.map((r, i) => (
        <View key={r.key}>{r.node(i === shown.length - 1 && rows.length <= LEFT_SHOWN)}</View>
      ))}
      {rows.length > LEFT_SHOWN && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAll(!all)}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: c.ink }}>
            {all ? "Show fewer" : `Show all ${rows.length}`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function LeftRow({
  title,
  detail,
  last,
  onTick,
  onPress,
}: {
  title: string;
  detail: string;
  last: boolean;
  /** Without one, it's done somewhere else and the row leads there. */
  onTick?: () => void;
  onPress: () => void;
}) {
  const c = usePalette();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 14,
        alignItems: "center",
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.line,
      }}
    >
      {onTick && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: false }}
          accessibilityLabel={`Mark as done: ${title}`}
          hitSlop={9}
          onPress={onTick}
        >
          <Tick on={false} />
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${detail}`}
        onPress={onPress}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14 }}
      >
        <View style={{ flex: 1, gap: 3 }}>
          <Body style={{ lineHeight: 22 }}>{title}</Body>
          <Muted numberOfLines={2} style={{ lineHeight: 20 }}>
            {detail}
          </Muted>
        </View>
        {!onTick && <Icon name="chevronRight" color={c.faint} size={16} strokeWidth={1.8} />}
      </Pressable>
    </View>
  );
}

function During({ t }: { t: TripState }) {
  const c = usePalette();
  const open = useOpen();
  const insets = useSafeAreaInsets();
  const { closet, unit } = useStore();
  const all = useStops(t);
  const { days, stops, stopOf } = all;
  const { date, minutes } = tripNow(all, useTick());
  const i = Math.max(
    0,
    days.findIndex((d) => d.date === date),
  );
  const day = days[i]!;
  const stop = stopOf(day.date);
  const sky = SKIES[skyNow(minutes, sunAt(stop, date))];
  const w = t.weather?.byDate[date];
  const fmt = (n: number) => temp(n, unit);
  const plans = t.plans[date] ?? [];
  const wearing = piecesOf(t.looks[date]?.day, closet);
  const tonight = piecesOf(t.looks[date]?.evening, closet);
  const tomorrow = days[i + 1];
  const next = tomorrow && headline(tomorrow, t.plans[tomorrow.date], stopOf(tomorrow.date));
  const looks = (d: IsoDate, slot?: "evening") =>
    open(t, { pathname: "/looks", params: slot ? { date: d, slot } : { date: d } });

  return (
    <Screen
      gap={28}
      hero={
        <View style={{ minHeight: 280 + insets.top, overflow: "hidden" }}>
          <Wash colors={sky.wash} />
          <Grain />
          <View
            style={{ flex: 1, paddingTop: insets.top + 18, paddingHorizontal: 24, paddingBottom: 26, gap: 6 }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Eyebrow style={{ color: sky.ink, flexShrink: 1 }}>
                {longDay(date)} · {clock(minutes)}
              </Eyebrow>
              <Me ink={sky.ink} t={t} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${stop?.title ?? "Today"}, day ${day.number} of ${days.length}. Open the day`}
              onPress={() => open(t, { pathname: "/day/[date]", params: { date } })}
              style={{ flex: 1, justifyContent: "space-between", gap: 20 }}
            >
              <View style={{ gap: 6, marginTop: 28 }}>
                <Title style={{ fontSize: 60, lineHeight: 62, color: sky.ink }}>
                  {stop?.title ?? "Today"}
                </Title>
                <Hand size={30} style={{ color: sky.ink }}>
                  day {inWords(day.number)} of {inWords(days.length)}
                </Hand>
              </View>
              {w && (
                <Body style={{ color: sky.ink }}>
                  {fmt(w.hi)} high, {fmt(w.lo)} tonight · {weatherLabel(w.code).toLowerCase()}
                  {w.rainChance >= 10 ? `, ${w.rainChance}% rain` : ""}
                </Body>
              )}
            </Pressable>
          </View>
        </View>
      }
    >
      <View style={{ marginTop: -34 }}>
        <DayStrip stop={stop} date={date} now={minutes} />
      </View>

      <Section title="Wearing today" action={wearing.length ? "Change" : "Pick"} onAction={() => looks(date)}>
        <Wearing pieces={wearing} stop={stop} onPress={() => looks(date)} />
        {wearing.length > 0 && (
          <LookAside pieces={wearing} text={lookLine(wearing, "day", w, plans, fmt)?.text} />
        )}
      </Section>

      {(tonight.length > 0 || plans.includes("Dinner out")) && (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`Tonight: ${tonight.map((p) => p.name).join(", ") || "no look yet"}`}
          onPress={() => looks(date, "evening")}
          to={0.98}
          style={{
            flexDirection: "row",
            gap: 16,
            alignItems: "center",
            padding: 16,
            borderRadius: Radius.md,
            backgroundColor: c.accent,
          }}
        >
          {tonight[0] && (
            <View style={{ transform: [{ rotate: `${leanOf(tonight[0].id)}deg` }] }}>
              <Sticker item={tonight[0]} w={62} h={74} />
            </View>
          )}
          <View style={{ flex: 1, gap: 3 }}>
            <Eyebrow style={{ fontSize: 11, color: c.onPlumAccent }}>Tonight</Eyebrow>
            <Serif size={24} style={{ color: c.onPlum }}>
              {plans.includes("Dinner out") ? "Dinner out" : "This evening"}
            </Serif>
            <Text style={{ fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: c.onPlumMuted }}>
              {tonight.map((p) => p.name).join(", ") || "No look for it yet"}
            </Text>
          </View>
        </PressScale>
      )}

      {tomorrow && next && (
        <NextCard
          stop={stopOf(tomorrow.date)}
          caps={next.time ? `Tomorrow · ${next.time}` : "Tomorrow"}
          title={next.title}
          detail={aheadLine(tomorrow, stopOf(tomorrow.date), t.weather?.byDate ?? {}, fmt)}
          onPress={() => open(t, { pathname: "/day/[date]", params: { date: tomorrow.date } })}
        />
      )}

      <Remember t={t} date={date} />

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Eyebrow style={{ color: c.ink, flexShrink: 1 }}>{t.trip.name}</Eyebrow>
          <Muted style={{ fontSize: 13 }}>
            Day {day.number} of {days.length}
          </Muted>
        </View>
        <TripLabels stops={stops} now={date} onPress={(s) => looks(s.start)} />
      </View>
      <Trips except={t.id} />
    </Screen>
  );
}

/** Today's pieces in a row on the stop's colour, each with its name. */
function Wearing({
  pieces,
  stop,
  onPress,
}: {
  pieces: ReturnType<typeof piecesOf>;
  stop: Stop | undefined;
  onPress: () => void;
}) {
  const width = useAppWidth() - 48;
  const tone = TONES[stop?.tone ?? "paper"];
  const shown = pieces.slice(0, 4);
  const each = (width - 24) / Math.max(shown.length, 1);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={pieces.length ? pieces.map((p) => p.name).join(", ") : "Pick today’s look"}
      onPress={onPress}
      to={0.98}
      style={{
        minHeight: 150,
        paddingHorizontal: 12,
        paddingTop: 20,
        paddingBottom: 16,
        borderRadius: Radius.md,
        backgroundColor: tone.ground,
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
    >
      {shown.length === 0 && (
        <Hand size={26} style={{ alignSelf: "center", color: tone.ink }}>
          nothing picked yet
        </Hand>
      )}
      {shown.map((p) => {
        const box = boxFor(p.category, !p.image, 3);
        const k = Math.min((each - 6) / box.w, 124 / box.h);
        return (
          <View key={p.id} style={{ width: each, alignItems: "center", gap: 8 }}>
            <View style={{ transform: [{ rotate: `${leanOf(p.id)}deg` }] }}>
              <Sticker item={p} w={box.w * k} h={box.h * k} />
            </View>
            <Text
              numberOfLines={1}
              style={{ fontFamily: Fonts.body, fontSize: 13, color: tone.ink, paddingHorizontal: 3 }}
            >
              {p.name}
            </Text>
          </View>
        );
      })}
    </PressScale>
  );
}

function LookAside({ pieces, text }: { pieces: ReturnType<typeof piecesOf>; text: string | undefined }) {
  const more = pieces.length - 4;
  if (!text && more <= 0) return null;
  return <Hand size={23}>{[more > 0 && `and ${inWords(more)} more`, text].filter(Boolean).join(". ")}</Hand>;
}

/** Every trip as its row of labels. */
function Trips({ except }: { except?: string }) {
  const { trips } = useStore();
  const today = todayIso();
  const list = trips
    .filter((t) => t.id !== except)
    .sort((a, b) => {
      const past = Number(a.trip.end < today) - Number(b.trip.end < today);
      return past || a.trip.start.localeCompare(b.trip.start);
    });
  return (
    <Section title="Your trips" action="New trip" onAction={() => router.push("/new-trip")}>
      {list.length === 0 && <Muted>Nothing else planned yet.</Muted>}
      {list.map((t) => (
        <TripRow key={t.id} t={t} />
      ))}
    </Section>
  );
}

function TripRow({ t }: { t: TripState }) {
  const open = useOpen();
  const { stops } = useStops(t);
  const where = tripCountries(stops);
  return (
    <View style={{ gap: 12, marginBottom: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${t.trip.name}`}
        onPress={() => open(t, "/trip")}
        style={{ gap: 2 }}
      >
        <Serif size={28}>{t.trip.name}</Serif>
        <Muted>{[rangeLabel(t.trip.start, t.trip.end), where].filter(Boolean).join(" · ")}</Muted>
      </Pressable>
      <TripLabels stops={stops} onPress={(s) => open(t, { pathname: "/looks", params: { date: s.start } })} />
    </View>
  );
}

/** No trip ahead: a place for the next one, and what you already have. */
function Between() {
  const c = usePalette();
  const { trips, closet, addTrip, savePiece } = useStore();
  const season = useSeason();
  const top = season.yours[0];
  const last = [...trips].sort((a, b) => b.trip.end.localeCompare(a.trip.end))[0];
  const home = last ? daysBetween(last.trip.end, todayIso()) : 0;
  return (
    <Screen gap={28}>
      <Top t={last} />
      <View style={{ gap: 6 }}>
        <Title style={{ fontSize: 54, lineHeight: 56 }}>
          {last ? "Where to\nnext?" : "Where to\nfirst?"}
        </Title>
        <Hand size={30}>
          {last ? `home for ${inWords(home)} day${home === 1 ? "" : "s"}` : "then what to wear there"}
        </Hand>
      </View>
      <View style={{ gap: 10 }}>
        <Button label="New trip" onPress={() => router.push("/new-trip")} />
        {!last && (
          <Button
            label="Look around with a sample trip"
            kind="secondary"
            onPress={() => {
              addTrip(sampleTrip());
              if (closet.length === 0) sampleCloset().forEach(savePiece);
            }}
          />
        )}
      </View>

      <Section
        title="Your closet"
        action={closet.length ? "Open" : "Add clothes"}
        onAction={() => router.push(closet.length ? "/closet" : "/add")}
      >
        {closet.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${closet.length} pieces. Open the closet`}
            onPress={() => router.push("/closet")}
            style={{ gap: 12 }}
          >
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
              <Text style={{ fontFamily: Fonts.title, fontSize: 40, lineHeight: 44, color: c.ink }}>
                {closet.length}
              </Text>
              <Muted style={{ fontSize: 16 }}>
                piece{closet.length === 1 ? "" : "s"}, ready for the next one
              </Muted>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {handful(closet, 4).map((p) => (
                <View key={p.id} pointerEvents="none" style={{ flex: 1, alignItems: "center" }}>
                  <PieceThumb item={p} width={78} showToGet={false} />
                </View>
              ))}
            </View>
          </Pressable>
        ) : (
          <Muted style={{ fontSize: 16, lineHeight: 22 }}>
            Photograph what you own. It comes along on every trip.
          </Muted>
        )}
      </Section>

      {top && (
        <Section title="What’s in" action="See all" onAction={() => router.push("/season")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${top.trend.name}. See what’s in this season`}
            onPress={() => router.push("/season")}
            style={{ gap: 12 }}
          >
            <Serif size={28}>{top.trend.name}</Serif>
            <Hand size={24}>
              {`you have ${inWords(top.pieces.length)} piece${top.pieces.length === 1 ? "" : "s"} for it`}
            </Hand>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {handful(
                piecesOf(
                  top.pieces.map((p) => p.id),
                  closet,
                ),
                4,
              ).map((p) => (
                <View key={p.id} pointerEvents="none">
                  <PieceThumb item={p} width={78} />
                </View>
              ))}
            </View>
          </Pressable>
        </Section>
      )}
      {trips.length > 0 && <Trips />}
    </Screen>
  );
}
