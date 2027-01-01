import React, { useState } from "react";
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import {
  Cpu,
  Globe,
  Laptop,
  Lock,
  Network,
  Power,
  RefreshCw,
  Router,
  Server,
  Shield,
  Smartphone,
  Tablet,
  Tv,
  Unlock,
  Wifi,
} from "lucide-react-native";
import {
  DeviceInfoCard,
  EmptyState,
  PermissionCard,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SignalGraph,
  StatusBadge,
  useTheme,
} from "../design-system";
import { isRandomizedMac, resolveMacVendor } from "../utils/macVendors";
import { parseWifiSecurity } from "../utils/networkMath";
import { useWifiViewModel } from "../features/wifi/useWifiViewModel";

const PORT_NAMES: Record<number, string> = {
  21: "FTP",
  22: "SSH",
  23: "Telnet",
  25: "SMTP",
  53: "DNS",
  80: "HTTP",
  111: "RPC",
  139: "NetBIOS",
  443: "HTTPS",
  445: "SMB",
  548: "AFP",
  554: "RTSP",
  631: "IPP/Print",
  1883: "MQTT",
  1900: "SSDP",
  3306: "MySQL",
  3389: "RDP",
  5000: "UPnP",
  5353: "mDNS",
  5432: "PostgreSQL",
  5555: "Android ADB",
  6379: "Redis",
  8000: "Dev Web",
  8080: "Web Alt",
  8081: "Metro",
  8123: "Home Assistant",
  8443: "HTTPS Alt",
  9100: "JetDirect",
  27017: "MongoDB",
  32400: "Plex",
};

function getDeviceIcon(hostname: string | null, color: string, strokeWidth: number) {
  if (!hostname) return <Cpu size={16} color={color} strokeWidth={strokeWidth} />;
  const host = hostname.toLowerCase();
  if (host.includes("gateway") || host.includes("router") || host.includes("modem") || host.includes("ap")) {
    return <Router size={16} color={color} strokeWidth={strokeWidth} />;
  }
  if (
    host.includes("iphone") ||
    host.includes("phone") ||
    host.includes("android") ||
    host.includes("galaxy") ||
    host.includes("pixel")
  ) {
    return <Smartphone size={16} color={color} strokeWidth={strokeWidth} />;
  }
  if (host.includes("ipad") || host.includes("tablet"))
    return <Tablet size={16} color={color} strokeWidth={strokeWidth} />;
  if (host.includes("tv") || host.includes("cast") || host.includes("player")) {
    return <Tv size={16} color={color} strokeWidth={strokeWidth} />;
  }
  if (
    host.includes("macbook") ||
    host.includes("pc") ||
    host.includes("desktop") ||
    host.includes("laptop") ||
    host.includes("win")
  ) {
    return <Laptop size={16} color={color} strokeWidth={strokeWidth} />;
  }
  if (host.includes("nas") || host.includes("server") || host.includes("cloud")) {
    return <Server size={16} color={color} strokeWidth={strokeWidth} />;
  }
  return <Cpu size={16} color={color} strokeWidth={strokeWidth} />;
}

export default function WifiPanelScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const {
    activeTab,
    setActiveTab,
    connectedInfo,
    scanResults,
    isWifiScanning,
    lastScannedAt,
    scanThrottled,
    handleManualWifiScan,
    subnetCidr,
    lanDevices,
    selectedIp,
    openPorts,
    isScanningPorts,
    customPortInput,
    setCustomPortInput,
    handleProbeCustomPorts,
    handleWakeOnLan,
    signalHistory,
    handleDevicePress,
    lanProgress,
    isLanScanning,
    permissionGranted,
    requestPermission,
    handleStartLanScan,
    channelInfo,
  } = useWifiViewModel();

  const [wolMac, setWolMac] = useState("");
  const connectedAp = connectedInfo?.bssid ? scanResults.find((r) => r.bssid === connectedInfo.bssid) : undefined;
  const connectedSecurity = connectedAp ? parseWifiSecurity(connectedAp.capabilities) : null;
  const maxChannelWeight = Math.max(1, ...channelInfo.channels.map((ch) => channelInfo.weights[ch] || 0));

  const getWifiQuality = (level: number): { label: string; tone: "success" | "warning" | "danger" } => {
    if (level >= -70) return { label: level >= -55 ? "Excellent" : "Good", tone: "success" };
    if (level >= -85) return { label: "Fair", tone: "warning" };
    return { label: "Poor", tone: "danger" };
  };

  const cardStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  };

  const inputStyle = [
    type("captionMono"),
    {
      flex: 1,
      backgroundColor: colors.bgCanvas,
      borderWidth: 1,
      borderColor: colors.borderHairline,
      borderRadius: radius.control,
      paddingHorizontal: spacing.md,
      minHeight: layout.touchTargetMin - 6,
      color: colors.textPrimary,
    },
  ];

  const renderPortAudit = () => {
    if (isScanningPorts) {
      return (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs }}>
          <ActivityIndicator size="small" color={colors.accentPrimary} />
          <Text style={[type("caption"), { color: colors.textMuted }]}>Probing ports in parallel…</Text>
        </View>
      );
    }

    return (
      <View style={{ gap: spacing.sm }}>
        {openPorts.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2 }}>
            {openPorts.map((port) => (
              <StatusBadge key={port} label={`${port} · ${PORT_NAMES[port] || "Open"}`} tone="success" />
            ))}
          </View>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 }}>
            <Shield size={icon.inline - 2} color={colors.statusSuccess} strokeWidth={icon.strokeWidth} />
            <Text style={[type("caption"), { color: colors.textMuted }]}>No scanned ports open</Text>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TextInput
            value={customPortInput}
            onChangeText={setCustomPortInput}
            placeholder="Custom ports e.g. 8096,9000"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
            style={inputStyle}
          />
          <TouchableOpacity
            onPress={handleProbeCustomPorts}
            accessibilityRole="button"
            style={{
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: colors.accentPrimary,
              borderRadius: radius.control,
              paddingHorizontal: spacing.md,
              minHeight: layout.touchTargetMin - 6,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type("label"), { color: colors.accentPrimary }]}>Probe</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <ScreenShell>
      {permissionGranted === false ? (
        <PermissionCard
          title="Precise location required"
          permissionName="ACCESS_FINE_LOCATION"
          rationale="Android restricts Wi-Fi scanning and BSSID access unless Precise Location is granted. All telemetry remains local."
          onGrant={requestPermission}
        />
      ) : null}

      <SegmentedControl<"wifi" | "lan">
        accessibilityLabel="Wi-Fi and LAN views"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { id: "wifi", label: "Wi-Fi analyzer" },
          { id: "lan", label: "LAN devices" },
        ]}
      />

      {activeTab === "wifi" ? (
        <View style={{ gap: spacing.lg }}>
          {connectedInfo?.ssid ? (
            <>
              <View style={cardStyle}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing.sm,
                  }}
                >
                  <Text style={[type("sectionTitle"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
                    {connectedInfo.ssid}
                  </Text>
                  {connectedInfo.level != null ? (
                    <StatusBadge
                      label={getWifiQuality(connectedInfo.level).label}
                      tone={getWifiQuality(connectedInfo.level).tone}
                    />
                  ) : null}
                </View>

                {connectedInfo.level != null ? (
                  <View style={{ gap: spacing.xs + 2 }}>
                    <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.xs }}>
                      <Text style={[type("metricHero"), { color: colors.textPrimary }]}>{connectedInfo.level}</Text>
                      <Text style={[type("label"), { color: colors.textSecondary }]}>dBm RSSI</Text>
                    </View>
                    <View
                      style={{
                        height: 6,
                        backgroundColor: colors.bgElevated,
                        borderRadius: radius.bar,
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          width: `${Math.max(0, Math.min(100, (connectedInfo.level + 100) * 1.66))}%`,
                          height: "100%",
                          backgroundColor:
                            connectedInfo.level >= -70
                              ? colors.statusSuccess
                              : connectedInfo.level >= -85
                                ? colors.statusWarning
                                : colors.statusDanger,
                        }}
                      />
                    </View>
                  </View>
                ) : null}

                {signalHistory.length > 2 ? (
                  <SignalGraph primary={signalHistory} primaryLabel="RSSI" unit="dBm" min={-100} max={-30} />
                ) : null}
              </View>

              <DeviceInfoCard
                title="Link details"
                sourceNote={connectedInfo.source ?? "Native API"}
                rows={[
                  { label: "BSSID", value: connectedInfo.bssid, mono: true },
                  { label: "Security", value: connectedSecurity?.label ?? null, unavailableReason: "Unknown" },
                  { label: "Standard", value: connectedInfo.wifiStandard ?? null, unavailableReason: "API 30+" },
                  { label: "Band", value: connectedInfo.bandLabel ?? null },
                  {
                    label: "Frequency",
                    value: connectedInfo.frequency !== null ? `${connectedInfo.frequency} MHz` : null,
                    mono: true,
                  },
                  {
                    label: "Link speed",
                    value: connectedInfo.linkSpeed !== null ? `${connectedInfo.linkSpeed} Mbps` : null,
                    mono: true,
                  },
                  {
                    label: "TX / RX speed",
                    value:
                      connectedInfo.txLinkSpeedMbps != null || connectedInfo.rxLinkSpeedMbps != null
                        ? `${connectedInfo.txLinkSpeedMbps ?? "—"} / ${connectedInfo.rxLinkSpeedMbps ?? "—"} Mbps`
                        : null,
                    unavailableReason: "API 29+",
                    mono: true,
                  },
                  ...(connectedInfo.bssid && resolveMacVendor(connectedInfo.bssid)
                    ? [{ label: "Vendor", value: resolveMacVendor(connectedInfo.bssid) }]
                    : []),
                ]}
              />
            </>
          ) : (
            <EmptyState
              title="Not connected to Wi-Fi"
              description="Connect to a Wi-Fi access point to inspect live link properties."
              iconNode={<Wifi size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
            />
          )}

          {scanResults.length > 0 ? (
            <View style={cardStyle}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: spacing.sm,
                }}
              >
                <SectionHeader title={`Channel spectrum (${channelInfo.band})`} />
                <StatusBadge label={`Best: Ch ${channelInfo.recommended}`} tone="success" />
              </View>
              <Text style={[type("caption"), { color: colors.textMuted }]}>
                RSSI-weighted congestion score (strong nearby APs weigh more than faint distant networks).
              </Text>
              <View
                style={{
                  backgroundColor: colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                  padding: spacing.sm,
                }}
              >
                <Svg width="100%" height={110} viewBox="0 0 320 110">
                  {channelInfo.channels.map((ch, idx) => {
                    const weight = channelInfo.weights[ch] || 0;
                    const slotW = 320 / channelInfo.channels.length;
                    const barW = Math.min(28, slotW * 0.62);
                    const barH = Math.max(4, (weight / maxChannelWeight) * 68);
                    const x = idx * slotW + (slotW - barW) / 2;
                    const y = 82 - barH;
                    const isBest = ch === channelInfo.recommended;
                    return (
                      <React.Fragment key={ch}>
                        <Rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx={3}
                          fill={
                            isBest
                              ? colors.statusSuccess
                              : weight > maxChannelWeight * 0.65
                                ? colors.statusDanger
                                : colors.accentPrimary
                          }
                          opacity={weight === 0 ? 0.25 : 0.9}
                        />
                        <SvgText
                          x={x + barW / 2}
                          y={100}
                          fill={isBest ? colors.statusSuccess : colors.textMuted}
                          fontSize={channelInfo.channels.length > 8 ? 8 : 11}
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {ch}
                        </SvgText>
                      </React.Fragment>
                    );
                  })}
                </Svg>
              </View>
            </View>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <SectionHeader
                  title={`Discovered networks (${scanResults.length})`}
                  meta={
                    lastScannedAt > 0
                      ? `${new Date(lastScannedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}${scanThrottled ? " · throttled" : ""}`
                      : undefined
                  }
                />
              </View>
              <TouchableOpacity
                onPress={handleManualWifiScan}
                disabled={isWifiScanning}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs + 2,
                  paddingHorizontal: spacing.md,
                  minHeight: 36,
                  backgroundColor: colors.bgSurface,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                }}
              >
                {isWifiScanning ? (
                  <ActivityIndicator size="small" color={colors.accentPrimary} />
                ) : (
                  <RefreshCw size={13} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
                )}
                <Text style={[type("label"), { color: colors.accentPrimary }]}>
                  {isWifiScanning ? "Scanning" : "Scan"}
                </Text>
              </TouchableOpacity>
            </View>

            {scanResults.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                {scanResults.map((item) => {
                  const sec = parseWifiSecurity(item.capabilities);
                  const vendor = resolveMacVendor(item.bssid);
                  const randomized = !vendor && isRandomizedMac(item.bssid);
                  const q = getWifiQuality(item.level);
                  return (
                    <View
                      key={item.bssid}
                      style={{
                        backgroundColor: colors.bgSurface,
                        borderWidth: 1,
                        borderColor: colors.borderHairline,
                        borderRadius: radius.card,
                        padding: spacing.md,
                        gap: spacing.xs + 2,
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
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: spacing.xs + 2,
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          {sec.isOpen ? (
                            <Unlock size={14} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
                          ) : (
                            <Lock size={14} color={colors.statusSuccess} strokeWidth={icon.strokeWidth} />
                          )}
                          <Text
                            style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]}
                            numberOfLines={1}
                          >
                            {item.ssid || "Hidden network"}
                          </Text>
                        </View>
                        <StatusBadge label={`${item.level} dBm`} tone={q.tone} />
                      </View>

                      <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
                        {`${item.bssid}${vendor ? ` · ${vendor}` : randomized ? " · Private MAC" : ""}`}
                      </Text>

                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2 }}>
                        <StatusBadge
                          label={`Ch ${item.channel}${item.channelWidthMhz ? ` (${item.channelWidthMhz}MHz)` : ""}`}
                          tone="accent"
                        />
                        <StatusBadge label={item.wifiStandard} tone="neutral" />
                        <StatusBadge label={sec.label} tone={sec.isWeak ? "danger" : "success"} />
                        <StatusBadge label={`${item.frequency} MHz`} tone="neutral" />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyState
                title="No networks cached"
                description="Tap Scan above to search for nearby Wi-Fi access points."
                iconNode={<Wifi size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
              />
            )}
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.lg }}>
          <View style={cardStyle}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
              }}
            >
              <View style={{ gap: 2 }}>
                <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Local network discovery</Text>
                {subnetCidr ? (
                  <Text style={[type("captionMono"), { color: colors.textMuted }]}>{`Subnet: ${subnetCidr}`}</Text>
                ) : null}
              </View>
              {isLanScanning ? <StatusBadge label={`${Math.round(lanProgress * 100)}%`} tone="accent" /> : null}
            </View>

            {isLanScanning ? (
              <View
                style={{
                  height: 6,
                  backgroundColor: colors.bgElevated,
                  borderRadius: radius.bar,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{ width: `${lanProgress * 100}%`, height: "100%", backgroundColor: colors.accentPrimary }}
                />
              </View>
            ) : null}

            <TouchableOpacity
              onPress={handleStartLanScan}
              accessibilityRole="button"
              style={{
                minHeight: layout.touchTargetMin,
                backgroundColor: isLanScanning ? colors.bgCanvas : colors.accentPrimary,
                borderWidth: isLanScanning ? 1 : 0,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: spacing.sm,
              }}
            >
              <Network
                size={icon.inline}
                color={isLanScanning ? colors.textPrimary : colors.textOnAccent}
                strokeWidth={icon.strokeWidth}
              />
              <Text style={[type("label"), { color: isLanScanning ? colors.textPrimary : colors.textOnAccent }]}>
                {isLanScanning ? "Cancel scan" : "Start LAN discovery"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Power size={icon.inline} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
            <TextInput
              value={wolMac}
              onChangeText={setWolMac}
              placeholder="Wake-on-LAN MAC (AA:BB:CC:DD:EE:FF)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              style={inputStyle}
            />
            <TouchableOpacity
              onPress={() => {
                if (!wolMac.trim()) {
                  Alert.alert("MAC required", "Enter target MAC address to send a magic packet.");
                  return;
                }
                handleWakeOnLan(wolMac);
              }}
              accessibilityRole="button"
              style={{
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
                paddingHorizontal: spacing.md,
                minHeight: layout.touchTargetMin - 6,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("label"), { color: colors.accentPrimary }]}>Wake</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title={`Active devices (${lanDevices.length})`} meta="Tap a host to audit 30 ports" />
            {lanDevices.length > 0 ? (
              lanDevices.map((item) => {
                const isSelected = selectedIp === item.ip;
                return (
                  <TouchableOpacity
                    key={item.ip}
                    onPress={() => handleDevicePress(item.ip)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    style={{
                      backgroundColor: colors.bgSurface,
                      borderWidth: 1,
                      borderColor: isSelected ? colors.accentPrimary : colors.borderHairline,
                      borderRadius: radius.card,
                      padding: spacing.md,
                      gap: spacing.sm,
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
                      <View
                        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flex: 1, minWidth: 0 }}
                      >
                        {getDeviceIcon(item.hostname, colors.textSecondary, icon.strokeWidth)}
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={[type("monoValue"), { color: colors.textPrimary }]} numberOfLines={1}>
                            {item.ip}
                          </Text>
                          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                            {item.hostname || "Unknown host"}
                          </Text>
                        </View>
                      </View>
                      <Text style={[type("captionMono"), { color: colors.accentPrimary }]}>
                        {`${item.ping.toFixed(1)} ms`}
                      </Text>
                    </View>

                    {isSelected ? (
                      <View
                        style={{
                          paddingTop: spacing.sm,
                          borderTopWidth: 1,
                          borderTopColor: colors.borderHairline,
                          gap: spacing.xs + 2,
                        }}
                      >
                        <Text style={[type("caption"), { color: colors.textSecondary }]}>
                          Port audit (30 common services)
                        </Text>
                        {renderPortAudit()}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyState
                title="No devices discovered"
                description="Tap Start LAN discovery to sweep the active subnet and inspect open ports."
                iconNode={<Globe size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
              />
            )}
          </View>
        </View>
      )}
    </ScreenShell>
  );
}
