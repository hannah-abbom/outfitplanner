import {
  arrangeLook,
  BOARD,
  boxFor,
  keepOnBoard,
  leanOf,
  type ClosetItem,
  type Spot,
  type StopTone,
} from "@trip/core";
import { useEffect, useRef, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector, type PanGestureActiveEvent } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";

import { DropZone, Liftable, useDrag } from "@/components/drag";
import { Sticker } from "@/components/piece";
import { Radius, TONES, usePalette } from "@/constants/theme";
import { usePan } from "@/lib/pan";

const TOP = 58;
const SWIPE = 56;

/** How the board of a look fits a card of this size. */
export function boardIn(width: number, height: number, bottom: number) {
  const scale = Math.max(0.3, Math.min(width / BOARD.w, (height - TOP - bottom) / BOARD.h));
  return {
    scale,
    left: (width - BOARD.w * scale) / 2,
    top: TOP + Math.max(0, (height - TOP - bottom - BOARD.h * scale) / 2),
  };
}

/**
 * The look itself: a card in the stop's colours with the pieces laid out on it. Pieces can be moved anywhere, taken
 * out by dragging them off, and picked with a tap; a sideways swipe turns to the next day.
 */
export function Stage({
  id,
  tone,
  width,
  height,
  bottom,
  pieces,
  spots,
  draft,
  picked,
  landed,
  onPick,
  onPlace,
  onTakeOut,
  onSwipe,
  children,
}: {
  /** Changes with the day and the part of the day, so pieces peel on again. */
  id: string;
  tone: StopTone;
  width: number;
  height: number;
  /** Room to leave under the pieces for the caption or the buttons. */
  bottom: number;
  pieces: ClosetItem[];
  spots: Record<string, Spot>;
  /** A suggestion rather than a look: faint, and it can't be moved. */
  draft: boolean;
  picked: string | null;
  landed: { id: string; n: number } | null;
  onPick: (id: string | null) => void;
  /** `rest` is where the other pieces are now, so they stay there. */
  onPlace: (itemId: string, spot: Spot, rest: Record<string, Spot>) => void;
  onTakeOut: (itemId: string) => void;
  onSwipe: (direction: 1 | -1) => void;
  children: ReactNode;
}) {
  const c = usePalette();
  const drag = useDrag();
  const colors = TONES[tone];
  const board = boardIn(width, height, bottom);
  const among = pieces.length;
  const placed = arrangeLook(
    pieces.map((p) => ({ id: p.id, category: p.category, drawn: !p.image })),
    draft ? {} : spots,
  );
  const over = drag.over === "stage";

  const shift = useSharedValue(0);
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.get() }, { rotate: `${shift.get() * 0.02}deg` }],
  }));
  const swipe = usePan("pan-y", {
    activeOffsetX: [-20, 20],
    failOffsetY: [-20, 20],
    onUpdate: (e: PanGestureActiveEvent) => shift.set(e.translationX),
    onDeactivate: (e: PanGestureActiveEvent) => {
      shift.set(withSpring(0, { damping: 16, stiffness: 220, mass: 0.7 }));
      if (Math.abs(e.translationX) >= SWIPE) onSwipe(e.translationX < 0 ? 1 : -1);
    },
    onFinalize: () => shift.set(withSpring(0, { damping: 16, stiffness: 220, mass: 0.7 })),
  });

  const drop = (itemId: string, at: { x: number; y: number }) => {
    const item = pieces.find((p) => p.id === itemId);
    // A piece from the shelf isn't in `pieces` yet; its size follows once it's in.
    const box = item ? boxFor(item.category, !item.image, among) : { w: 110, h: 120 };
    const [x, y] = keepOnBoard((at.x - board.left) / board.scale, (at.y - board.top) / board.scale, box);
    onPlace(
      itemId,
      { x: x / BOARD.w, y: y / BOARD.h, r: spots[itemId]?.r ?? leanOf(itemId) },
      draft ? {} : placed,
    );
  };

  return (
    <View style={{ width, height }}>
      {over && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: Radius.lg + 6,
            borderWidth: 3,
            borderColor: c.ink,
          }}
        />
      )}
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View collapsable={false}>
          <DropZone
            id="stage"
            onDrop={drop}
            accessibilityLabel="The look"
            style={{
              width,
              height,
              borderRadius: Radius.lg,
              backgroundColor: colors.ground,
              overflow: "hidden",
              borderWidth: tone === "paper" ? 1 : 0,
              borderColor: c.edge,
            }}
          >
            <Pressable
              accessibilityElementsHidden
              importantForAccessibility="no"
              tabIndex={-1}
              onPress={() => onPick(null)}
              style={{ position: "absolute", inset: 0 }}
            />
            <Animated.View pointerEvents="box-none" style={[{ position: "absolute", inset: 0 }, slide]}>
              {pieces.map((p, i) => {
                const spot = placed[p.id];
                if (!spot) return null;
                const full = boxFor(p.category, !p.image, among);
                const w = full.w * board.scale;
                const h = full.h * board.scale;
                return (
                  <Peeled
                    key={`${id}:${p.id}`}
                    order={i}
                    landed={landed?.id === p.id ? landed.n : 0}
                    raised={picked === p.id}
                    style={{
                      position: "absolute",
                      left: board.left + spot.x * BOARD.w * board.scale - w / 2,
                      top: board.top + spot.y * BOARD.h * board.scale - h / 2,
                      opacity: drag.holding === p.id ? 0 : draft ? 0.58 : 1,
                      zIndex: picked === p.id ? 2 : 1,
                    }}
                  >
                    <Liftable
                      item={p}
                      scale={board.scale}
                      among={among}
                      center={{ w, h }}
                      disabled={draft}
                      onAway={() => onTakeOut(p.id)}
                      onLift={() => onPick(null)}
                      onPress={() => onPick(picked === p.id ? null : p.id)}
                      accessibilityLabel={draft ? `${p.name}, suggested` : p.name}
                      selected={picked === p.id}
                      style={{ transform: [{ rotate: `${spot.r}deg` }] }}
                    >
                      <Sticker item={p} w={w} h={h} />
                    </Liftable>
                  </Peeled>
                );
              })}
            </Animated.View>
            {children}
          </DropZone>
        </View>
      </GestureDetector>
    </View>
  );
}

/** Pieces peel onto the card one after another; one that was just dropped is pressed down instead. */
function Peeled({
  order,
  landed,
  raised,
  style,
  children,
}: {
  order: number;
  landed: number;
  raised: boolean;
  style: object;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const seen = useRef(false);
  const on = useSharedValue(reduce || landed ? 1 : 0);
  const press = useSharedValue(landed && !reduce ? 1.18 : 1);
  useEffect(() => {
    if (reduce) return;
    if (landed) {
      press.set(1.18);
      press.set(withSpring(1, { damping: 9, stiffness: 260, mass: 0.6 }));
    } else if (!seen.current) {
      on.set(withDelay(order * 45, withSpring(1, { damping: 11, stiffness: 190, mass: 0.7 })));
    }
    seen.current = true;
  }, [landed, order, on, press, reduce]);
  useEffect(() => {
    if (seen.current && !reduce) press.set(withSpring(raised ? 1.07 : 1, { damping: 12, stiffness: 260 }));
  }, [raised, press, reduce]);
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: (0.72 + 0.28 * on.get()) * press.get() }, { rotate: `${(1 - on.get()) * -14}deg` }],
  }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, on.get() * 2) }));
  return (
    <View style={style}>
      <Animated.View style={[anim, fade]}>{children}</Animated.View>
    </View>
  );
}
