import React, { useMemo } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Navigation, Phone, Radio, SlidersHorizontal, Terminal, Wrench } from "lucide-react-native";
import {
  EmptyState,
  ScreenShell,
  SectionHeader,
  SettingsShortcutCard,
  StatusBadge,
  useTheme,
} from "../../design-system";
import {
  getIntentCapabilityMatrix,
  launchDiagnosticCode,
  launchRadioInfoStatus,
  launchSettingsShortcut,
} from "../../../modules/network-intent";

const DIAGNOSTIC_DIAL_CODES: { code: string; title: string; scope: string; note: string }[] = [
  { code: "*#06#", title: "IMEI / MEID / Serial", scope: "Standard", note: "Supported on almost all Android phones." },
  {
    code: "*#*#4636#*#*",
    title: "Testing / Radio info",
    scope: "AOSP",
    note: "Phone info, usage stats, and Wi-Fi info (blocked on some OEMs).",
  },
  {
    code: "*#*#426#*#*",
    title: "FCM diagnostics",
    scope: "Google",
    note: "Firebase Cloud Messaging connection & event log.",
  },
  {
    code: "*#*#225#*#*",
    title: "Calendar storage info",
    scope: "AOSP",
    note: "Shows calendar sync accounts and event counts.",
  },
  {
    code: "*#0*#",
    title: "Hardware test menu",
    scope: "Samsung",
    note: "Display, touch, sensors, and speaker checks on Samsung devices.",
  },
  {
    code: "*#*#6484#*#*",
    title: "CIT hardware test",
    scope: "Xiaomi",
    note: "Factory sensor and radio diagnostics on Xiaomi/Redmi/POCO.",
  },
  {
    code: "*#*#3646633#*#*",
    title: "EngineerMode",
    scope: "MediaTek",
    note: "Modem/RF band diagnostics on select MediaTek builds.",
  },
  {
    code: "*#*#2846579#*#*",
    title: "ProjectMenu",
    scope: "Huawei",
    note: "Background settings and network info on Huawei/Honor.",
  },
];

export default function ToolsScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const matrix = useMemo(() => getIntentCapabilityMatrix(), []);

  const handleOpenDialCode = (code: string) => {
    const status = launchDiagnosticCode(code);
    if (status === "opened") return;
    if (status === "dialer_fallback") {
      Alert.alert(
        "Dialer opened",
        `Direct launch was blocked or unavailable on this OEM, so ${code} was prefilled in the Phone app.`
      );
      return;
    }
    Alert.alert("Unavailable", `Could not launch or prefill ${code} on this device.`);
  };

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

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Diagnostic dial codes" meta="Dialer prefill only · OEM-dependent" />
        <View
          style={{
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            borderRadius: radius.card,
            overflow: "hidden",
          }}
        >
          {DIAGNOSTIC_DIAL_CODES.map((entry, idx) => (
            <TouchableOpacity
              key={entry.code}
              onPress={() => handleOpenDialCode(entry.code)}
              accessibilityRole="button"
              accessibilityLabel={`Prefill ${entry.title} code ${entry.code}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
                minHeight: layout.touchTargetMin + 8,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm + 2,
                borderBottomWidth: idx < DIAGNOSTIC_DIAL_CODES.length - 1 ? 1 : 0,
                borderBottomColor: colors.borderHairline,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flexWrap: "wrap" }}>
                  <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <StatusBadge label={entry.scope} tone="neutral" />
                </View>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={2}>
                  {entry.note}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
                <Text style={[type("captionMono"), { color: colors.accentPrimary }]}>{entry.code}</Text>
                <Phone size={icon.inline - 2} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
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
