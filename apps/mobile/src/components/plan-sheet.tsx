import { PLAN_CHOICES, type IsoDate } from "@trip/core";
import { View } from "react-native";

import { Sheet } from "@/components/sheet";
import { Button, Chip, Eyebrow, Muted, Serif } from "@/components/ui";
import { longDay } from "@/lib/format";
import { useTrip } from "@/state/trip-store";

/** What's happening on a day. Plans shape the ideas, the notes under a look and what not to forget. */
export function PlanSheet({ date, onClose }: { date: IsoDate | null; onClose: () => void }) {
  const t = useTrip();
  const current = date ? (t.plans[date] ?? []) : [];
  return (
    <Sheet visible={date !== null} onClose={onClose}>
      <Eyebrow>{date ? longDay(date) : ""}</Eyebrow>
      <Serif size={30}>What’s the plan?</Serif>
      <Muted>
        Plans shape the ideas: swim for the beach, a layer for dawn drives, something dressy for dinner.
      </Muted>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 6 }}>
        {PLAN_CHOICES.filter((p) => p !== "Travel day").map((p) => (
          <Chip key={p} label={p} on={current.includes(p)} onPress={() => date && t.togglePlan(date, p)} />
        ))}
      </View>
      <Button label="Done" onPress={onClose} />
    </Sheet>
  );
}
