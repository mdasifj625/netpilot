import React, { useCallback, useState } from "react";
import { RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Device from "expo-device";
import { Activity, Battery, Clock, Cpu, Gauge, Radio, ShieldCheck, SlidersHorizontal, Wifi } from "lucide-react-native";
import {
  DeviceInfoCard,
  EmptyState,
  MetricCard,
  NetworkTechnologyBadge,
  PermissionCard,
  ScreenShell,
  SectionHeader,
  StatusBadge,
  useTheme,
} from "../../design-system";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { getDatabaseStatus } from "../../infrastructure/database";
import { cleanMetric } from "../../utils/networkMath";

export default function HomeScreen() {
  const { colors, icon, radius, spacing, type, layout } = useTheme();
  const {
    permissionGranted,
    cellDetails,
    netDetails,
    wifiDetails,
    isRefreshing,
    pingLatency,
    handleRefresh,
    requestPermission,
  } = useDashboardViewModel();

  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(() => Date.now());
  const dbStatus = getDatabaseStatus();

  useFocusEffect(
    useCallback(() => {
      setLastUpdatedAt(Date.now());
    }, [])
  );

  const onRefresh = useCallback(async () => {
    await handleRefresh();
    setLastUpdatedAt(Date.now());
  }, [handleRefresh]);

  const activeSim = cellDetails && cellDetails.length > 0 ? cellDetails[0] : null;
  const wifiConnected = Boolean(wifiDetails?.ssid);
  const hasAnyLink = wifiConnected || Boolean(activeSim) || Boolean(netDetails?.ipAddress);

  const primarySignal = wifiConnected ? (wifiDetails?.level ?? null) : cleanMetric(activeSim?.rsrp ?? activeSim?.rssi);
  const primaryTech = wifiConnected ? "Wi-Fi" : activeSim?.networkType || "Cellular";
  const primaryBand = wifiConnected
    ? wifiDetails?.frequency
      ? `${wifiDetails.frequency} MHz`
      : null
    : activeSim?.band
      ? `${activeSim.radioTech === "NR" ? "n" : "B"}${activeSim.band}`
      : null;

  const quickActions = [
    { label: "Cellular", icon: Radio, onPress: () => router.push("/network") },
    { label: "Engineering", icon: SlidersHorizontal, onPress: () => router.push("/tools") },
    { label: "Wi-Fi", icon: Wifi, onPress: () => router.push("/wifi-panel") },
    { label: "Speed test", icon: Gauge, onPress: () => router.push("/speed-panel") },
    { label: "Device", icon: Cpu, onPress: () => router.push("/device") },
    { label: "Battery", icon: Battery, onPress: () => router.push("/device") },
    { label: "History", icon: Clock, onPress: () => router.push("/history") },
    { label: "Privacy", icon: ShieldCheck, onPress: () => router.push("/privacy") },
  ];

  const totalRamGb = Device.totalMemory ? (Device.totalMemory / 1024 / 1024 / 1024).toFixed(1) : null;

  return (
    <ScreenShell
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.accentPrimary}
          colors={[colors.accentPrimary]}
          progressBackgroundColor={colors.bgSurface}
        />
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ gap: 4 }}>
          <Text style={[type("body"), { color: colors.textSecondary }]}>Device and network overview</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <StatusBadge
              label={netDetails?.ipAddress ? "Online" : "No active link"}
              tone={netDetails?.ipAddress ? "success" : "warning"}
            />
            <StatusBadge label="Monitoring idle" tone="neutral" />
          </View>
        </View>
        {hasAnyLink ? <NetworkTechnologyBadge tech={primaryTech} band={primaryBand} active /> : null}
      </View>

      {permissionGranted === false ? (
        <PermissionCard
          title="Location and phone access needed"
          permissionName="ACCESS_FINE_LOCATION · READ_PHONE_STATE"
          rationale="Android restricts Wi-Fi BSSID/channel readings and cellular tower metrics unless precise location and phone state are granted. All telemetry remains on this device."
          onGrant={requestPermission}
        />
      ) : null}

      {hasAnyLink ? (
        <View style={{ gap: spacing.md }}>
          <MetricCard
            hero
            label={wifiConnected ? `Wi-Fi · ${wifiDetails?.ssid}` : `Cellular · ${activeSim?.carrier ?? "Unknown"}`}
            value={primarySignal}
            unit="dBm"
            source="native_api"
            timestamp={lastUpdatedAt}
            available={primarySignal !== null}
            unavailableReason="Signal unavailable"
            statusLabel={
              primarySignal === null
                ? "Unavailable"
                : primarySignal >= -70
                  ? "Good"
                  : primarySignal >= -95
                    ? "Fair"
                    : "Poor"
            }
            statusTone={
              primarySignal === null
                ? "neutral"
                : primarySignal >= -70
                  ? "success"
                  : primarySignal >= -95
                    ? "warning"
                    : "danger"
            }
          />

          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <MetricCard
                label="Latency"
                value={pingLatency !== null ? pingLatency.toFixed(0) : null}
                unit="ms"
                source="native_api"
                timestamp={pingLatency !== null ? lastUpdatedAt : null}
                available={pingLatency !== null}
                unavailableReason="No ping reply"
              />
            </View>
            <View style={{ flex: 1 }}>
              <MetricCard
                label="Total RAM"
                value={totalRamGb}
                unit="GB"
                source="reported"
                timestamp={totalRamGb ? lastUpdatedAt : null}
                available={totalRamGb !== null}
                unavailableReason="Unavailable"
              />
            </View>
          </View>
        </View>
      ) : (
        <EmptyState
          title="No native telemetry available"
          description="Connect to Wi-Fi or mobile data on an Android device to inspect live cellular, Wi-Fi, and IP diagnostics. NetPilot never displays mock readings."
          actionLabel="Refresh"
          onAction={onRefresh}
          iconNode={<Activity size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
        />
      )}

      <View style={{ gap: spacing.md }}>
        <SectionHeader title="Quick actions" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
          {quickActions.map(({ label, icon: ActionIcon, onPress }) => (
            <TouchableOpacity
              key={label}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={`Open ${label}`}
              style={{
                width: "48.6%",
                flexGrow: 1,
                minHeight: layout.touchTargetMin + 4,
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.card,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.md,
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
              }}
            >
              <ActionIcon size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <DeviceInfoCard
        title="System snapshot"
        sourceNote="Reported"
        timestamp={lastUpdatedAt}
        rows={[
          { label: "Device", value: Device.modelName || null, unavailableReason: "Not exposed" },
          {
            label: "OS / API",
            value: Device.osVersion
              ? `${Device.osName ?? "Android"} ${Device.osVersion}${Device.platformApiLevel ? ` (API ${Device.platformApiLevel})` : ""}`
              : null,
          },
          { label: "IPv4", value: netDetails?.ipAddress || null, unavailableReason: "Offline" },
          {
            label: "Local database",
            value: dbStatus.available ? `${dbStatus.name} (v${dbStatus.schemaVersion})` : "Unavailable (web)",
          },
          { label: "Battery / live RAM", value: null, unavailableReason: "Scheduled in Stage 2" },
        ]}
      />
    </ScreenShell>
  );
}
