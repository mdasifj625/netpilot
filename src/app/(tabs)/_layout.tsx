import React from "react";
import { Link, Tabs } from "expo-router";
import { Platform, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Activity, Clock, Cpu, Home, Settings, Wrench } from "lucide-react-native";
import { useTheme } from "../../design-system";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors, icon, layout, type } = useTheme();

  const bottomPad = Platform.OS === "ios" ? Math.max(insets.bottom, 20) : Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: colors.bgCanvas },
        tabBarActiveTintColor: colors.accentPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.bgSurface,
          borderTopWidth: 1,
          borderTopColor: colors.borderHairline,
          paddingTop: 6,
          paddingBottom: bottomPad,
          height: layout.tabBarHeight + bottomPad,
          elevation: 0,
        },
        tabBarLabelStyle: {
          ...type("caption"),
          fontWeight: "500",
          marginTop: 2,
        },
        headerStyle: {
          backgroundColor: colors.bgSurface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          ...type("screenTitle"),
          color: colors.textPrimary,
        },
        headerRight: () => (
          <View style={{ flexDirection: "row", alignItems: "center", marginRight: 8 }}>
            <Link href="/settings" asChild>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Open settings"
                style={{
                  minWidth: layout.touchTargetMin,
                  minHeight: layout.touchTargetMin,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Settings size={icon.nav} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              </TouchableOpacity>
            </Link>
          </View>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "NetPilot",
          tabBarLabel: "Home",
          tabBarIcon: ({ color }) => <Home size={icon.nav} color={color} strokeWidth={icon.strokeWidth} />,
        }}
      />
      <Tabs.Screen
        name="network"
        options={{
          title: "Network",
          tabBarLabel: "Network",
          tabBarIcon: ({ color }) => <Activity size={icon.nav} color={color} strokeWidth={icon.strokeWidth} />,
        }}
      />
      <Tabs.Screen
        name="device"
        options={{
          title: "Device",
          tabBarLabel: "Device",
          tabBarIcon: ({ color }) => <Cpu size={icon.nav} color={color} strokeWidth={icon.strokeWidth} />,
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          title: "Tools",
          tabBarLabel: "Tools",
          tabBarIcon: ({ color }) => <Wrench size={icon.nav} color={color} strokeWidth={icon.strokeWidth} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarLabel: "History",
          tabBarIcon: ({ color }) => <Clock size={icon.nav} color={color} strokeWidth={icon.strokeWidth} />,
        }}
      />
    </Tabs>
  );
}
