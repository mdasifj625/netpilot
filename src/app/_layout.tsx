import "../../global.css";
import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { AppPermissionsProvider } from "../hooks/useAppPermissions";
import "../features/motion/motionTrackerService";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <ErrorBoundary>
        <AppPermissionsProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="tools"
              options={{
                headerShown: true,
                presentation: "modal",
                headerTitle: "Network Tools",
                headerStyle: { backgroundColor: "#0f172a" },
                headerTintColor: "#f8fafc",
                headerTitleStyle: { fontWeight: "bold" },
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                headerShown: true,
                presentation: "modal",
                headerTitle: "Settings",
                headerStyle: { backgroundColor: "#0f172a" },
                headerTintColor: "#f8fafc",
                headerTitleStyle: { fontWeight: "bold" },
              }}
            />
            <Stack.Screen
              name="manual"
              options={{
                headerShown: true,
                presentation: "modal",
                headerTitle: "User Manual",
                headerStyle: { backgroundColor: "#0f172a" },
                headerTintColor: "#f8fafc",
                headerTitleStyle: { fontWeight: "bold" },
              }}
            />
            <Stack.Screen
              name="about"
              options={{
                headerShown: true,
                presentation: "modal",
                headerTitle: "About NetPilot",
                headerStyle: { backgroundColor: "#0f172a" },
                headerTintColor: "#f8fafc",
                headerTitleStyle: { fontWeight: "bold" },
              }}
            />
          </Stack>
        </AppPermissionsProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
