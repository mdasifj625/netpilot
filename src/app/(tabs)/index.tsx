import React, { useCallback, useState } from "react";
import { RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Device from "expo-device";
import { Activity, Battery, Clock, Cpu, Gauge, Radio, ShieldCheck, SlidersHorizontal, Wifi } from "lucide-react-native";
import {
  DeviceInfoCard,
  EmptyState,
  NetworkTechnologyBadge,
  PermissionCard,
  ScreenShell,
  SectionHeader,
  StatusBadge,
  useTheme,
} from "../../design-system";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { computeUsageRatio, formatStorageGb } from "../../features/device/deviceFormatters";
import {
  readBatterySnapshot,
  readDeviceSnapshot,
  type NativeBatterySnapshot,
  type NativeDeviceSnapshot,
} from "../../infrastructure/native/deviceDiagnostics";
import { getDatabaseStatus } from "../../infrastructure/database";
import { formatRelativeAge } from "../../shared/result";
import { cleanMetric } from "../../utils/networkMath";

interface VitalCellProps {
  label: string;
  value: string | null;
  unit?: string;
  meta: string;
  borderRight?: boolean;
  borderBottom?: boolean;
}

function VitalCell({ label, value, unit, meta, borderRight = false, borderBottom = false }: VitalCellProps) {
  const { colors, spacing, type } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: spacing.md,
        gap: 3,
        borderRightWidth: borderRight ? 1 : 0,
        borderBottomWidth: borderBottom ? 1 : 0,
        borderColor: colors.borderHairline,
      }}
    >
      <Text style={[type("label"), { color: colors.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
        <Text
          style={[type("metricCard"), { color: value !== null ? colors.textPrimary : colors.textMuted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value ?? "—"}
        </Text>
        {value !== null && unit ? <Text style={[type("caption"), { color: colors.textSecondary }]}>{unit}</Text> : null}
      </View>
      <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
        {meta}
      </Text>
    </View>
  );
}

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
  const [deviceSnap, setDeviceSnap] = useState<NativeDeviceSnapshot | null>(null);
  const [batterySnap, setBatterySnap] = useState<NativeBatterySnapshot | null>(null);
  const dbStatus = getDatabaseStatus();

  const refreshSystemVitals = useCallback(() => {
    const dev = readDeviceSnapshot();
    setDeviceSnap(dev.status === "ok" ? dev.data : null);
    const bat = readBatterySnapshot();
    setBatterySnap(bat.status === "ok" ? bat.data : null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshSystemVitals();
      setLastUpdatedAt(Date.now());
    }, [refreshSystemVitals])
  );

  const onRefresh = useCallback(async () => {
    await handleRefresh();
    refreshSystemVitals();
    setLastUpdatedAt(Date.now());
  }, [handleRefresh, refreshSystemVitals]);

  const sims = cellDetails ?? [];
  const wifiConnected = Boolean(wifiDetails?.ssid);
  const defaultSim = sims.find((s) => s.isDefaultDataSim) ?? sims[0] ?? null;
  const hasAnyLink = wifiConnected || sims.length > 0 || Boolean(netDetails?.ipAddress);

  const primarySignal = wifiConnected
    ? (wifiDetails?.level ?? null)
    : cleanMetric(defaultSim?.rsrp ?? defaultSim?.rssi);
  const primaryTech = wifiConnected ? "Wi-Fi" : defaultSim?.networkType || "Cellular";
  const primaryBand = wifiConnected
    ? wifiDetails?.frequency
      ? `${wifiDetails.frequency} MHz`
      : null
    : defaultSim?.band
      ? `${defaultSim.radioTech === "NR" ? "n" : "B"}${defaultSim.band}`
      : null;

  const ramUsage = computeUsageRatio(deviceSnap?.totalRamBytes ?? null, deviceSnap?.availRamBytes ?? null);
  const storageUsage = computeUsageRatio(deviceSnap?.storageTotalBytes ?? null, deviceSnap?.storageAvailBytes ?? null);
  const ramFree = formatStorageGb(deviceSnap?.availRamBytes ?? null, 1);
  const ramTotal = formatStorageGb(deviceSnap?.totalRamBytes ?? null, 1);
  const storageFree = formatStorageGb(deviceSnap?.storageAvailBytes ?? null, 0);
  const storageTotal = formatStorageGb(deviceSnap?.storageTotalBytes ?? null, 0);

  const quickActions = [
    { label: "Cellular", icon: Radio, onPress: () => router.push("/network") },
    { label: "Engineering", icon: SlidersHorizontal, onPress: () => router.push("/tools") },
    { label: "Wi-Fi", icon: Wifi, onPress: () => router.push("/wifi-panel") },
    { label: "Speed test", icon: Gauge, onPress: () => router.push("/speed-panel") },
    { label: "Hardware", icon: Cpu, onPress: () => router.push("/device") },
    { label: "Battery", icon: Battery, onPress: () => router.push("/device") },
    { label: "History", icon: Clock, onPress: () => router.push("/history") },
    { label: "Privacy", icon: ShieldCheck, onPress: () => router.push("/privacy") },
  ];

  const signalQualityLabel =
    primarySignal === null ? "Unavailable" : primarySignal >= -70 ? "Good" : primarySignal >= -95 ? "Fair" : "Poor";
  const signalQualityTone =
    primarySignal === null ? "neutral" : primarySignal >= -70 ? "success" : primarySignal >= -95 ? "warning" : "danger";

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
      {/* Status Strip */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: spacing.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <StatusBadge
            label={netDetails?.ipAddress ? "Online" : "No active link"}
            tone={netDetails?.ipAddress ? "success" : "warning"}
          />
          <StatusBadge label="Monitoring idle" tone="neutral" />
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

      {/* Primary Active Link Card */}
      {hasAnyLink ? (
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
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
          >
            <Text style={[type("label"), { color: colors.textSecondary, flexShrink: 1 }]} numberOfLines={1}>
              {wifiConnected
                ? `Active Wi-Fi · ${wifiDetails?.ssid}`
                : `Active data · ${defaultSim?.carrier ?? "Cellular"}`}
            </Text>
            <StatusBadge label={signalQualityLabel} tone={signalQualityTone} />
          </View>

          <View
            style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm }}
          >
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <Text
                style={[type("metricHero"), { color: primarySignal !== null ? colors.textPrimary : colors.textMuted }]}
              >
                {primarySignal ?? "—"}
              </Text>
              {primarySignal !== null ? (
                <Text style={[type("label"), { color: colors.textSecondary }]}>dBm</Text>
              ) : null}
            </View>
            <Text style={[type("captionMono"), { color: colors.textSecondary }]}>
              {wifiConnected && wifiDetails?.linkSpeed != null
                ? `${wifiDetails.linkSpeed} Mbps link`
                : (netDetails?.ipAddress ?? "No IPv4")}
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: spacing.xs,
              borderTopWidth: 1,
              borderTopColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]}>{formatRelativeAge(lastUpdatedAt)}</Text>
            <Text style={[type("captionMono"), { color: colors.textMuted }]}>Native API</Text>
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

      {/* All Active SIM Subscriptions (SIM 1, SIM 2, ...) */}
      {sims.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader
            title={`Cellular subscriptions (${sims.length})`}
            actionLabel="Open cellular"
            onActionPress={() => router.push("/network")}
          />
          <View
            style={{
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.card,
              overflow: "hidden",
            }}
          >
            {sims.map((sim, idx) => {
              const slotNum = (sim.simId ?? idx) + 1;
              const isLegacy = sim.radioTech === "WCDMA" || sim.radioTech === "GSM";
              const sigVal = isLegacy ? cleanMetric(sim.rssi ?? sim.rsrp) : cleanMetric(sim.rsrp ?? sim.rssi);
              const sigUnit = isLegacy ? "RSSI" : "RSRP";
              const bandStr = sim.band !== null ? `${sim.radioTech === "NR" ? "n" : "B"}${sim.band}` : null;
              const rsrq = cleanMetric(sim.rsrq);
              const sinr = cleanMetric(sim.sinr);
              const pci = cleanMetric(sim.pci);

              return (
                <View
                  key={`home-sim-${sim.simId ?? idx}`}
                  style={{
                    padding: spacing.md,
                    gap: spacing.xs,
                    borderBottomWidth: idx === sims.length - 1 ? 0 : 1,
                    borderBottomColor: colors.borderHairline,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: spacing.sm,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs, flexShrink: 1 }}>
                      <Text
                        style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]}
                        numberOfLines={1}
                      >
                        SIM {slotNum} · {sim.carrier ?? "Unknown"}
                      </Text>
                      {sim.isDefaultDataSim ? <StatusBadge label="DATA" tone="accent" /> : null}
                    </View>
                    <NetworkTechnologyBadge
                      tech={sim.networkType || "Unknown"}
                      band={bandStr}
                      active={Boolean(sim.isDefaultDataSim)}
                    />
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: spacing.sm,
                    }}
                  >
                    <Text
                      style={[type("monoValue"), { color: sigVal !== null ? colors.textPrimary : colors.textMuted }]}
                    >
                      {sigVal !== null ? `${sigVal} dBm ${sigUnit}` : "Signal unavailable"}
                    </Text>
                    <Text style={[type("captionMono"), { color: colors.textSecondary }]} numberOfLines={1}>
                      {[
                        rsrq !== null ? `RSRQ ${rsrq}` : null,
                        sinr !== null ? `SINR ${sinr}` : null,
                        pci !== null ? `PCI ${pci}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "No RF details"}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Symmetric 2x2 Live Vitals Console */}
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
          <VitalCell
            label="Latency"
            value={pingLatency !== null ? pingLatency.toFixed(0) : null}
            unit="ms"
            meta={pingLatency !== null ? "Ping reply" : "No reply"}
            borderRight
            borderBottom
          />
          <VitalCell
            label="Battery"
            value={
              batterySnap?.levelPct !== null && batterySnap?.levelPct !== undefined
                ? String(batterySnap.levelPct)
                : null
            }
            unit="%"
            meta={
              batterySnap
                ? [
                    batterySnap.status,
                    batterySnap.temperatureC !== null ? `${batterySnap.temperatureC.toFixed(1)}°C` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : "Android only"
            }
            borderBottom
          />
        </View>
        <View style={{ flexDirection: "row" }}>
          <VitalCell
            label="RAM free"
            value={ramFree}
            meta={ramTotal && ramUsage ? `of ${ramTotal} · ${ramUsage.usedPercent}% used` : "Android only"}
            borderRight
          />
          <VitalCell
            label="Storage free"
            value={storageFree}
            meta={
              storageTotal && storageUsage ? `of ${storageTotal} · ${storageUsage.usedPercent}% used` : "Android only"
            }
          />
        </View>
      </View>

      {/* Quick Actions */}
      <View style={{ gap: spacing.sm }}>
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
                minHeight: layout.touchTargetMin,
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.card,
                paddingHorizontal: spacing.md,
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
        ]}
      />
    </ScreenShell>
  );
}
