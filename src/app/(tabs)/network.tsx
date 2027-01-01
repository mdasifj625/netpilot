import React, { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Gauge, Wifi } from "lucide-react-native";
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
import { CellularPanel } from "../../features/cellular/components/CellularPanel";
import {
  startCellularSignalListener,
  stopCellularSignalListener,
} from "../../infrastructure/native/cellularDiagnostics";
import { isNativeWifiSupported } from "../../../modules/wifi-analyzer";
import { isNativeLanSupported } from "../../../modules/lan-scanner";
import { isNativeSpeedSupported } from "../../../modules/network-speed";

type NetworkTab = "cellular" | "wifi" | "lan" | "speed";

export default function NetworkScreen() {
  const [segment, setSegment] = useState<NetworkTab>("cellular");
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const { colors, icon, spacing } = useTheme();
  const { cellDetails, neighborCells, wifiDetails, netDetails, isRefreshing, handleRefresh } = useDashboardViewModel();

  const sims = cellDetails ?? [];

  const onRefresh = useCallback(async () => {
    await handleRefresh();
    setNowTick(Date.now());
  }, [handleRefresh]);

  useFocusEffect(
    useCallback(() => {
      startCellularSignalListener();
      setNowTick(Date.now());
      const clockId = setInterval(() => {
        setNowTick(Date.now());
      }, 5000);
      return () => {
        clearInterval(clockId);
        stopCellularSignalListener();
      };
    }, [])
  );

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
        <CellularPanel sims={sims} neighborCells={neighborCells ?? []} nowTick={nowTick} />
      ) : null}

      {segment === "wifi" ? (
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Wi-Fi diagnostics" meta="NetPilotWifiAnalyzer TurboModule" />
          <SettingsShortcutCard
            title="Open Wi-Fi analyzer & LAN panel"
            description="Native 2.4/5/6 GHz scan list, channel widths, standards, congestion score, and signal tracker."
            statusLabel={isNativeWifiSupported ? "Available" : "Android only"}
            statusTone={isNativeWifiSupported ? "success" : "warning"}
            leadingIcon={<Wifi size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
            onPress={() => router.push("/wifi-panel")}
          />
          {wifiDetails?.ssid ? (
            <DeviceInfoCard
              title="Connected access point"
              sourceNote={wifiDetails.source ?? "Native API"}
              rows={[
                { label: "SSID", value: wifiDetails.ssid },
                { label: "BSSID", value: wifiDetails.bssid, mono: true },
                { label: "Standard", value: wifiDetails.wifiStandard ?? null, unavailableReason: "API 30+" },
                { label: "Band", value: wifiDetails.bandLabel ?? null },
                { label: "RSSI", value: wifiDetails.level !== null ? `${wifiDetails.level} dBm` : null, mono: true },
                {
                  label: "Frequency",
                  value: wifiDetails.frequency !== null ? `${wifiDetails.frequency} MHz` : null,
                  mono: true,
                },
                {
                  label: "Link speed",
                  value: wifiDetails.linkSpeed !== null ? `${wifiDetails.linkSpeed} Mbps` : null,
                  mono: true,
                },
                {
                  label: "TX / RX speed",
                  value:
                    wifiDetails.txLinkSpeedMbps != null || wifiDetails.rxLinkSpeedMbps != null
                      ? `${wifiDetails.txLinkSpeedMbps ?? "—"} / ${wifiDetails.rxLinkSpeedMbps ?? "—"} Mbps`
                      : null,
                  unavailableReason: "API 29+",
                  mono: true,
                },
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
          <SectionHeader title="Local network (LAN)" meta="NetPilotLanScanner TurboModule" />
          <DeviceInfoCard
            title="Active IP interface"
            sourceNote="ConnectivityManager"
            rows={[
              { label: "Transport", value: netDetails?.activeTransport ?? null, unavailableReason: "Unavailable" },
              { label: "IPv4", value: netDetails?.ipAddress ?? null, unavailableReason: "Unavailable", mono: true },
              { label: "IPv6", value: netDetails?.ipv6Address ?? null, unavailableReason: "Unavailable", mono: true },
              { label: "Gateway", value: netDetails?.gateway ?? null, unavailableReason: "Unavailable", mono: true },
              { label: "DNS", value: netDetails?.dns ?? null, unavailableReason: "Unavailable", mono: true },
              {
                label: "Interface",
                value: netDetails?.interfaceName ?? null,
                unavailableReason: "Unavailable",
                mono: true,
              },
              {
                label: "VPN / Metered",
                value: netDetails
                  ? `${netDetails.vpnActive ? "VPN on" : "No VPN"} · ${netDetails.isMetered ? "Metered" : "Unmetered"}`
                  : null,
              },
            ]}
          />
          <SettingsShortcutCard
            title="Open LAN discovery & port scanner"
            description="Sweep active IPv4 subnet, audit common/custom ports, ICMP vs TCP fallback ping, DNS, and Wake-on-LAN."
            statusLabel={isNativeLanSupported ? "Available" : "Android only"}
            statusTone={isNativeLanSupported ? "success" : "warning"}
            onPress={() => router.push("/wifi-panel")}
          />
        </View>
      ) : null}

      {segment === "speed" ? (
        <View style={{ gap: spacing.lg }}>
          <SectionHeader title="Internet diagnostics & speed test" meta="NetPilotNetworkSpeed TurboModule" />
          <DeviceInfoCard
            title="Safety caps & policy"
            sourceNote="docs/SPEED_TEST.md"
            rows={[
              { label: "Protocol", value: "HTTPS only (cleartext blocked)" },
              { label: "Phase duration cap", value: "8 s per down/up phase", mono: true },
              { label: "Phase payload cap", value: "250 MB per down/up phase", mono: true },
              { label: "Buffer footprint", value: "32 KB read / 16 KB write", mono: true },
              { label: "Latency method", value: "HTTP HEAD (separate from ICMP loss)" },
            ]}
          />
          <SettingsShortcutCard
            title="Open speed & bufferbloat test"
            description="Run bounded multi-stream throughput, idle HTTP HEAD ping/jitter, and loaded latency tests."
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
