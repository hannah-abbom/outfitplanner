import { router, usePathname, type Href } from "expo-router";
import { TabList, TabSlot, TabTrigger, Tabs } from "expo-router/ui";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/components/icons";
import { PressScale } from "@/components/motion";
import { Fonts, usePalette } from "@/constants/theme";

const TABS: { name: string; href: Href; label: string; icon: IconName }[] = [
  { name: "index", href: "/", label: "Home", icon: "home" },
  { name: "looks", href: "/looks", label: "Looks", icon: "looks" },
  { name: "closet", href: "/closet", label: "Closet", icon: "wardrobe" },
  { name: "trip", href: "/trip", label: "Trip", icon: "arch" },
];

/**
 * Home · Looks · Closet · Trip, floating over the page, with the plus on its own beside them. Looks sits next to Home
 * because planning what to wear is the point of the app.
 */
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <Bar />
      {/* The router reads the tabs from here; the bar above is what people see. */}
      <TabList style={{ display: "none" }}>
        {TABS.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href} />
        ))}
      </TabList>
    </Tabs>
  );
}

function Bar() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const float = { boxShadow: `0px 6px 18px ${c.floatShadow}` } as const;
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Math.max(insets.bottom, 20),
        flexDirection: "row",
        gap: 10,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={[
          {
            flex: 1,
            height: 64,
            borderRadius: 32,
            flexDirection: "row",
            paddingHorizontal: 8,
            backgroundColor: path === "/looks" ? c.paper : c.surface,
            borderWidth: 1,
            borderColor: c.edge,
          },
          float,
        ]}
      >
        {TABS.map((t) => {
          const on = path === t.href;
          return (
            // The tab navigates itself and isn't a link: a page embedded in another (like an artifact) can have its
            // link clicks intercepted.
            <PressScale
              key={t.name}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              onPress={() => router.navigate(t.href)}
              to={0.9}
              style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 3 }}
            >
              <Icon name={t.icon} color={on ? c.ink : c.muted} size={22} strokeWidth={on ? 2.2 : 1.6} />
              <Text
                style={{
                  fontFamily: on ? Fonts.capsStrong : Fonts.caps,
                  fontSize: 11,
                  letterSpacing: 1,
                  color: on ? c.ink : c.muted,
                }}
              >
                {t.label}
              </Text>
            </PressScale>
          );
        })}
      </View>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Add clothes or a trip"
        onPress={() => router.push("/add")}
        to={0.9}
        style={[
          {
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: c.button,
            alignItems: "center",
            justifyContent: "center",
          },
          float,
        ]}
      >
        <Icon name="plus" color={c.onButton} size={24} strokeWidth={2} />
      </PressScale>
    </View>
  );
}
