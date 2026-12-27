import { useEffect, type ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";

/*
 * Small motions that make the app feel handled rather than clicked: things sink a little under the finger and
 * spring back. Each one is skipped when the system asks for reduced motion.
 */

export const SPRING = { damping: 15, stiffness: 320, mass: 0.6 } as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; to?: number };

/** A Pressable that sinks under the finger and springs back. */
export function PressScale({ to = 0.95, style, onPressIn, onPressOut, ...props }: Props) {
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(e) => {
        if (!reduce) scale.set(withSpring(to, SPRING));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, SPRING));
        onPressOut?.(e);
      }}
      style={[style, anim]}
    />
  );
}

/**
 * Something that has just arrived: it pops up to size, or rises into place. The piece is there from the first frame
 * and only its size or place moves, so it's never left invisible if the motion is cut short.
 */
export function Arrive({
  by = "pop",
  delay = 0,
  style,
  children,
}: {
  by?: "pop" | "rise";
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) t.set(withDelay(delay, withSpring(1, { damping: 12, stiffness: 210, mass: 0.7 })));
  }, [delay, reduce, t]);
  const anim = useAnimatedStyle(() =>
    by === "pop"
      ? { transform: [{ scale: 0.6 + 0.4 * t.get() }] }
      : { transform: [{ translateY: 18 * (1 - t.get()) }] },
  );
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}
