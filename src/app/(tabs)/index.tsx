import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Animated, RefreshControl, Alert, Share } from "react-native";
import { Link } from "expo-router";
import * as Device from "expo-device";
import {
  Shield,
  Radio,
  Gauge,
  AlertTriangle,
  Network,
  Sliders,
  Cpu,
  ChevronDown,
  ChevronUp,
  Copy,
  Share2,
  ArrowDown,
  ArrowUp,
  Wrench,
} from "lucide-react-native";
import Svg, { Polyline } from "react-native-svg";

import { copyToClipboard, launchRadioInfoStatus, launchMobileNetworkSettings } from "../../../modules/network-intent";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { WifiLinkCard } from "../../features/dashboard/components/WifiLinkCard";
import { CellularLinkCard } from "../../features/dashboard/components/CellularLinkCard";
import { evaluateLinkHealth, formatRate } from "../../utils/networkMath";
import pkg from "../../../package.json";

export default function DashboardScreen() {
  const {
    settings,
    permissionGranted,
    cellDetails,
    neighborCells,
    netDetails,
    wifiDetails,
    isRefreshing,
    pingLatency,
    pingHistory,
    throughput,
    selectedSimIndex,
    setSelectedSimIndex,
    isSystemExpanded,
    setIsSystemExpanded,
    isNeighborsExpanded,
    setIsNeighborsExpanded,
    fadeAnims,
    slideAnims,
    handleRefresh,
    requestPermission,
  } = useDashboardViewModel();

  const isWifiConnected = wifiDetails?.ssid != null;
  const activeSim = cellDetails && cellDetails.length > 0 ? cellDetails[selectedSimIndex] || cellDetails[0] : null;
  const activeTransport: "wifi" | "cellular" | "other" = isWifiConnected ? "wifi" : activeSim ? "cellular" : "other";

  const overallHealth = evaluateLinkHealth({
    activeTransport,
    wifiRssi: wifiDetails?.level ?? null,
    cellularRsrp: activeSim?.rsrp ?? null,
    latencyMs: pingLatency,
  });

  const handleCopy = (label: string, value: string) => {
    if (copyToClipboard(value)) {
      Alert.alert("Copied", `${label}: ${value}`);
    }
  };

  const handleShareSnapshot = async () => {
    const lines = [
      "=== NetPilot Diagnostic Snapshot ===",
      `Timestamp: ${new Date().toISOString()}`,
      `Transport: ${netDetails?.activeTransport || activeTransport}`,
      `Ping (${settings.customPingTarget}): ${pingLatency !== null ? `${pingLatency} ms` : "—"}`,
      isWifiConnected
        ? `Wi-Fi: ${wifiDetails?.ssid} | ${wifiDetails?.level} dBm | ${wifiDetails?.frequency} MHz | ${wifiDetails?.linkSpeed} Mbps`
        : "Wi-Fi: Disconnected",
      activeSim
        ? `Cellular: ${activeSim.carrier} (${activeSim.networkType}) | RSRP ${activeSim.rsrp ?? "—"} dBm | Band ${activeSim.band ?? "—"} | PCI ${activeSim.pci ?? "—"}`
        : "Cellular: Unavailable",
      `IPv4: ${netDetails?.ipAddress || "—"}${netDetails?.subnetPrefix != null ? `/${netDetails.subnetPrefix}` : ""}`,
      `Gateway: ${netDetails?.gateway || "—"}`,
      `DNS: ${netDetails?.dns || "—"}`,
      `VPN: ${netDetails?.vpnActive ? "Active" : "Inactive"}`,
    ];
    try {
      await Share.share({ title: "NetPilot Diagnostic Snapshot", message: lines.join("\n") });
    } catch {
      Alert.alert("Share Failed", "Could not share diagnostic snapshot.");
    }
  };

  const handleForceBand = () => {
    const status = launchRadioInfoStatus();
    if (status === "dialer_fallback") {
      Alert.alert(
        "Dialer Opened",
        "Your OEM blocked direct RadioInfo access. Complete *#*#4636#*#* in the dialer if supported."
      );
    } else if (status === "failed") {
      Alert.alert("Unavailable", "Direct radio testing menu is restricted on this device.", [
        { text: "Cancel", style: "cancel" },
        { text: "Open Mobile Settings", onPress: () => launchMobileNetworkSettings() },
      ]);
    }
  };

  const renderCompactRow = (label: string, value: string | null | undefined, copyValue?: string) => (
    <TouchableOpacity
      disabled={!value}
      onPress={() => value && handleCopy(label, copyValue ?? value)}
      className="flex-row justify-between items-center py-2 border-b border-slate-800/40"
    >
      <Text className="text-slate-400 text-xs">{label}</Text>
      <View className="flex-row items-center gap-1.5 max-w-[68%]">
        <Text className="text-slate-200 font-mono text-xs text-right" numberOfLines={1}>
          {value || "—"}
        </Text>
        {!!value && <Copy size={10} color="#475569" />}
      </View>
    </TouchableOpacity>
  );

  const ipv4Display = netDetails?.ipAddress
    ? `${netDetails.ipAddress}${netDetails.subnetPrefix != null ? `/${netDetails.subnetPrefix}` : ""}`
    : null;

  return (
    <View style={{ flex: 1 }} className="flex-1">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 14, paddingBottom: 28 }}
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#0ea5e9"
            colors={["#0ea5e9"]}
            progressBackgroundColor="#0f172a"
          />
        }
      >
        {permissionGranted === false && (
          <Animated.View
            style={{ transform: [{ translateY: slideAnims[0] }], opacity: fadeAnims[0], gap: 10 }}
            className="bg-slate-900 border border-amber-500/35 rounded-2xl p-4 mb-3.5"
          >
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={16} color="#f59e0b" />
              <Text className="text-xs font-bold text-amber-200">Precise Location & Phone Access Required</Text>
            </View>
            <TouchableOpacity
              onPress={requestPermission}
              className="bg-amber-500 py-2 rounded-xl items-center active:bg-amber-600"
            >
              <Text className="text-slate-950 font-black text-[11px] uppercase tracking-wider">Grant Permissions</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Primary Active Link */}
        {isWifiConnected && wifiDetails ? (
          <WifiLinkCard
            wifiDetails={wifiDetails}
            overallHealth={overallHealth}
            fadeAnim={fadeAnims[0]}
            slideAnim={slideAnims[0]}
            onCopy={handleCopy}
          />
        ) : cellDetails && cellDetails.length > 0 ? (
          <CellularLinkCard
            cellDetails={cellDetails}
            neighborCells={neighborCells}
            selectedSimIndex={selectedSimIndex}
            setSelectedSimIndex={setSelectedSimIndex}
            overallHealth={overallHealth}
            fadeAnim={fadeAnims[0]}
            slideAnim={slideAnims[0]}
            isNeighborsExpanded={isNeighborsExpanded}
            setIsNeighborsExpanded={setIsNeighborsExpanded}
            onCopy={handleCopy}
          />
        ) : (
          <Animated.View
            style={{ transform: [{ translateY: slideAnims[0] }], opacity: fadeAnims[0] }}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-4 mb-3.5"
          >
            <View className="flex-row items-center gap-2">
              <Radio size={16} color="#0ea5e9" />
              <Text className="text-sm font-bold text-slate-100">No Active Link</Text>
            </View>
            <Text className="text-slate-400 text-xs mt-1">Connect to Wi-Fi or enable mobile data.</Text>
          </Animated.View>
        )}

        {/* Compact Cellular Card while on Wi-Fi */}
        {isWifiConnected && cellDetails && cellDetails.length > 0 && (
          <CellularLinkCard
            cellDetails={cellDetails}
            neighborCells={neighborCells}
            selectedSimIndex={selectedSimIndex}
            setSelectedSimIndex={setSelectedSimIndex}
            overallHealth={null}
            fadeAnim={fadeAnims[1]}
            slideAnim={slideAnims[1]}
            isNeighborsExpanded={isNeighborsExpanded}
            setIsNeighborsExpanded={setIsNeighborsExpanded}
            onCopy={handleCopy}
            compact
          />
        )}

        {/* Combined Live Telemetry Bar (Rx / Tx / Ping + Sparkline) */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[2] }], opacity: fadeAnims[2] }}
          className="bg-slate-900 border border-slate-800 rounded-2xl px-3.5 py-3 mb-3.5 flex-row items-center justify-between"
        >
          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <ArrowDown size={11} color="#0ea5e9" />
              <Text className="text-[9px] font-bold text-slate-500 uppercase">Rx</Text>
            </View>
            <Text className="text-slate-100 font-mono font-bold text-[11px] mt-0.5">
              {formatRate(throughput.rxBps)}
            </Text>
          </View>

          <View className="w-[1px] h-7 bg-slate-800 mx-2" />

          <View className="flex-1">
            <View className="flex-row items-center gap-1">
              <ArrowUp size={11} color="#ec4899" />
              <Text className="text-[9px] font-bold text-slate-500 uppercase">Tx</Text>
            </View>
            <Text className="text-slate-100 font-mono font-bold text-[11px] mt-0.5">
              {formatRate(throughput.txBps)}
            </Text>
          </View>

          <View className="w-[1px] h-7 bg-slate-800 mx-2" />

          <View className="flex-[1.15] items-end">
            <View className="flex-row items-center gap-1.5">
              {pingHistory.length >= 2 && (
                <Svg width="40" height="14" viewBox="0 0 40 14">
                  <Polyline
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pingHistory
                      .map((val, idx) => {
                        const max = Math.max(...pingHistory, 60);
                        const min = Math.min(...pingHistory, 5);
                        const range = max - min || 1;
                        const x = (idx / (pingHistory.length - 1)) * 40;
                        const y = 13 - ((val - min) / range) * 11;
                        return `${x},${y}`;
                      })
                      .join(" ")}
                  />
                </Svg>
              )}
              <Text className="text-[9px] font-bold text-slate-500 uppercase">Ping</Text>
            </View>
            <Text
              className={`font-mono font-bold text-[11px] mt-0.5 ${pingLatency !== null ? "text-sky-400" : "text-slate-400"}`}
            >
              {pingLatency !== null ? `${pingLatency.toFixed(0)} ms` : "—"}
            </Text>
          </View>
        </Animated.View>

        {/* Compact Quick Action Pills */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[3] }], opacity: fadeAnims[3] }}
          className="flex-row gap-2 mb-3.5"
        >
          <TouchableOpacity
            onPress={() => {
              if (!launchMobileNetworkSettings()) Alert.alert("Error", "Could not open settings.");
            }}
            className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-xl py-2.5 items-center justify-center gap-1"
          >
            <Sliders size={14} color="#0ea5e9" />
            <Text className="text-[9px] font-bold text-slate-200 uppercase">Mobile</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleForceBand}
            className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-xl py-2.5 items-center justify-center gap-1"
          >
            <Gauge size={14} color="#818cf8" />
            <Text className="text-[9px] font-bold text-slate-200 uppercase">Radio</Text>
          </TouchableOpacity>

          <Link href="/tools" asChild>
            <TouchableOpacity className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-xl py-2.5 items-center justify-center gap-1">
              <Wrench size={14} color="#38bdf8" />
              <Text className="text-[9px] font-bold text-slate-200 uppercase">Tools</Text>
            </TouchableOpacity>
          </Link>

          <TouchableOpacity
            onPress={handleShareSnapshot}
            className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-xl py-2.5 items-center justify-center gap-1"
          >
            <Share2 size={14} color="#10b981" />
            <Text className="text-[9px] font-bold text-slate-200 uppercase">Report</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Compact IP Diagnostics */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[4] }], opacity: fadeAnims[4] }}
          className="bg-slate-900 border border-slate-800 rounded-3xl px-4 py-3.5 mb-3.5"
        >
          <View className="flex-row justify-between items-center mb-1.5">
            <View className="flex-row items-center gap-2">
              <Network size={15} color="#818cf8" />
              <Text className="text-sm font-bold text-slate-100">IP Diagnostics</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              {netDetails?.vpnActive && (
                <View className="flex-row items-center gap-1 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                  <Shield size={10} color="#10b981" />
                  <Text className="text-[9px] font-bold text-emerald-400">VPN</Text>
                </View>
              )}
              <View
                className={`px-2 py-0.5 rounded-full border ${
                  netDetails?.ipAddress
                    ? "bg-emerald-500/10 border-emerald-500/20"
                    : "bg-rose-500/10 border-rose-500/20"
                }`}
              >
                <Text
                  className={`text-[9px] font-bold ${netDetails?.ipAddress ? "text-emerald-400" : "text-rose-400"}`}
                >
                  {netDetails?.ipAddress ? (netDetails.isMetered ? "METERED" : "ONLINE") : "OFFLINE"}
                </Text>
              </View>
            </View>
          </View>

          {renderCompactRow("IPv4 / CIDR", ipv4Display, netDetails?.ipAddress ?? undefined)}
          {renderCompactRow("Gateway", netDetails?.gateway)}
          {renderCompactRow("DNS", netDetails?.dns)}
          {!!netDetails?.ipv6Address && renderCompactRow("IPv6", netDetails.ipv6Address)}
          <View className="flex-row justify-between items-center pt-2">
            <Text className="text-slate-400 text-xs">Interface</Text>
            <Text className="text-slate-300 font-mono text-xs">{netDetails?.interfaceName || "—"}</Text>
          </View>
        </Animated.View>

        {/* Compact Collapsible Hardware Info */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[5] }], opacity: fadeAnims[5] }}
          className="bg-slate-900/70 border border-slate-800/70 rounded-2xl overflow-hidden"
        >
          <TouchableOpacity
            onPress={() => setIsSystemExpanded(!isSystemExpanded)}
            className="px-4 py-3 flex-row justify-between items-center"
          >
            <View className="flex-row items-center gap-2">
              <Cpu size={15} color="#a78bfa" />
              <Text className="text-xs font-bold text-slate-200">
                {Device.modelName || "Device"} • {netDetails?.supportedAbi || "Hardware"}
              </Text>
            </View>
            {isSystemExpanded ? <ChevronUp size={15} color="#64748b" /> : <ChevronDown size={15} color="#64748b" />}
          </TouchableOpacity>

          {isSystemExpanded && (
            <View className="px-4 pb-3.5 pt-2.5 border-t border-slate-800/50 flex-row flex-wrap" style={{ rowGap: 10 }}>
              <View className="w-1/2 pr-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">Brand / Model</Text>
                <Text className="text-xs text-slate-200 font-semibold" numberOfLines={1}>
                  {Device.brand || Device.manufacturer || "—"} {Device.modelName || ""}
                </Text>
              </View>
              <View className="w-1/2 pl-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">OS & API</Text>
                <Text className="text-xs text-slate-200 font-semibold" numberOfLines={1}>
                  {Device.osName || "Android"} {Device.osVersion || ""}
                  {Device.platformApiLevel ? ` (API ${Device.platformApiLevel})` : ""}
                </Text>
              </View>
              <View className="w-1/2 pr-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">Build ID</Text>
                <Text className="text-xs text-slate-200 font-mono" numberOfLines={1}>
                  {Device.osBuildId || "—"}
                </Text>
              </View>
              <View className="w-1/2 pl-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">RAM / ABI</Text>
                <Text className="text-xs text-slate-200 font-mono">
                  {Device.totalMemory ? `${(Device.totalMemory / 1024 / 1024 / 1024).toFixed(1)} GB` : "—"}
                  {netDetails?.supportedAbi ? ` • ${netDetails.supportedAbi}` : ""}
                </Text>
              </View>
              <View className="w-1/2 pr-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">Device Type</Text>
                <Text className="text-xs text-slate-200 font-semibold">
                  {Device.isDevice ? "Physical" : "Emulator"}
                  {Device.deviceYearClass ? ` (${Device.deviceYearClass})` : ""}
                </Text>
              </View>
              <View className="w-1/2 pl-2">
                <Text className="text-[9px] text-slate-500 uppercase font-bold">App Version</Text>
                <Text className="text-xs text-sky-400 font-mono font-bold">v{pkg.version}</Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}
