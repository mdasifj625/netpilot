import React, { useCallback, useState } from "react";
import { RefreshControl, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Gauge, Wifi } from "lucide-react-native";
import {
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
  const { colors, icon, radius, spacing, type } = useTheme();
  const { cellDetails, neighborCells, wifiDetails, netDetails, isRefreshing, handleRefresh } = useDashboardViewModel();

  const cardContainerStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
    overflow: "hidden" as const,
  };
  const cellStyle = (borderRight: boolean) => ({
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 1,
    borderRightWidth: borderRight ? 1 : 0,
    borderColor: colors.borderHairline,
  });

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
        <View style={{ gap: spacing.md }}>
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
            <View style={cardContainerStyle}>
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
                <Text style={[type("sectionTitle"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
                  {wifiDetails.ssid}
                </Text>
                <Text style={[type("caption"), { color: colors.textMuted, flexShrink: 0 }]} numberOfLines={1}>
                  {wifiDetails.source ?? "Native API"}
                </Text>
              </View>

              {/* Row 1: RSSI | Band | Frequency */}
              <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
                {[
                  { label: "RSSI", value: wifiDetails.level !== null ? `${wifiDetails.level} dBm` : "—" },
                  { label: "Band", value: wifiDetails.bandLabel ?? "—" },
                  {
                    label: "Frequency",
                    value: wifiDetails.frequency !== null ? `${wifiDetails.frequency} MHz` : "—",
                  },
                ].map((item, idx) => (
                  <View key={item.label} style={cellStyle(idx < 2)}>
                    <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <Text
                      style={[type("monoValue"), { color: item.value === "—" ? colors.textMuted : colors.textPrimary }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Row 2: Link speed | TX / RX */}
              <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
                <View style={cellStyle(true)}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    Link speed
                  </Text>
                  <Text
                    style={[
                      type("monoValue"),
                      { color: wifiDetails.linkSpeed !== null ? colors.textPrimary : colors.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {wifiDetails.linkSpeed !== null ? `${wifiDetails.linkSpeed} Mbps` : "—"}
                  </Text>
                </View>
                <View style={cellStyle(false)}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    TX / RX speed
                  </Text>
                  <Text
                    style={[
                      type("monoValue"),
                      {
                        color:
                          wifiDetails.txLinkSpeedMbps != null || wifiDetails.rxLinkSpeedMbps != null
                            ? colors.textPrimary
                            : colors.textMuted,
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {wifiDetails.txLinkSpeedMbps != null || wifiDetails.rxLinkSpeedMbps != null
                      ? `${wifiDetails.txLinkSpeedMbps ?? "—"} / ${wifiDetails.rxLinkSpeedMbps ?? "—"} Mbps`
                      : "API 29+"}
                  </Text>
                </View>
              </View>

              {/* Row 3: Standard | BSSID */}
              <View style={{ flexDirection: "row" }}>
                <View style={cellStyle(true)}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    Standard
                  </Text>
                  <Text
                    style={[
                      type("bodyMedium"),
                      { color: wifiDetails.wifiStandard ? colors.textPrimary : colors.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {wifiDetails.wifiStandard ?? "API 30+"}
                  </Text>
                </View>
                <View style={cellStyle(false)}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    BSSID
                  </Text>
                  <Text
                    style={[
                      type("captionMono"),
                      { color: wifiDetails.bssid ? colors.textSecondary : colors.textMuted },
                    ]}
                    numberOfLines={1}
                    ellipsizeMode="middle"
                  >
                    {wifiDetails.bssid ?? "Unavailable"}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <EmptyState
              title="Not connected to Wi-Fi"
              description="Connect to a Wi-Fi network on an Android device to inspect live link properties."
            />
          )}
        </View>
      ) : null}

      {segment === "lan" ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Local network (LAN)" meta="NetPilotLanScanner TurboModule" />
          <View style={cardContainerStyle}>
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
              <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Active IP interface</Text>
              <Text style={[type("caption"), { color: colors.textMuted }]}>ConnectivityManager</Text>
            </View>

            {/* Row 1: Transport | Interface | VPN / Metered */}
            <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
              {[
                { label: "Transport", value: netDetails?.activeTransport ?? "—" },
                { label: "Interface", value: netDetails?.interfaceName ?? "—" },
                {
                  label: "Link",
                  value: netDetails
                    ? `${netDetails.vpnActive ? "VPN" : "Direct"} · ${netDetails.isMetered ? "Metered" : "Unmet."}`
                    : "—",
                },
              ].map((item, idx) => (
                <View key={item.label} style={{ ...cellStyle(idx < 2), flex: idx === 2 ? 1.25 : 0.9 }}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text
                    style={[type("captionMono"), { color: item.value === "—" ? colors.textMuted : colors.textPrimary }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>

            {/* Row 2: IPv4 | Gateway */}
            <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
              <View style={cellStyle(true)}>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  IPv4
                </Text>
                <Text
                  style={[type("monoValue"), { color: netDetails?.ipAddress ? colors.textPrimary : colors.textMuted }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {netDetails?.ipAddress ?? "Unavailable"}
                </Text>
              </View>
              <View style={cellStyle(false)}>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  Gateway
                </Text>
                <Text
                  style={[type("monoValue"), { color: netDetails?.gateway ? colors.textPrimary : colors.textMuted }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {netDetails?.gateway ?? "Unavailable"}
                </Text>
              </View>
            </View>

            {/* Row 3: IPv6 */}
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 2,
                borderBottomWidth: 1,
                borderBottomColor: colors.borderHairline,
                gap: 1,
              }}
            >
              <Text style={[type("caption"), { color: colors.textMuted }]}>IPv6</Text>
              <Text
                style={[
                  type("captionMono"),
                  { color: netDetails?.ipv6Address ? colors.textPrimary : colors.textMuted },
                ]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {netDetails?.ipv6Address ?? "Unavailable"}
              </Text>
            </View>

            {/* Row 4: DNS */}
            <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, gap: 1 }}>
              <Text style={[type("caption"), { color: colors.textMuted }]}>DNS</Text>
              <Text
                style={[type("captionMono"), { color: netDetails?.dns ? colors.textPrimary : colors.textMuted }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {netDetails?.dns ?? "Unavailable"}
              </Text>
            </View>
          </View>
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
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Internet diagnostics & speed test" meta="NetPilotNetworkSpeed TurboModule" />
          <View style={cardContainerStyle}>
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
              <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Safety caps & policy</Text>
              <Text style={[type("caption"), { color: colors.textMuted }]}>docs/ARCHITECTURE.md</Text>
            </View>

            {/* Row 1: Duration | Payload | Buffers */}
            <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
              {[
                { label: "Duration cap", value: "8 s / phase" },
                { label: "Payload cap", value: "250 MB / ph." },
                { label: "Buffers", value: "32K / 16K" },
              ].map((item, idx) => (
                <View key={item.label} style={cellStyle(idx < 2)}>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text
                    style={[type("monoValue"), { color: colors.textPrimary }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>

            {/* Row 2: Protocol | Latency method */}
            <View style={{ flexDirection: "row" }}>
              <View style={cellStyle(true)}>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  Protocol
                </Text>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  HTTPS only
                </Text>
              </View>
              <View style={{ ...cellStyle(false), flex: 1.3 }}>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  Latency method
                </Text>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  HTTP HEAD (not ICMP)
                </Text>
              </View>
            </View>
          </View>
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
