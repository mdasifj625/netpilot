import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Gauge, Radio, Wifi } from "lucide-react-native";
import {
  DeviceInfoCard,
  EmptyState,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
  useTheme,
} from "../../design-system";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { isNativeCellularSupported } from "../../../modules/cellular-diagnostics";
import { isNativeWifiSupported } from "../../../modules/wifi-analyzer";
import { isNativeSpeedSupported } from "../../../modules/network-speed";

type NetworkTab = "cellular" | "wifi" | "lan" | "speed";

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
        <View style={{ gap: spacing.lg }}>
          <SectionHeader
            title={`Cellular diagnostics (${sims.length} SIM${sims.length === 1 ? "" : "s"})`}
            meta="Pure TurboModule rewrite scheduled for Stage 3"
          />
          {!isNativeCellularSupported ? (
            <EmptyState
              title="Cellular API unavailable"
              description="Android TelephonyManager APIs are unavailable on this platform. No simulated readings are shown."
              iconNode={<Radio size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
            />
          ) : sims.length > 0 ? (
            sims.map((sim, idx) => (
              <DeviceInfoCard
                key={`net-sim-${sim.simId ?? idx}`}
                title={`SIM ${(sim.simId ?? idx) + 1} · ${sim.carrier ?? "Unknown"}${sim.isDefaultDataSim ? " (Data)" : ""}`}
                sourceNote="Native API"
                rows={[
                  { label: "Network type", value: sim.networkType },
                  {
                    label: "Band",
                    value: sim.band !== null ? `${sim.radioTech === "NR" ? "n" : "B"}${sim.band}` : null,
                  },
                  { label: "RSRP", value: sim.rsrp !== null ? `${sim.rsrp} dBm` : null },
                  { label: "RSRQ", value: sim.rsrq !== null ? `${sim.rsrq} dB` : null },
                  { label: "SINR", value: sim.sinr !== null ? `${sim.sinr} dB` : null },
                  { label: "PCI", value: sim.pci },
                  { label: "CGI", value: sim.cgi },
                ]}
              />
            ))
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
