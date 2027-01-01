import React, { useMemo, useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Info,
  Navigation,
  Phone,
  Radio,
  SlidersHorizontal,
  Terminal,
  Wrench,
} from "lucide-react-native";
import { EmptyState, ScreenShell, SectionHeader, StatusBadge, useTheme } from "../../design-system";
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

const UTILITIES = [
  {
    title: "GPS Speedometer",
    subtitle: "Run, Cycle, Bike, Car & Train HUD with GPX/CSV export.",
    route: "/motion" as const,
    Icon: Navigation,
  },
  {
    title: "Developer Toolbox",
    subtitle: "20 offline tools: JSON, JWT (local decode), SHA-256, CIDR & more.",
    route: "/dev-tools" as const,
    Icon: Wrench,
  },
  {
    title: "Advanced access & ADB guide",
    subtitle: "Privilege boundaries, read-only commands & dumpsys importer.",
    route: "/adb-guide" as const,
    Icon: Terminal,
  },
];

export default function ToolsScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const matrix = useMemo(() => getIntentCapabilityMatrix(), []);
  const [showShortcutDetails, setShowShortcutDetails] = useState(false);
  const [codesExpanded, setCodesExpanded] = useState(false);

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

  const groupCardStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
    overflow: "hidden" as const,
  };

  return (
    <ScreenShell>
      {/* Compact Utilities group */}
      <View style={{ gap: spacing.xs + 2 }}>
        <SectionHeader title="Utilities" meta="Local offline tools" />
        <View style={groupCardStyle}>
          {UTILITIES.map(({ title, subtitle, route, Icon }, idx) => (
            <TouchableOpacity
              key={route}
              onPress={() => router.push(route)}
              accessibilityRole="button"
              accessibilityLabel={title}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm + 2,
                minHeight: layout.touchTargetMin + 6,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm + 2,
                borderBottomWidth: idx < UTILITIES.length - 1 ? 1 : 0,
                borderBottomColor: colors.borderHairline,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.control,
                  backgroundColor: colors.bgElevated,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={icon.inline} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              </View>
              <ChevronRight size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Grouped Radio & Engineering Settings shortcuts */}
      <View style={{ gap: spacing.xs + 2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <SectionHeader title="Radio & settings" meta="Validated via resolveActivity()" />
          </View>
          {matrix.length > 0 ? (
            <TouchableOpacity
              onPress={() => setShowShortcutDetails((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={showShortcutDetails ? "Hide intent details" : "Show intent details"}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: spacing.sm,
                paddingVertical: 6,
                borderRadius: radius.pill,
                backgroundColor: showShortcutDetails ? colors.bgElevated : colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
              }}
            >
              <Info size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.textSecondary }]}>
                {showShortcutDetails ? "Hide notes" : "Notes"}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={groupCardStyle}>
          {/* Best-effort Testing / Radio info shortcut at top of group */}
          <TouchableOpacity
            onPress={handleBestEffortTestingMenu}
            accessibilityRole="button"
            accessibilityLabel="Android testing menu (optional best-effort)"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm + 2,
              minHeight: layout.touchTargetMin + 4,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm + 2,
              borderBottomWidth: matrix.length > 0 ? 1 : 0,
              borderBottomColor: colors.borderHairline,
            }}
          >
            <Radio size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flexWrap: "wrap" }}>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  Android testing menu
                </Text>
                <StatusBadge label="Best effort" tone="neutral" />
              </View>
              {showShortcutDetails ? (
                <Text style={[type("caption"), { color: colors.textMuted }]}>
                  NetPilot cannot force LTE/5G bands or modify protected modem state. Tries RadioInfo, then dialer
                  prefill (*#*#4636#*#*). Tier: Privileged / OEM-dependent.
                </Text>
              ) : (
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  RadioInfo or *#*#4636#*#* dialer fallback
                </Text>
              )}
            </View>
            <ChevronRight size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          </TouchableOpacity>

          {matrix.length > 0 ? (
            matrix.map((item, idx) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleShortcut(item.id, item.fallbackNote)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm + 2,
                  minHeight: layout.touchTargetMin,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm + 2,
                  borderBottomWidth: idx < matrix.length - 1 ? 1 : 0,
                  borderBottomColor: colors.borderHairline,
                }}
              >
                <SlidersHorizontal size={icon.inline} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 }}>
                    <Text style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </View>
                  {showShortcutDetails ? (
                    <View style={{ gap: 2 }}>
                      <Text style={[type("caption"), { color: colors.textMuted }]}>{item.fallbackNote}</Text>
                      <Text style={[type("captionMono"), { color: colors.textSecondary }]}>
                        {item.tier === "settings_view" ? "Settings view" : "User modifiable"} · {item.action}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <StatusBadge label={item.supported ? "Ready" : "N/A"} tone={item.supported ? "success" : "warning"} />
                <ChevronRight size={icon.inline - 2} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
              </TouchableOpacity>
            ))
          ) : (
            <View style={{ padding: spacing.md }}>
              <EmptyState
                title="Android settings shortcuts unavailable"
                description="NetPilotNetworkIntent only resolves Android System Settings intents on Android devices."
              />
            </View>
          )}
        </View>
      </View>

      {/* Collapsible Diagnostic dial codes */}
      <View style={{ gap: spacing.xs + 2 }}>
        <TouchableOpacity
          onPress={() => setCodesExpanded((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={codesExpanded ? "Collapse diagnostic dial codes" : "Expand diagnostic dial codes"}
          style={{
            ...groupCardStyle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 4,
            minHeight: layout.touchTargetMin,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm + 2, flex: 1, minWidth: 0 }}>
            <Phone size={icon.inline} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>Diagnostic dial codes</Text>
              <Text style={[type("caption"), { color: colors.textMuted }]}>
                {DIAGNOSTIC_DIAL_CODES.length} codes · Dialer prefill only · OEM-dependent
              </Text>
            </View>
          </View>
          {codesExpanded ? (
            <ChevronUp size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          ) : (
            <ChevronDown size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          )}
        </TouchableOpacity>

        {codesExpanded ? (
          <View style={groupCardStyle}>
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
                  minHeight: layout.touchTargetMin + 4,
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
        ) : null}
      </View>
    </ScreenShell>
  );
}
