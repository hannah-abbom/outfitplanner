import { dontForget, type IsoDate } from "@trip/core";
import { View } from "react-native";

import { CheckRow } from "@/components/check";
import { Body, Eyebrow } from "@/components/ui";
import { usePalette } from "@/constants/theme";
import { useStops } from "@/lib/stops";
import { temp } from "@/lib/weather";
import { useStore, type TripState } from "@/state/trip-store";

/** What not to forget on a day, to tick off (TRP-06). Nothing at all when there's nothing. */
export function Remember({
  t,
  date,
  title = "Don’t forget",
}: {
  t: TripState;
  date: IsoDate;
  title?: string;
}) {
  const c = usePalette();
  const { unit, updateTrip } = useStore();
  const { days, stops } = useStops(t);
  const list = dontForget({
    days,
    stops,
    date,
    plans: t.plans,
    weather: t.weather?.byDate ?? {},
    fmt: (n) => temp(n, unit),
  });
  if (!list.length) return null;
  return (
    <View>
      <Eyebrow style={{ color: c.ink, marginBottom: 4 }}>{title}</Eyebrow>
      {list.map((r, i) => {
        const key = `remember:${date}:${r.id}`;
        return (
          <CheckRow
            key={key}
            on={!!t.done[key]}
            onToggle={() => updateTrip(t.id, (x) => ({ ...x, done: { ...x.done, [key]: !x.done[key] } }))}
            last={i === list.length - 1}
            label={r.text}
          >
            <Body>{r.text}</Body>
          </CheckRow>
        );
      })}
    </View>
  );
}
