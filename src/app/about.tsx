import React from "react";
import { Linking, Text, View } from "react-native";
import { router } from "expo-router";
import * as Device from "expo-device";
import { BookOpen, ExternalLink, Gauge, Lock, Navigation, Radio, Settings, Wifi, Wrench } from "lucide-react-native";
import {
  DeviceInfoCard,
  ScreenShell,
  SectionHeader,
  SettingsShortcutCard,
  StatusBadge,
  useTheme,
} from "../design-system";
import pkg from "../../package.json";

const REPO_URL = "https://github.com/mdasifj625/netpilot";
const ISSUES_URL = `${REPO_URL}/issues`;

export default function AboutScreen() {
  const { colors, icon, radius, spacing, type } = useTheme();
  const expoVersion = pkg.dependencies.expo.replace(/^[^\d]*/, "");
  const rnVersion = pkg.dependencies["react-native"].replace(/^[^\d]*/, "");

  const openUrl = (url: string) => {
    if (!url.startsWith("https://")) return;
    Linking.openURL(url).catch(() => {});
  };

  const capabilities = [
    { Icon: Radio, title: "Dual-SIM 5G/LTE", sub: "SA/NSA, bands & neighbors" },
    { Icon: Wifi, title: "Wi-Fi & LAN", sub: "Spectrum, ports & WoL" },
    { Icon: Gauge, title: "Speed & bloat", sub: "Multi-stream OkHttp" },
    { Icon: Lock, title: "Local only", sub: "Zero ads or trackers" },
  ];

  return (
    <ScreenShell>
      {/* Flat matte brand summary */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          padding: spacing.lg,
          gap: spacing.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <Text style={[type("screenTitle"), { color: colors.textPrimary }]}>NetPilot</Text>
          <StatusBadge label={`v${pkg.version}`} tone="accent" />
        </View>
        <Text style={[type("body"), { color: colors.textSecondary }]}>
          On-device Android device and network diagnostics suite powered by pure Kotlin TurboModules.
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2, marginTop: spacing.xs }}>
          <StatusBadge label="Open source · MIT" tone="neutral" />
          <StatusBadge label="Offline first" tone="success" />
        </View>
      </View>

      {/* Symmetric 2x2 capability grid */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          {capabilities.slice(0, 2).map(({ Icon, title, sub }, idx) => (
            <View
              key={title}
              style={{
                flex: 1,
                minWidth: 0,
                padding: spacing.md,
                gap: 4,
                borderRightWidth: idx === 0 ? 1 : 0,
                borderBottomWidth: 1,
                borderColor: colors.borderHairline,
              }}
            >
              <Icon size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                {sub}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row" }}>
          {capabilities.slice(2, 4).map(({ Icon, title, sub }, idx) => (
            <View
              key={title}
              style={{
                flex: 1,
                minWidth: 0,
                padding: spacing.md,
                gap: 4,
                borderRightWidth: idx === 0 ? 1 : 0,
                borderColor: colors.borderHairline,
              }}
            >
              <Icon size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                {sub}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <SettingsShortcutCard
        title="GPS Speedometer & Trip Logger"
        description="Run, Cycle, Bike, Car & Train modes with HUD mirror and GPX/CSV export."
        leadingIcon={<Navigation size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
        onPress={() => router.push("/motion")}
      />

      <DeviceInfoCard
        title="Runtime & stack"
        sourceNote="Bundled"
        rows={[
          { label: "Expo SDK", value: expoVersion, mono: true },
          { label: "React Native", value: rnVersion, mono: true },
          {
            label: "Android API",
            value: Device.platformApiLevel ? `API ${Device.platformApiLevel}` : null,
            unavailableReason: "Web preview",
            mono: true,
          },
          { label: "Local storage", value: "SQLite (netpilot.db) + MMKV", mono: true },
        ]}
      />

      <DeviceInfoCard
        title="Privacy & external traffic"
        sourceNote="Policy"
        rows={[
          { label: "Ads & analytics", value: "None" },
          { label: "Cloud backups", value: "Disabled" },
          { label: "Dashboard ping", value: "Configured host (default 1.1.1.1)" },
          { label: "Speed test", value: "Cloudflare Edge (or custom HTTPS)" },
          { label: "ISP lookup", value: "Off by default (ipify / ipwho.is)" },
        ]}
      />

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Navigation" />
        <SettingsShortcutCard
          title="User manual"
          description="Offline guide to every feature and cellular band."
          leadingIcon={<BookOpen size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/manual")}
        />
        <SettingsShortcutCard
          title="Radio & engineering tools"
          description="Validated Android settings shortcuts and utilities."
          leadingIcon={<Wrench size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/tools")}
        />
        <SettingsShortcutCard
          title="Settings"
          description="Appearance, polling interval, custom servers & export."
          leadingIcon={<Settings size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/settings")}
        />
      </View>

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Source code" />
        <SettingsShortcutCard
          title="GitHub repository"
          description="github.com/mdasifj625/netpilot"
          leadingIcon={<ExternalLink size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => openUrl(REPO_URL)}
        />
        <SettingsShortcutCard
          title="Report an issue"
          description="Submit bugs or hardware compatibility notes."
          leadingIcon={<ExternalLink size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => openUrl(ISSUES_URL)}
        />
      </View>
    </ScreenShell>
  );
}
