import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { DragProvider } from "@/components/drag";
import { MAX_WIDTH, usePalette } from "@/constants/theme";
import { useWeatherSync } from "@/lib/weather";
import { TripProvider, useStore } from "@/state/trip-store";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigator() {
  const c = usePalette();
  const { ready } = useStore();
  // Independent open-licensed faces, shipped with the app; their licences are in assets/fonts.
  const [fontsLoaded, fontError] = useFonts({
    Basteleur: require("../../assets/fonts/Basteleur-Moonlight.otf"),
    Interlope: require("../../assets/fonts/Interlope-Regular.otf"),
    LinealLight: require("../../assets/fonts/Lineal-Light.otf"),
    Lineal: require("../../assets/fonts/Lineal-Regular.otf"),
    ApfelGrotezk: require("../../assets/fonts/ApfelGrotezk-Regular.otf"),
    ApfelGrotezkMedium: require("../../assets/fonts/ApfelGrotezk-Medium.otf"),
    LeMurmure: require("../../assets/fonts/LeMurmure-Regular.otf"),
  });
  const loaded = ready && (fontsLoaded || fontError !== null);
  useWeatherSync();

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  return (
    <View style={{ flex: 1, width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add" options={{ presentation: "modal" }} />
        <Stack.Screen name="photos" options={{ presentation: "modal" }} />
        <Stack.Screen name="new-trip" options={{ presentation: "modal" }} />
        <Stack.Screen name="trip-settings" options={{ presentation: "modal" }} />
        <Stack.Screen name="piece/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="season" options={{ presentation: "modal" }} />
        <Stack.Screen name="suitcase" />
        <Stack.Screen name="day/[date]" />
        <Stack.Screen name="flight/[id]" />
        <Stack.Screen name="stay/[id]" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const c = usePalette();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.paper }}>
      <TripProvider>
        <DragProvider>
          <StatusBar style="dark" />
          <Navigator />
        </DragProvider>
      </TripProvider>
    </GestureHandlerRootView>
  );
}
