import React, { useMemo } from "react";
import { Alert, View } from "react-native";
import { router } from "expo-router";
import { Navigation, Radio, SlidersHorizontal, Terminal, Wrench } from "lucide-react-native";
import { EmptyState, ScreenShell, SectionHeader, SettingsShortcutCard, useTheme } from "../../design-system";
import {
  getIntentCapabilityMatrix,
  launchRadioInfoStatus,
  launchSettingsShortcut,
} from "../../../modules/network-intent";

export default function ToolsScreen() {
  const { colors, icon, spacing } = useTheme();
  const matrix = useMemo(() => getIntentCapabilityMatrix(), []);

  const handleShortcut = (id: string, fallbackNote: string) => {
    const status = launchSettingsShortcut(id);
    if (status === "opened") return;
    Alert.alert("Shortcut unavailable", fallbackNote);
  };

  const handleBestEffortTestingMenu = () => {
    const status = launchRadioInfoStatus();
    if (status === "opened") return;
    if (status === "dialer_fallback") {
      Alert.alert(
        "Dialer opened",
        "Android resolved the dialer fallback instead of a direct testing activity. Complete *#*#4636#*#* manually if supported by your OEM."
      );
      return;
    }
    Alert.alert(
      "Unavailable",
      "This device does not expose the optional Android testing menu through ordinary app permissions."
    );
  };

  return (
    <ScreenShell>
      <View style={{ gap: spacing.md }}>
        <SectionHeader
          title="Radio & engineering centre"
          meta="Standard Android settings validated via resolveActivity()"
        />

        {matrix.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {matrix.map((item) => (
              <SettingsShortcutCard
                key={item.id}
                title={item.label}
                description={item.fallbackNote}
                statusLabel={item.supported ? "Available" : "Unavailable"}
                statusTone={item.supported ? "success" : "warning"}
                tierLabel={`Tier: ${item.tier === "settings_view" ? "Settings view" : "User modifiable"} · ${item.action}`}
                leadingIcon={
                  <SlidersHorizontal size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
                }
                onPress={() => handleShortcut(item.id, item.fallbackNote)}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            title="Android settings shortcuts unavailable"
            description="The NetPilotNetworkIntent TurboModule only resolves Android System Settings intents on Android devices."
          />
        )}

        <SettingsShortcutCard
          title="Android testing menu (optional best-effort)"
          description="NetPilot cannot force LTE/5G bands or modify protected modem state. This tries standard RadioInfo, then dialer prefill."
          statusLabel="Best effort"
          statusTone="neutral"
          tierLabel="Tier: Privileged / OEM-dependent"
          leadingIcon={<Radio size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={handleBestEffortTestingMenu}
        />
      </View>

      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Utilities" meta="Preserved tools and upcoming Stage 5 suite" />
        <SettingsShortcutCard
          title="GPS Speedometer"
          description="Preserved Run, Cycle, Bike, Car & Train speedometer with HUD mirror and GPX/CSV trip export."
          statusLabel="Available"
          statusTone="success"
          leadingIcon={<Navigation size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/motion")}
        />
        <SettingsShortcutCard
          title="Developer Toolbox (20 tools)"
          description="JSON, Base64, URL, JWT (local decode only), hashes, UUID, regex, IP/CIDR, DNS, HTTP, TLS, WebSocket, QR."
          statusLabel="Stage 5"
          statusTone="neutral"
          leadingIcon={<Wrench size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() =>
            Alert.alert("Scheduled for Stage 5", "All 20 isolated Developer Toolbox utilities arrive in Stage 5.")
          }
        />
        <SettingsShortcutCard
          title="Advanced access & ADB guide"
          description="Privilege boundary table, USB/wireless debugging docs, copyable commands, and validated dumpsys importer."
          statusLabel="Stage 5"
          statusTone="neutral"
          leadingIcon={<Terminal size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() =>
            Alert.alert(
              "Scheduled for Stage 5",
              "NetPilot never executes arbitrary shell commands. The read-only ADB reference and validated importer arrive in Stage 5."
            )
          }
        />
      </View>
    </ScreenShell>
  );
}
