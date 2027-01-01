import React, { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { Gauge, Radio, Wifi } from "lucide-react-native";
import {
  DeviceInfoCard,
  EmptyState,
  NetworkTechnologyBadge,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
  StatusBadge,
  useTheme,
} from "../../design-system";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { isNativeCellularSupported, type CellularDiagnosticsData } from "../../../modules/cellular-diagnostics";
import { isNativeWifiSupported } from "../../../modules/wifi-analyzer";
import { isNativeSpeedSupported } from "../../../modules/network-speed";
import { cleanMetric } from "../../utils/networkMath";

type NetworkTab = "cellular" | "wifi" | "lan" | "speed";

function getCellularSignalQuality(
  signal: number | null,
  radioTech: string | null | undefined
): { label: string; tone: "neutral" | "success" | "warning" | "danger" } {
  if (signal === null) return { label: "Unavailable", tone: "neutral" };
  const isLegacy = radioTech === "WCDMA" || radioTech === "GSM";
  if (isLegacy) {
    if (signal >= -75) return { label: "Good", tone: "success" };
    if (signal >= -89) return { label: "Fair", tone: "warning" };
    return { label: "Poor", tone: "danger" };
  }
  if (signal >= -85) return { label: "Excellent", tone: "success" };
  if (signal >= -95) return { label: "Good", tone: "success" };
  if (signal >= -108) return { label: "Fair", tone: "warning" };
  return { label: "Poor", tone: "danger" };
}

function CompactSimCard({ sim, index }: { sim: CellularDiagnosticsData; index: number }) {
  const { colors, radius, spacing, type } = useTheme();
  const isLegacy = sim.radioTech === "WCDMA" || sim.radioTech === "GSM";
  const rsrp = cleanMetric(sim.rsrp);
  const rssi = cleanMetric(sim.rssi);
  const rsrq = cleanMetric(sim.rsrq);
  const sinr = cleanMetric(sim.sinr);
  const pci = cleanMetric(sim.pci);
  const band = cleanMetric(sim.band);
  const primarySignal = isLegacy ? (rssi ?? rsrp) : (rsrp ?? rssi);
  const primaryLabel = isLegacy ? "RSSI" : "RSRP";
  const bandLabel = band !== null ? `${sim.radioTech === "NR" ? "n" : "B"}${band}` : null;
  const quality = getCellularSignalQuality(primarySignal, sim.radioTech);

  const metrics: { label: string; value: string }[] = [
    { label: "RSRQ", value: rsrq !== null ? `${rsrq} dB` : "—" },
    { label: "SINR", value: sinr !== null ? `${sinr} dB` : "—" },
    { label: "PCI", value: pci !== null ? String(pci) : "—" },
  ];

  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        overflow: "hidden",
      }}
    >
      {/* Header + Signal */}
      <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, gap: spacing.xs + 2 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flexShrink: 1, minWidth: 0 }}>
            <Text style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
              {`SIM ${(sim.simId ?? index) + 1} · ${sim.carrier ?? "Unknown"}`}
            </Text>
            {sim.isDefaultDataSim ? <StatusBadge label="Data" tone="accent" /> : null}
          </View>
          <NetworkTechnologyBadge tech={sim.networkType || "Cellular"} band={bandLabel} active={sim.isDefaultDataSim} />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
            <Text
              style={[type("metricCard"), { color: primarySignal !== null ? colors.textPrimary : colors.textMuted }]}
            >
              {primarySignal ?? "—"}
            </Text>
            {primarySignal !== null ? (
              <Text style={[type("caption"), { color: colors.textSecondary }]}>{`dBm ${primaryLabel}`}</Text>
            ) : (
              <Text style={[type("caption"), { color: colors.textMuted }]}>{primaryLabel}</Text>
            )}
          </View>
          <StatusBadge label={quality.label} tone={quality.tone} />
        </View>
      </View>

      {/* 3-column RF metrics */}
      <View
        style={{
          flexDirection: "row",
          borderTopWidth: 1,
          borderTopColor: colors.borderHairline,
        }}
      >
        {metrics.map((metric, metricIdx) => (
          <View
            key={metric.label}
            style={{
              flex: 1,
              minWidth: 0,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRightWidth: metricIdx < metrics.length - 1 ? 1 : 0,
              borderColor: colors.borderHairline,
              gap: 1,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              {metric.label}
            </Text>
            <Text
              style={[type("monoValue"), { color: metric.value === "—" ? colors.textMuted : colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {metric.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Compact CGI footer */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
          borderTopWidth: 1,
          borderTopColor: colors.borderHairline,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted }]}>CGI</Text>
        <Text
          style={[type("captionMono"), { color: sim.cgi ? colors.textSecondary : colors.textMuted, flexShrink: 1 }]}
          numberOfLines={1}
          ellipsizeMode="middle"
        >
          {sim.cgi ?? "Unavailable"}
        </Text>
      </View>
    </View>
  );
}

export default function NetworkScreen() {
  const [segment, setSegment] = useState<NetworkTab>("cellular");
  const { colors, icon, spacing } = useTheme();
  const { cellDetails, wifiDetails, netDetails } = useDashboardViewModel();

  const sims = cellDetails ?? [];

  return (
    <ScreenShell>
      <SegmentedControl<NetworkTab>
        accessibilityLabel="Network diagnostic sections"
        value={segment}
        onChange={setSegment}
        options={[
          { id: "cellular", label: "Cellular" },
          { id: "wifi", label: "Wi-Fi" },
          { id: "lan", label: "LAN" },
          { id: "speed", label: "Speed" },
        ]}
      />

      {segment === "cellular" ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader
            title={`Cellular diagnostics (${sims.length} SIM${sims.length === 1 ? "" : "s"})`}
            meta="Pure TurboModule rewrite in Stage 3"
          />
          {!isNativeCellularSupported ? (
            <EmptyState
              title="Cellular API unavailable"
              description="Android TelephonyManager APIs are unavailable on this platform. No simulated readings are shown."
              iconNode={<Radio size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
            />
          ) : sims.length > 0 ? (
            sims.map((sim, idx) => <CompactSimCard key={`net-sim-${sim.simId ?? idx}`} sim={sim} index={idx} />)
          ) : (
            <EmptyState
              title="No registered cell returned"
              description="Grant Phone State and Precise Location permissions or confirm a SIM is active."
            />
          )}
        </View>
      ) : null}

      {segment === "wifi" ? (
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Wi-Fi diagnostics" meta="Full overlapping 2.4/5/6 GHz analyzer in Stage 4" />
          <SettingsShortcutCard
            title="Open Wi-Fi analyzer & LAN panel"
            description="Existing native Wi-Fi scan list, channel congestion score, and signal tracker."
            statusLabel={isNativeWifiSupported ? "Available" : "Android only"}
            statusTone={isNativeWifiSupported ? "success" : "warning"}
            leadingIcon={<Wifi size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
            onPress={() => router.push("/wifi-panel")}
          />
          {wifiDetails?.ssid ? (
            <DeviceInfoCard
              title="Connected access point"
              sourceNote="Native API"
              rows={[
                { label: "SSID", value: wifiDetails.ssid },
                { label: "BSSID", value: wifiDetails.bssid },
                { label: "RSSI", value: wifiDetails.level !== null ? `${wifiDetails.level} dBm` : null },
                { label: "Frequency", value: wifiDetails.frequency !== null ? `${wifiDetails.frequency} MHz` : null },
                { label: "Link speed", value: wifiDetails.linkSpeed !== null ? `${wifiDetails.linkSpeed} Mbps` : null },
              ]}
            />
          ) : (
            <EmptyState
              title="Not connected to Wi-Fi"
              description="Connect to a Wi-Fi network on an Android device to inspect live link properties."
            />
          )}
        </View>
      ) : null}

      {segment === "lan" ? (
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Local network (LAN)" meta="CIDR discovery, port audit, and Wake-on-LAN" />
          <DeviceInfoCard
            title="Active IP interface"
            sourceNote="Native API"
            rows={[
              { label: "Transport", value: netDetails?.activeTransport ?? null, unavailableReason: "Unavailable" },
              { label: "IPv4", value: netDetails?.ipAddress ?? null, unavailableReason: "Unavailable" },
              { label: "Gateway", value: netDetails?.gateway ?? null, unavailableReason: "Unavailable" },
              { label: "DNS", value: netDetails?.dns ?? null, unavailableReason: "Unavailable" },
              { label: "Interface", value: netDetails?.interfaceName ?? null, unavailableReason: "Unavailable" },
            ]}
          />
          <SettingsShortcutCard
            title="Open LAN discovery & port scanner"
            description="Sweep active IPv4 subnet, audit common/custom ports, and send Wake-on-LAN packets."
            statusLabel={isNativeWifiSupported ? "Available" : "Android only"}
            statusTone={isNativeWifiSupported ? "success" : "warning"}
            onPress={() => router.push("/wifi-panel")}
          />
        </View>
      ) : null}

      {segment === "speed" ? (
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Internet diagnostics & speed test" meta="TCP/HTTPS & IPv4/v6 expansion in Stage 4" />
          <SettingsShortcutCard
            title="Open speed & bufferbloat test"
            description="Run OkHttp multi-stream throughput, idle ping/jitter, and loaded latency measurements."
            statusLabel={isNativeSpeedSupported ? "Available" : "Android only"}
            statusTone={isNativeSpeedSupported ? "success" : "warning"}
            leadingIcon={<Gauge size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
            onPress={() => router.push("/speed-panel")}
          />
        </View>
      ) : null}
    </ScreenShell>
  );
}
