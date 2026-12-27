import { useEffect, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type StyleProp,
  TextInput,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressScale } from "@/components/motion";
import { Fonts, Radius, Space, usePalette } from "@/constants/theme";

type TextProps = { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };

/** Room above the letters, so the hat on an Î isn't cut off where a name is held to one line. It takes no space. */
const accents = (size: number) => ({
  paddingTop: Math.round(size * 0.2),
  marginTop: -Math.round(size * 0.2),
});

/** A screen title: Basteleur, large. */
export function Title({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      accessibilityRole="header"
      style={[{ fontFamily: Fonts.title, fontSize: 44, lineHeight: 48, color: c.ink }, accents(44), style]}
    >
      {children}
    </Text>
  );
}

/** A name: of a place, a day, a piece. Basteleur when it leads, Apfel medium at reading sizes. */
export function Serif({ children, style, numberOfLines, size = 20 }: TextProps & { size?: number }) {
  const c = usePalette();
  const lead = size >= 20;
  const fontSize = lead ? size : Math.max(15, size - 2);
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: lead ? Fonts.title : Fonts.medium,
          fontSize,
          lineHeight: Math.round(fontSize * (lead ? 1.14 : 1.27)),
          color: c.ink,
        },
        lead && accents(fontSize),
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** A short aside, as if written on the page. */
export function Hand({ children, style, numberOfLines, size = 24 }: TextProps & { size?: number }) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { fontFamily: Fonts.hand, fontSize: size, lineHeight: Math.round(size * 1.18), color: c.ink },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Body({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: Fonts.body, fontSize: 16, lineHeight: 23, color: c.ink }, style]}
    >
      {children}
    </Text>
  );
}

export function Strong({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: Fonts.medium, fontSize: 16, lineHeight: 21, color: c.ink }, style]}
    >
      {children}
    </Text>
  );
}

export function Muted({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: c.muted }, style]}
    >
      {children}
    </Text>
  );
}

export function Mono({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: Fonts.body, fontSize: 13, fontVariant: ["tabular-nums"], color: c.muted }, style]}
    >
      {children}
    </Text>
  );
}

/** Small spaced capitals above a section or a title. */
export function Eyebrow({ children, style, numberOfLines }: TextProps) {
  const c = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: Fonts.caps,
          fontSize: 12,
          lineHeight: 16,
          letterSpacing: 2.5,
          textTransform: "uppercase",
          color: c.muted,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** A section label with an optional action on the right. */
export function SectionHeader({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  return (
    <View
      style={[
        { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: Space.lg },
        style,
      ]}
    >
      <Eyebrow style={{ color: c.ink }}>{title}</Eyebrow>
      {action && onAction && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={12}
          style={{ minHeight: 32, justifyContent: "center" }}
        >
          <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: c.ink }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** A full screen with the safe area, scrolling content and room above the tab bar. */
export function Screen({
  children,
  tabs = true,
  hero,
  gap = Space.md,
}: {
  children: ReactNode;
  tabs?: boolean;
  /** Full-bleed content above the padded column, drawn under the status bar. */
  hero?: ReactNode;
  gap?: number;
}) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.paper }}
      contentContainerStyle={{ paddingBottom: (tabs ? 110 : 40) + Math.max(insets.bottom, 20) }}
      showsVerticalScrollIndicator={false}
    >
      {hero}
      <View
        style={{
          paddingTop: hero ? Space.lg : insets.top + Space.lg,
          paddingHorizontal: Space.xl,
          gap,
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const c = usePalette();
  const base = {
    backgroundColor: c.surface,
    borderRadius: Radius.md,
    padding: Space.lg,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );
}

/** A thin line between things. `strong` draws it a little darker, to open a section. */
export function Rule({ strong, style }: { strong?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = usePalette();
  return <View style={[{ height: 1, backgroundColor: strong ? c.drawn : c.line }, style]} />;
}

/** A row in a list: content with a hairline under it, tappable when it goes somewhere. */
export function Row({
  children,
  onPress,
  last,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const c = usePalette();
  const base: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    paddingVertical: 14,
    minHeight: 52,
    borderBottomWidth: last ? 0 : 1,
    borderBottomColor: c.line,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );
}

export type Tone = "ok" | "todo" | "check" | "soon" | "accent";

/** A status in small capitals. On pink when it needs you. */
export function Tag({ children, tone }: { children: ReactNode; tone: Tone }) {
  const c = usePalette();
  const needs = tone === "todo" || tone === "soon" || tone === "accent";
  return (
    <View
      style={{
        alignSelf: "flex-start",
        borderRadius: Radius.pill,
        paddingHorizontal: needs ? 10 : 0,
        paddingVertical: needs ? 4 : 0,
        backgroundColor: needs ? c.alert : "transparent",
      }}
    >
      <Text
        style={{
          fontFamily: Fonts.caps,
          fontSize: 11,
          lineHeight: 14,
          letterSpacing: 1.6,
          textTransform: "uppercase",
          color: needs ? c.onAlert : tone === "ok" ? c.ink : c.muted,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

/** Something that went wrong or needs a look, on pink. */
export function Notice({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = usePalette();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        { backgroundColor: c.alert, borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 10 },
        style,
      ]}
    >
      <Text style={{ fontFamily: Fonts.body, fontSize: 14, lineHeight: 19, color: c.onAlert }}>
        {children}
      </Text>
    </View>
  );
}

/** A box you type in. */
export function Field({ style, ...props }: TextInputProps) {
  const c = usePalette();
  return (
    <TextInput
      placeholderTextColor={c.faint}
      {...props}
      style={[
        {
          fontFamily: Fonts.body,
          fontSize: 16,
          color: c.ink,
          backgroundColor: c.surface,
          borderRadius: Radius.md,
          paddingHorizontal: 14,
          minHeight: 48,
        },
        style,
      ]}
    />
  );
}

export function Button({
  label,
  onPress,
  kind = "primary",
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "accent";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  const bg = kind === "primary" ? c.button : kind === "accent" ? c.accent : "transparent";
  const fg = kind === "primary" ? c.onButton : kind === "accent" ? c.onAccent : c.ink;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      to={0.97}
      style={[
        {
          minHeight: 54,
          borderRadius: Radius.pill,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: Space.xl,
          backgroundColor: bg,
          borderWidth: kind === "secondary" ? 1 : 0,
          borderColor: c.ink,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: Fonts.medium,
          fontSize: 16,
          color: fg,
        }}
      >
        {label}
      </Text>
    </PressScale>
  );
}

/** Two or three options in one pill, the chosen one filled. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ink,
  ground,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** Colours to use on a coloured card; olive on paper otherwise. */
  ink?: string;
  ground?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  const fg = ink ?? c.muted;
  return (
    <View
      accessibilityRole="tablist"
      style={[
        {
          flexDirection: "row",
          alignSelf: "flex-start",
          padding: 3,
          borderWidth: 1,
          borderColor: fg,
          borderRadius: 22,
        },
        style,
      ]}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={{
              height: 36,
              justifyContent: "center",
              paddingHorizontal: 15,
              borderRadius: 18,
              backgroundColor: on ? fg : "transparent",
            }}
          >
            <Text style={{ fontFamily: Fonts.body, fontSize: 14, color: on ? (ground ?? c.paper) : fg }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A small rounded choice, filled when selected. `mark` sits before the words, like a stop's colours. */
export function Chip({
  label,
  on,
  mark,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  on?: boolean;
  mark?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const c = usePalette();
  const content = (
    <>
      {mark}
      <Text
        style={{
          fontFamily: Fonts.caps,
          fontSize: 12,
          letterSpacing: 1.6,
          textTransform: "uppercase",
          color: on ? c.paper : c.muted,
        }}
      >
        {label}
      </Text>
    </>
  );
  const style: ViewStyle = {
    minHeight: 34,
    paddingHorizontal: 13,
    flexDirection: "row",
    gap: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: c.muted,
    backgroundColor: on ? c.muted : "transparent",
    alignItems: "center",
    justifyContent: "center",
  };
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={6}
      to={0.92}
      style={style}
    >
      {content}
    </PressScale>
  );
}

/** A thin line that fills to show progress, easing to each new value. */
export function ProgressLine({ value }: { value: number }) {
  const c = usePalette();
  const share = useSharedValue(0);
  useEffect(() => {
    share.set(
      withTiming(Math.max(0, Math.min(1, value)), { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
  }, [value, share]);
  const fill = useAnimatedStyle(() => ({ width: `${share.get() * 100}%` }));
  return (
    <View
      style={{ height: 4, borderRadius: 2, backgroundColor: c.line }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: c.accent }, fill]} />
    </View>
  );
}
