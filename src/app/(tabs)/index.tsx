import React, { useCallback, useState } from "react";
import { Alert, Modal, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Device from "expo-device";
import {
  Activity,
  Battery,
  ChevronRight,
  Clock,
  Cpu,
  Gauge,
  Info,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Wifi,
} from "lucide-react-native";
import {
  EmptyState,
  NetworkTechnologyBadge,
  PermissionCard,
  ScreenShell,
  SectionHeader,
  StatusBadge,
  useTheme,
} from "../../design-system";
import { launchRadioInfoStatus } from "../../../modules/network-intent";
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
  cornerMeta?: string | null;
  value: string | null;
  unit?: string;
  meta: string;
  borderRight?: boolean;
  borderBottom?: boolean;
}

function VitalCell({
  label,
  cornerMeta,
  value,
  unit,
  meta,
  borderRight = false,
  borderBottom = false,
}: VitalCellProps) {
  const { colors, spacing, type } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        padding: spacing.md,
        gap: 3,
        borderRightWidth: borderRight ? 1 : 0,
        borderBottomWidth: borderBottom ? 1 : 0,
        borderColor: colors.borderHairline,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.xs,
        }}
      >
        <Text style={[type("label"), { color: colors.textSecondary, flexShrink: 1 }]} numberOfLines={1}>
          {label}
        </Text>
        {cornerMeta ? (
          <Text style={[type("captionMono"), { color: colors.textMuted, flexShrink: 0 }]} numberOfLines={1}>
            {cornerMeta}
          </Text>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, minWidth: 0 }}>
        <Text
          style={[type("metricCard"), { color: value !== null ? colors.textPrimary : colors.textMuted, flexShrink: 1 }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {value ?? "—"}
        </Text>
        {value !== null && unit ? (
          <Text style={[type("caption"), { color: colors.textSecondary, flexShrink: 0 }]} numberOfLines={1}>
            {unit}
          </Text>
        ) : null}
      </View>
      <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
        {meta}
      </Text>
    </View>
  );
}

export default function HomeScreen() {
  const { colors, icon, radius, spacing, type, layout } = useTheme();
  const {
    settings,
    permissionGranted,
    cellDetails,
    netDetails,
    wifiDetails,
    isRefreshing,
    pingLatency,
    lastUpdatedAt,
    handleRefresh,
    requestPermission,
  } = useDashboardViewModel();

  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [radioInfoModalOpen, setRadioInfoModalOpen] = useState(false);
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
      setNowTick(Date.now());
      const clockId = setInterval(() => {
        setNowTick(Date.now());
      }, 1000);
      const vitalsInterval = Math.max(5000, settings.pollingIntervalMs || 5000);
      const vitalsId = setInterval(refreshSystemVitals, vitalsInterval);
      return () => {
        clearInterval(clockId);
        clearInterval(vitalsId);
      };
    }, [refreshSystemVitals, settings.pollingIntervalMs])
  );

  const onRefresh = useCallback(async () => {
    await handleRefresh();
    refreshSystemVitals();
    setNowTick(Date.now());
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
  const ramFreeValue =
    deviceSnap?.availRamBytes !== null && deviceSnap?.availRamBytes !== undefined
      ? (deviceSnap.availRamBytes / (1024 * 1024 * 1024)).toFixed(1)
      : null;
  const ramTotal = formatStorageGb(deviceSnap?.totalRamBytes ?? null, 1);
  const storageFreeValue =
    deviceSnap?.storageAvailBytes !== null && deviceSnap?.storageAvailBytes !== undefined
      ? (deviceSnap.storageAvailBytes / (1024 * 1024 * 1024)).toFixed(0)
      : null;
  const storageTotal = formatStorageGb(deviceSnap?.storageTotalBytes ?? null, 0);

  const quickActions = [
    { label: "Cellular", icon: Radio, onPress: () => router.push("/network") },
    { label: "Wi-Fi", icon: Wifi, onPress: () => router.push("/wifi-panel") },
    { label: "Speed test", icon: Gauge, onPress: () => router.push("/speed-panel") },
    { label: "Engineering", icon: SlidersHorizontal, onPress: () => router.push("/tools") },
    { label: "Hardware", icon: Cpu, onPress: () => router.push("/device") },
    { label: "Battery", icon: Battery, onPress: () => router.push("/device") },
    { label: "History", icon: Clock, onPress: () => router.push("/history") },
    { label: "Privacy", icon: ShieldCheck, onPress: () => router.push("/privacy") },
  ];

  const isLegacyCell = !wifiConnected && (defaultSim?.radioTech === "WCDMA" || defaultSim?.radioTech === "GSM");
  const signalQuality = (() => {
    if (primarySignal === null) return { label: "Unavailable", tone: "neutral" as const };
    if (wifiConnected) {
      if (primarySignal >= -55) return { label: "Excellent", tone: "success" as const };
      if (primarySignal >= -70) return { label: "Good", tone: "success" as const };
      if (primarySignal >= -85) return { label: "Fair", tone: "warning" as const };
      return { label: "Poor", tone: "danger" as const };
    }
    if (isLegacyCell) {
      if (primarySignal >= -75) return { label: "Good", tone: "success" as const };
      if (primarySignal >= -89) return { label: "Fair", tone: "warning" as const };
      return { label: "Poor", tone: "danger" as const };
    }
    // LTE / 5G NR RSRP thresholds (3GPP-aligned; indoor -95 to -105 dBm is normal, not poor).
    if (primarySignal >= -85) return { label: "Excellent", tone: "success" as const };
    if (primarySignal >= -95) return { label: "Good", tone: "success" as const };
    if (primarySignal >= -108) return { label: "Fair", tone: "warning" as const };
    return { label: "Poor", tone: "danger" as const };
  })();
  const signalQualityLabel = signalQuality.label;
  const signalQualityTone = signalQuality.tone;

  const handleOpenActiveLink = () => {
    router.push(wifiConnected ? "/wifi-panel" : "/network");
  };

  const handleOpenRadioInfo = () => {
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

  const handleShowRadioInfoDetails = () => {
    setRadioInfoModalOpen(true);
  };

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
          <StatusBadge label={`Auto ${Math.round((settings.pollingIntervalMs || 5000) / 1000)}s`} tone="neutral" />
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

      {/* Primary Active Link Card (tappable: opens Cellular or Wi-Fi) */}
      {hasAnyLink ? (
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleOpenActiveLink}
          accessibilityRole="button"
          accessibilityLabel={wifiConnected ? "Wi-Fi link details" : "Active cellular link details"}
          style={{
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            borderRadius: radius.card,
            padding: spacing.lg,
            gap: spacing.sm + 2,
          }}
        >
          {/* Header: Transport + carrier/SSID + quality badge */}
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flex: 1, minWidth: 0 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: radius.control,
                  backgroundColor: colors.bgElevated,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {wifiConnected ? (
                  <Wifi size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
                ) : (
                  <Radio size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  {wifiConnected ? (wifiDetails?.ssid ?? "Wi-Fi") : (defaultSim?.carrier ?? "Cellular")}
                </Text>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  {wifiConnected ? "Active Wi-Fi" : `Active data${sims.length > 1 ? ` · ${sims.length} SIMs` : ""}`}
                </Text>
              </View>
            </View>
            <StatusBadge label={signalQualityLabel} tone={signalQualityTone} />
          </View>

          {/* Hero signal readout + right-side speed/IP */}
          <View
            style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: spacing.sm }}
          >
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 5 }}>
              <Text
                style={[
                  type("metricHero"),
                  {
                    color: primarySignal !== null ? colors.textPrimary : colors.textMuted,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {primarySignal ?? "—"}
              </Text>
              {primarySignal !== null ? (
                <Text style={[type("label"), { color: colors.textSecondary }]}>dBm</Text>
              ) : null}
              <Text style={[type("captionMono"), { color: colors.textMuted, marginLeft: 2 }]}>
                {wifiConnected ? "RSSI" : isLegacyCell ? "RSSI" : "RSRP"}
              </Text>
            </View>

            <View style={{ alignItems: "flex-end", gap: 4 }}>
              {/* 5-segment matte signal strength bar */}
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, height: 14 }}>
                {[1, 2, 3, 4, 5].map((bar) => {
                  const filledBars =
                    signalQualityLabel === "Excellent"
                      ? 5
                      : signalQualityLabel === "Good"
                        ? 4
                        : signalQualityLabel === "Fair"
                          ? 2
                          : signalQualityLabel === "Poor"
                            ? 1
                            : 0;
                  const active = bar <= filledBars;
                  const barColor =
                    signalQualityTone === "success"
                      ? colors.statusSuccess
                      : signalQualityTone === "warning"
                        ? colors.statusWarning
                        : signalQualityTone === "danger"
                          ? colors.statusDanger
                          : colors.textMuted;
                  return (
                    <View
                      key={bar}
                      style={{
                        width: 4,
                        height: 4 + bar * 2,
                        borderRadius: 1,
                        backgroundColor: active ? barColor : colors.bgElevated,
                      }}
                    />
                  );
                })}
              </View>
              <Text style={[type("captionMono"), { color: colors.textSecondary }]} numberOfLines={1}>
                {wifiConnected && wifiDetails?.linkSpeed != null
                  ? `${wifiDetails.linkSpeed} Mbps`
                  : (netDetails?.ipAddress ?? "No IPv4")}
              </Text>
            </View>
          </View>

          {/* Clean metadata footer — zero repetition of top NetworkTechnologyBadge */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.sm,
              paddingTop: spacing.xs + 2,
              borderTopWidth: 1,
              borderTopColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]}>
              {formatRelativeAge(lastUpdatedAt, nowTick)}
            </Text>
            <Text style={[type("captionMono"), { color: colors.textSecondary }]} numberOfLines={1}>
              {wifiConnected
                ? (netDetails?.ipAddress ?? "Connected")
                : [
                    cleanMetric(defaultSim?.sinr) !== null ? `SINR ${cleanMetric(defaultSim?.sinr)} dB` : null,
                    cleanMetric(defaultSim?.rsrq) !== null ? `RSRQ ${cleanMetric(defaultSim?.rsrq)} dB` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") ||
                  (cleanMetric(defaultSim?.pci) !== null ? `PCI ${cleanMetric(defaultSim?.pci)}` : "—")}
            </Text>
          </View>
        </TouchableOpacity>
      ) : (
        <EmptyState
          title="No native telemetry available"
          description="Connect to Wi-Fi or mobile data on an Android device to inspect live cellular, Wi-Fi, and IP diagnostics. NetPilot never displays mock readings."
          actionLabel="Refresh"
          onAction={onRefresh}
          iconNode={<Activity size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
        />
      )}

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
            cornerMeta="ICMP"
            value={pingLatency !== null ? pingLatency.toFixed(0) : null}
            unit="ms"
            meta={pingLatency !== null ? "Ping reply" : "No reply"}
            borderRight
            borderBottom
          />
          <VitalCell
            label="Battery"
            cornerMeta={
              batterySnap?.temperatureC !== null && batterySnap?.temperatureC !== undefined
                ? `${batterySnap.temperatureC.toFixed(1)}°C`
                : null
            }
            value={
              batterySnap?.levelPct !== null && batterySnap?.levelPct !== undefined
                ? String(batterySnap.levelPct)
                : null
            }
            unit="%"
            meta={batterySnap ? batterySnap.status || "Reported" : "Android only"}
            borderBottom
          />
        </View>
        <View style={{ flexDirection: "row" }}>
          <VitalCell
            label="RAM"
            cornerMeta={ramUsage ? `${ramUsage.usedPercent}% used` : null}
            value={ramFreeValue}
            unit="GB free"
            meta={ramTotal ? `of ${ramTotal}` : "Android only"}
            borderRight
          />
          <VitalCell
            label="Storage"
            cornerMeta={storageUsage ? `${storageUsage.usedPercent}% used` : null}
            value={storageFreeValue}
            unit="GB free"
            meta={storageTotal ? `of ${storageTotal}` : "Android only"}
          />
        </View>
      </View>

      {/* Compact Radio Info Bar — always visible above the fold */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          minHeight: layout.touchTargetMin,
          overflow: "hidden",
        }}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleOpenRadioInfo}
          accessibilityRole="button"
          accessibilityLabel="Open Radio info testing menu"
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
            paddingLeft: spacing.md,
            paddingRight: spacing.sm,
            minHeight: layout.touchTargetMin,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 1, minWidth: 0 }}>
            <Radio size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
            <Text style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
              Radio info
            </Text>
            <StatusBadge label="Best effort" tone="neutral" />
          </View>
          <ChevronRight size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleShowRadioInfoDetails}
          accessibilityRole="button"
          accessibilityLabel="About Radio info shortcut"
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          style={{
            width: layout.touchTargetMin,
            minHeight: layout.touchTargetMin,
            alignItems: "center",
            justifyContent: "center",
            borderLeftWidth: 1,
            borderLeftColor: colors.borderHairline,
          }}
        >
          <Info size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
        </TouchableOpacity>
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

      {/* Compact System snapshot 2x2 grid */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderHairline,
          }}
        >
          <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>System snapshot</Text>
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            {`Reported · ${formatRelativeAge(lastUpdatedAt, nowTick)}`}
          </Text>
        </View>

        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: 1,
              borderRightWidth: 1,
              borderColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Device
            </Text>
            <Text
              style={[type("bodyMedium"), { color: Device.modelName ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
            >
              {Device.modelName || "Not exposed"}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 1 }}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              OS / API
            </Text>
            <Text
              style={[type("monoValue"), { color: Device.osVersion ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {Device.osVersion
                ? `${Device.osName ?? "Android"} ${Device.osVersion}${Device.platformApiLevel ? ` (API ${Device.platformApiLevel})` : ""}`
                : "Unavailable"}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row" }}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: 1,
              borderRightWidth: 1,
              borderColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              IPv4
            </Text>
            <Text
              style={[type("monoValue"), { color: netDetails?.ipAddress ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {netDetails?.ipAddress || "Offline"}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 1 }}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Local database
            </Text>
            <Text
              style={[type("monoValue"), { color: dbStatus.available ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {dbStatus.available ? `${dbStatus.name} (v${dbStatus.schemaVersion})` : "Unavailable (web)"}
            </Text>
          </View>
        </View>
      </View>
      <Modal
        visible={radioInfoModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRadioInfoModalOpen(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setRadioInfoModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.58)",
            justifyContent: "center",
            padding: spacing.xl,
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            style={{
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderStrong,
              borderRadius: radius.sheet,
              padding: spacing.lg,
              gap: spacing.md,
              width: "100%",
              maxWidth: 420,
              alignSelf: "center",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 1 }}>
                <Radio size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
                <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Radio info</Text>
              </View>
              <StatusBadge label="Best effort" tone="neutral" />
            </View>

            <Text style={[type("body"), { color: colors.textSecondary, lineHeight: 20 }]}>
              Attempts to open the optional Android testing menu directly (*#*#4636#*#*). Availability depends on your
              OEM and Android version.
            </Text>
            <Text style={[type("caption"), { color: colors.textMuted, lineHeight: 17 }]}>
              NetPilot never modifies protected modem settings or bypasses system restrictions. If direct launch is
              blocked, it prefills the Phone dialer instead.
            </Text>

            <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
              <TouchableOpacity
                onPress={() => setRadioInfoModalOpen(false)}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: layout.touchTargetMin - 4,
                  backgroundColor: colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type("label"), { color: colors.textPrimary }]}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setRadioInfoModalOpen(false);
                  handleOpenRadioInfo();
                }}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: layout.touchTargetMin - 4,
                  backgroundColor: colors.accentPrimary,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type("label"), { color: colors.textOnAccent }]}>Open now</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScreenShell>
  );
}
