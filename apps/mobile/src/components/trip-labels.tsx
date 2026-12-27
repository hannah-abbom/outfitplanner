import type { IsoDate, Stop } from "@trip/core";
import { ScrollView } from "react-native";

import { StopLabel } from "@/components/label";
import { shortDate } from "@/lib/format";

/** A trip as its row of labels. During the trip, today's stop stands taller and the ones behind you fade. */
export function TripLabels({
  stops,
  now,
  onPress,
  inset = 24,
}: {
  stops: Stop[];
  /** Today, when the trip is under way. */
  now?: IsoDate | undefined;
  onPress: (stop: Stop) => void;
  /** The page's side margin, so the row runs to its edges. */
  inset?: number;
}) {
  const at = now ? stops.findIndex((s) => s.start <= now && now <= s.end) : -1;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -inset, flexGrow: 0 }}
      contentContainerStyle={{ gap: 10, paddingHorizontal: inset, paddingVertical: 2, alignItems: "center" }}
      contentOffset={{ x: Math.max(0, (at - 1) * 76), y: 0 }}
    >
      {stops.map((s, i) => {
        const here = i === at;
        return (
          <StopLabel
            key={s.id}
            stop={s}
            size={at < 0 ? "md" : here ? "lg" : "sm"}
            note={at < 0 ? shortDate(s.start) : here ? "Now" : undefined}
            ring={here}
            faded={at >= 0 && i < at}
            onPress={() => onPress(s)}
            accessibilityLabel={`${s.title}, from ${shortDate(s.start)}${here ? ", now" : ""}`}
          />
        );
      })}
    </ScrollView>
  );
}
