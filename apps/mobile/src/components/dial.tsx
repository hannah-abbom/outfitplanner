import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector, type PanGestureActiveEvent } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { tap } from "@/components/drag";
import { Fonts, usePalette } from "@/constants/theme";
import { usePan } from "@/lib/pan";

/** One notch of the dial, in degrees. */
const NOTCH = 21;
const RIM = 372;
const NAMES = 421;
const TOP = 98;
const SIZE = 48;
/** The chosen name is this big at most, and never wider than this, so its neighbours stay clear of it. */
const CHOSEN = 0.88;
const WIDEST = 186;
const TURN = { damping: 17, stiffness: 190, mass: 0.7 } as const;

/** How far a finger moves to turn one notch. */
const DRAG = 130;
/** A quick flick carries on a little after the finger lifts. */
const flick = (v: number) => (Number.isFinite(v) ? Math.max(-150, Math.min(150, v * 0.1)) : 0);

/** How far a name is from the top of the dial, in notches, going round the short way. */
function away(i: number, turn: number, n: number, loops: boolean): number {
  "worklet";
  if (!loops) return i - turn;
  const d = (((i - turn) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

/**
 * Names on the rim of a big wheel (WRD-09). Turn it sideways and it settles on the nearest one; tapping a name brings
 * it to the top.
 */
export function Dial({
  names,
  value,
  onChange,
  width,
}: {
  names: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  width: number;
}) {
  const c = usePalette();
  const n = names.length;
  const loops = n >= 6;
  const at = Math.max(
    0,
    names.findIndex((x) => x.key === value),
  );
  const turn = useSharedValue(at);
  const from = useSharedValue(0);

  // Follow the choice when it's made elsewhere, by the short way round.
  useEffect(() => {
    const now = turn.get();
    const step = loops ? away(at, now, n, true) : at - now;
    if (Math.abs(step) > 0.01) turn.set(withSpring(now + step, TURN));
  }, [at, n, loops, turn]);

  const settle = (raw: number) => {
    const to = loops ? Math.round(raw) : Math.max(0, Math.min(n - 1, Math.round(raw)));
    turn.set(withSpring(to, TURN));
    const key = names[((to % n) + n) % n]?.key;
    if (key && key !== value) {
      tap();
      onChange(key);
    }
  };
  const pan = usePan("pan-y", {
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: () => from.set(turn.get()),
    onUpdate: (e: PanGestureActiveEvent) => turn.set(from.get() - e.translationX / DRAG),
    onDeactivate: (e: PanGestureActiveEvent) =>
      settle(from.get() - (e.translationX + flick(e.velocityX)) / DRAG),
  });

  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View
        collapsable={false}
        accessibilityRole="tablist"
        accessibilityLabel="Kinds of clothes, on a dial"
        style={{ height: 132, width, overflow: "hidden" }}
      >
        <Svg width={width} height={132} style={{ position: "absolute" }} accessibilityElementsHidden>
          <Circle cx={width / 2} cy={TOP + RIM} r={RIM} fill="none" stroke={c.drawn} strokeWidth={1} />
          <Circle cx={width / 2} cy={TOP} r={5} fill={c.ink} />
        </Svg>
        {names.map((x, i) => (
          <Name
            key={x.key}
            label={x.label}
            i={i}
            n={n}
            loops={loops}
            turn={turn}
            on={x.key === value}
            width={width}
            onPress={() => x.key !== value && onChange(x.key)}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

function Name({
  label,
  i,
  n,
  loops,
  turn,
  on,
  width,
  onPress,
}: {
  label: string;
  i: number;
  n: number;
  loops: boolean;
  turn: SharedValue<number>;
  on: boolean;
  width: number;
  onPress: () => void;
}) {
  const c = usePalette();
  const wide = useSharedValue(label.length * SIZE * 0.6);
  const muted = c.muted;
  const ink = c.ink;
  const place = useAnimatedStyle(() => {
    const d = away(i, turn.get(), n, loops);
    const a = (d * NOTCH * Math.PI) / 180;
    const far = Math.abs(d);
    return {
      opacity: interpolate(far, [0, 1, 1.7, 2.2], [1, 0.85, 0.4, 0], Extrapolation.CLAMP),
      zIndex: far < 0.5 ? 2 : 1,
      transform: [
        { translateX: NAMES * Math.sin(a) },
        { translateY: TOP - 48 + NAMES * (1 - Math.cos(a)) },
        { rotate: `${d * NOTCH}deg` },
        {
          scale: interpolate(
            far,
            [0, 1, 2],
            [Math.min(CHOSEN, WIDEST / wide.get()), 0.52, 0.46],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });
  const text = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(1, Math.abs(away(i, turn.get(), n, loops))), [0, 1], [ink, muted]),
  }));
  const dot = useAnimatedStyle(() => {
    const d = away(i, turn.get(), n, loops);
    const a = (d * NOTCH * Math.PI) / 180;
    return {
      opacity: Math.abs(d) < 0.5 || Math.abs(d) > 2.2 ? 0 : 1,
      transform: [{ translateX: RIM * Math.sin(a) }, { translateY: TOP + RIM * (1 - Math.cos(a)) }],
    };
  });
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: width / 2 - 3,
            top: -3,
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: c.dot,
          },
          dot,
        ]}
      />
      <Animated.View
        pointerEvents="box-none"
        style={[
          { position: "absolute", left: width / 2 - 150, width: 300, top: -30, alignItems: "center" },
          place,
        ]}
      >
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: on }}
          accessibilityLabel={label}
          onPress={onPress}
          style={{ height: 60, justifyContent: "center" }}
        >
          <Animated.Text
            numberOfLines={1}
            onLayout={(e) => wide.set(Math.max(1, e.nativeEvent.layout.width))}
            style={[{ fontFamily: Fonts.title, fontSize: SIZE, lineHeight: 58 }, text]}
          >
            {label}
          </Animated.Text>
        </Pressable>
      </Animated.View>
    </>
  );
}
