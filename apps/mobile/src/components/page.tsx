import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Close } from "@/components/close";
import { Hand, Title } from "@/components/ui";
import { Space, usePalette } from "@/constants/theme";

/** A page that opens over the app, with its title, a way out, and an optional button that stays at the bottom. */
export function Page({
  title,
  aside,
  children,
  footer,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.paper }}
    >
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: Space.xl,
          paddingTop: Space.xl + (Platform.OS === "ios" ? 0 : insets.top),
          paddingBottom: footer ? Space.xl : insets.bottom + 40,
          gap: Space.md,
        }}
      >
        <View
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Title>{title}</Title>
            {aside && <Hand size={26}>{aside}</Hand>}
          </View>
          <Close />
        </View>
        {children}
      </ScrollView>
      {footer && (
        <View
          style={{
            paddingHorizontal: Space.xl,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: c.paper,
          }}
        >
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
