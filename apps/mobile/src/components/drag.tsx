import { boxFor, type Box, type ClosetItem } from "@trip/core";
import * as Haptics from "expo-haptics";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform, Pressable, View, type HostInstance, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, type PanGestureActiveEvent } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { SPRING } from "@/components/motion";
import { Sticker } from "@/components/piece";
import { usePalette } from "@/constants/theme";
import { usePan } from "@/lib/pan";

/*
 * Picking a piece up and putting it down (OUT-02). Pieces come off the shelf or off the look itself; a look is a drop
 * zone that hears exactly where the piece was let go. Let go of a worn piece anywhere else and it's taken out; let go
 * of one from the shelf and it goes back where it was. Tapping does the same things without dragging.
 */

export interface Held {
  item: ClosetItem;
  box: Box;
  /** Called when a piece that was being worn is dropped outside every look. */
  onAway?: () => void;
}
type Rect = { x: number; y: number; w: number; h: number };
type Drop = (itemId: string, at: { x: number; y: number }) => void;
type Zone = { view: HostInstance | null; onDrop: Drop; rect: Rect | null };

interface Drag {
  register: (id: string, zone: Zone) => () => void;
  /** `x`, `y` is the finger; `ox`, `oy` is how far the middle of the piece is from it. */
  start: (held: Held, x: number, y: number, ox: number, oy: number) => void;
  move: (x: number, y: number) => void;
  end: (cancelled?: boolean) => void;
  holding: string | null;
  over: string | null;
}

const Ctx = createContext<Drag | null>(null);
const WEB = Platform.OS === "web";
/** Fingers scroll and drag with the same movement; a mouse only drags. */
export const TOUCH = !WEB || (typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches);

/** With a mouse, a drag would otherwise select the text it passes over. */
function selectable(on: boolean) {
  if (WEB && typeof document !== "undefined") document.body.style.userSelect = on ? "" : "none";
}

export function tap() {
  if (!WEB) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function DragProvider({ children }: { children: ReactNode }) {
  const c = usePalette();
  const zones = useRef(new Map<string, Zone>());
  const heldRef = useRef<Held | null>(null);
  const at = useRef({ x: 0, y: 0, ox: 0, oy: 0, x0: 0, y0: 0 });
  const overRef = useRef<string | null>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const [holding, setHolding] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const lean = useSharedValue(0);
  const lift = useSharedValue(1);

  const hit = useCallback((px: number, py: number): string | null => {
    for (const [id, z] of zones.current) {
      const r = z.rect;
      if (r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return id;
    }
    return null;
  }, []);
  const hover = useCallback((id: string | null) => {
    if (overRef.current === id) return;
    overRef.current = id;
    setOver(id);
    if (id) tap();
  }, []);
  const register = useCallback((id: string, zone: Zone) => {
    zones.current.set(id, zone);
    return () => {
      if (zones.current.get(id) === zone) zones.current.delete(id);
    };
  }, []);

  const value = useMemo<Drag>(
    () => ({
      register,
      holding,
      over,
      start: (h, px, py, ox, oy) => {
        // Measure every look now: things may have moved since they were laid out.
        for (const z of zones.current.values()) {
          z.rect = null;
          z.view?.measureInWindow((mx, my, w, hh) => {
            z.rect = { x: mx, y: my, w, h: hh };
          });
        }
        at.current = { x: px, y: py, ox, oy, x0: px + ox, y0: py + oy };
        heldRef.current = h;
        x.set(px + ox);
        y.set(py + oy);
        lean.set(0);
        lift.set(1);
        lift.set(withSpring(1.1, SPRING));
        setHeld(h);
        setHolding(h.item.id);
        selectable(false);
        tap();
      },
      move: (px, py) => {
        const a = at.current;
        // It swings a little with the hand, like something held by one corner.
        lean.set(withTiming(Math.max(-14, Math.min(14, (px - a.x) * 1.6)), { duration: 180 }));
        a.x = px;
        a.y = py;
        x.set(px + a.ox);
        y.set(py + a.oy);
        hover(hit(px + a.ox, py + a.oy) ?? hit(px, py));
      },
      end: (cancelled) => {
        const h = heldRef.current;
        if (!h) return;
        const a = at.current;
        const id = cancelled ? null : (hit(a.x + a.ox, a.y + a.oy) ?? hit(a.x, a.y));
        const zone = id ? zones.current.get(id) : undefined;
        heldRef.current = null;
        hover(null);
        selectable(true);
        const done = () => {
          setHeld(null);
          setHolding(null);
        };
        if (zone?.rect) {
          zone.onDrop(h.item.id, { x: a.x + a.ox - zone.rect.x, y: a.y + a.oy - zone.rect.y });
          done();
        } else if (h.onAway && !cancelled) {
          h.onAway();
          done();
        } else {
          // Back where it came from.
          x.set(withTiming(a.x0, { duration: 220 }));
          y.set(withTiming(a.y0, { duration: 220 }));
          lean.set(withTiming(0, { duration: 220 }));
          lift.set(withTiming(0.9, { duration: 220 }));
          setTimeout(() => !heldRef.current && done(), 230);
        }
      },
    }),
    [register, holding, over, hit, hover, x, y, lean, lift],
  );

  const ghost = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { rotate: `${lean.get()}deg` },
      { scale: lift.get() },
    ],
  }));

  return (
    <Ctx.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {held && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                left: -held.box.w / 2,
                top: -held.box.h / 2,
                filter: `drop-shadow(0px 14px 14px ${c.liftShadow})`,
              },
              ghost,
            ]}
          >
            <Sticker item={held.item} w={held.box.w} h={held.box.h} />
          </Animated.View>
        )}
      </View>
    </Ctx.Provider>
  );
}

export function useDrag(): Drag {
  const d = useContext(Ctx);
  if (!d) throw new Error("useDrag must be used inside DragProvider");
  return d;
}

/**
 * Something you can pick up. `scroll` says which way the list around it scrolls: a finger moving that way scrolls, and
 * moving the other way lifts the piece.
 */
export function Liftable({
  item,
  scale = 1,
  among = 1,
  scroll,
  disabled,
  center,
  onAway,
  onLift,
  onPress,
  accessibilityLabel,
  selected,
  style,
  children,
}: {
  item: ClosetItem;
  /** How big the board is drawn, so the piece is held at the size it'll land at. */
  scale?: number;
  among?: number;
  scroll?: "x" | "y";
  disabled?: boolean;
  /** Hold the piece by the point it was touched at, rather than by its middle. */
  center?: { w: number; h: number };
  onAway?: () => void;
  onLift?: () => void;
  /** Runs on a tap, not at the end of a drag. */
  onPress: () => void;
  accessibilityLabel: string;
  selected?: boolean;
  /** The look of the thing itself. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const drag = useDrag();
  // A mouse drag ends in a click; ignore it so the piece isn't also tapped.
  const dragged = useRef(false);
  const full = boxFor(item.category, !item.image, among);
  const box = { w: full.w * scale, h: full.h * scale };
  const onActivate = (e: PanGestureActiveEvent) => {
    dragged.current = true;
    const ox = center ? center.w / 2 - (e.x - e.translationX) : 0;
    const oy = center ? center.h / 2 - (e.y - e.translationY) : TOUCH ? -box.h * 0.3 : 0;
    drag.start({ item, box, onAway }, e.absoluteX, e.absoluteY, ox, oy);
    onLift?.();
  };
  const onUpdate = (e: PanGestureActiveEvent) => drag.move(e.absoluteX, e.absoluteY);
  const onFinalize = () => {
    if (!dragged.current) return;
    drag.end();
    setTimeout(() => {
      dragged.current = false;
    }, 250);
  };
  const across = TOUCH && scroll === "x";
  const down = TOUCH && scroll === "y";
  const lift: [number, number] = [-8, 8];
  const slack: [number, number] = [-14, 14];
  const touch = scroll === "x" ? "pan-x" : scroll === "y" ? "pan-y" : "none";
  const pan = usePan(touch, {
    enabled: !disabled,
    activeOffsetX: down ? lift : undefined,
    activeOffsetY: across ? lift : undefined,
    failOffsetX: across ? slack : undefined,
    failOffsetY: down ? slack : undefined,
    minDistance: across || down ? undefined : 6,
    onActivate,
    onUpdate,
    onFinalize,
  });
  return (
    <GestureDetector gesture={pan} touchAction={touch}>
      <View collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ selected: !!selected, disabled: !!disabled }}
          onPress={() => {
            if (!dragged.current) onPress();
          }}
          style={style}
        >
          {children}
        </Pressable>
      </View>
    </GestureDetector>
  );
}

/** A look that takes pieces, and hears where each one was let go. */
export function DropZone({
  id,
  onDrop,
  style,
  children,
  accessibilityLabel,
}: {
  id: string;
  onDrop: Drop;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
}) {
  const { register } = useDrag();
  const ref = useRef<HostInstance>(null);
  const zone = useRef<Zone>({ view: null, onDrop, rect: null });
  useEffect(() => {
    zone.current.onDrop = onDrop;
  }, [onDrop]);
  useEffect(() => {
    zone.current.view = ref.current;
    return register(id, zone.current);
  }, [id, register]);
  return (
    <View ref={ref} collapsable={false} accessibilityLabel={accessibilityLabel} style={style}>
      {children}
    </View>
  );
}
