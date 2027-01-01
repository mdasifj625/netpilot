import "../../global.css";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
} from "@expo-google-fonts/ibm-plex-sans";
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
} from "@expo-google-fonts/jetbrains-mono";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { AppPermissionsProvider } from "../hooks/useAppPermissions";
import { ThemeProvider, useTheme } from "../design-system";
import { useAppStore } from "../store/useAppStore";
import "../features/motion/motionTrackerService";

function ThemedStack() {
  const { colors, isDark, type } = useTheme();
  const headerOptions = {
    headerShown: true,
    presentation: "modal" as const,
    headerStyle: { backgroundColor: colors.bgSurface },
    headerTintColor: colors.textPrimary,
    headerShadowVisible: false,
    headerTitleStyle: { ...type("sectionTitle"), color: colors.textPrimary },
  };

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgCanvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ ...headerOptions, headerTitle: "Settings" }} />
        <Stack.Screen name="privacy" options={{ ...headerOptions, headerTitle: "Privacy centre" }} />
        <Stack.Screen name="manual" options={{ ...headerOptions, headerTitle: "User manual" }} />
        <Stack.Screen name="about" options={{ ...headerOptions, headerTitle: "About NetPilot" }} />
        <Stack.Screen name="motion" options={{ ...headerOptions, headerTitle: "GPS Speedometer" }} />
        <Stack.Screen name="wifi-panel" options={{ ...headerOptions, headerTitle: "Wi-Fi & LAN" }} />
        <Stack.Screen name="speed-panel" options={{ ...headerOptions, headerTitle: "Speed test" }} />
        <Stack.Screen name="dev-tools" options={{ ...headerOptions, headerTitle: "Developer toolbox" }} />
        <Stack.Screen name="adb-guide" options={{ ...headerOptions, headerTitle: "ADB & access guide" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const themePreference = useAppStore((s) => s.settings.themePreference);
  const [fontsLoaded] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider preference={themePreference} fontsLoaded={fontsLoaded}>
        <ErrorBoundary>
          <AppPermissionsProvider>
            <ThemedStack />
          </AppPermissionsProvider>
        </ErrorBoundary>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
