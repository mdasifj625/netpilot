import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Animated, RefreshControl, Alert, Share } from "react-native";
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
} from "lucide-react-native";
import Svg, { Polyline } from "react-native-svg";

import { copyToClipboard, launchRadioInfoStatus, launchMobileNetworkSettings } from "../../../modules/network-intent";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { WifiLinkCard } from "../../features/dashboard/components/WifiLinkCard";
import { CellularLinkCard } from "../../features/dashboard/components/CellularLinkCard";
import { evaluateLinkHealth, formatBytes, getSubnetMask } from "../../utils/networkMath";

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
      Alert.alert("Copied", `${label} copied: ${value}`);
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
      `IPv4: ${netDetails?.ipAddress || "—"} (/${netDetails?.subnetPrefix ?? "—"})`,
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
        "Your OEM blocked direct RadioInfo access. Tap call/finish entering *#*#4636#*#* in the dialer if supported by your device."
      );
    } else if (status === "failed") {
      Alert.alert("Unavailable", "Direct radio testing menu is restricted on this device.", [
        { text: "Cancel", style: "cancel" },
        { text: "Open Mobile Settings", onPress: () => launchMobileNetworkSettings() },
      ]);
    }
  };

  const renderCopyRow = (label: string, value: string | null | undefined, mono = true, small = false) => (
    <TouchableOpacity
      disabled={!value}
      onPress={() => value && handleCopy(label, value)}
      className="flex-row justify-between items-start border-b border-slate-800/40 pb-2.5"
    >
      <Text className="text-slate-400 text-sm mr-4">{label}</Text>
      <View className="flex-row items-center gap-1.5 flex-shrink-1">
        <Text
          className={`text-slate-200 ${mono ? "font-mono" : "font-bold"} ${small ? "text-xs" : "text-sm"} text-right`}
        >
          {value || "—"}
        </Text>
        {!!value && <Copy size={11} color="#475569" />}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }} className="flex-1">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 32 }}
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
            style={{ transform: [{ translateY: slideAnims[0] }], opacity: fadeAnims[0], gap: 12 }}
            className="bg-slate-900 border border-amber-500/35 rounded-3xl p-5 mb-5 shadow-lg"
          >
            <View className="flex-row items-center gap-2.5">
              <AlertTriangle size={20} color="#f59e0b" />
              <Text className="text-sm font-bold text-amber-200">Precise Location & Phone Access</Text>
            </View>
            <Text className="text-slate-400 text-xs leading-relaxed">
              Android requires Precise Location and Phone State permissions to read active Wi-Fi bands and cell tower
              telemetry. All readings stay strictly on-device.
            </Text>
            <TouchableOpacity
              onPress={requestPermission}
              className="bg-amber-500 py-2.5 rounded-xl items-center justify-center active:bg-amber-600 mt-1"
            >
              <Text className="text-slate-950 font-black text-xs uppercase tracking-wider">Grant Permissions</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Primary Active Link Card */}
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
            className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-5 shadow-lg"
          >
            <View className="flex-row items-center gap-2 mb-2">
              <Radio size={20} color="#0ea5e9" />
              <Text className="text-lg font-bold text-slate-100">No Active Link</Text>
            </View>
            <Text className="text-slate-400 text-xs">Connect to Wi-Fi or enable cellular data to view telemetry.</Text>
          </Animated.View>
        )}

        {/* Secondary Compact Cellular Card when connected to Wi-Fi */}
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

        {/* Live Device Throughput Strip */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[2] }], opacity: fadeAnims[2] }}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-5 flex-row justify-between items-center"
        >
          <View className="flex-1 flex-row items-center gap-2.5">
            <View className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <ArrowDown size={15} color="#0ea5e9" />
            </View>
            <View>
              <Text className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Rx Rate</Text>
              <Text className="text-slate-100 font-mono font-bold text-xs">{formatBytes(throughput.rxBps)}/s</Text>
            </View>
          </View>
          <View className="w-[1px] h-8 bg-slate-800 mx-2" />
          <View className="flex-1 flex-row items-center justify-end gap-2.5">
            <View className="items-end">
              <Text className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Tx Rate</Text>
              <Text className="text-slate-100 font-mono font-bold text-xs">{formatBytes(throughput.txBps)}/s</Text>
            </View>
            <View className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20">
              <ArrowUp size={15} color="#ec4899" />
            </View>
          </View>
        </Animated.View>

        {/* Quick Controls */}
        <Animated.View style={{ transform: [{ translateY: slideAnims[3] }], opacity: fadeAnims[3] }} className="mb-5">
          <Text className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 px-1">
            Quick Controls
          </Text>
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={() => {
                if (!launchMobileNetworkSettings()) Alert.alert("Error", "Could not open settings.");
              }}
              className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-2xl p-3.5 items-center justify-center shadow-md"
            >
              <Sliders size={18} color="#0ea5e9" />
              <Text className="text-[10px] font-bold text-slate-300 mt-1.5 text-center uppercase">Mobile Net</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleForceBand}
              className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-2xl p-3.5 items-center justify-center shadow-md"
            >
              <Gauge size={18} color="#818cf8" />
              <Text className="text-[10px] font-bold text-slate-300 mt-1.5 text-center uppercase">Radio Info</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShareSnapshot}
              className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-2xl p-3.5 items-center justify-center shadow-md"
            >
              <Share2 size={18} color="#10b981" />
              <Text className="text-[10px] font-bold text-slate-300 mt-1.5 text-center uppercase">Report</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* IP Diagnostics */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[4] }], opacity: fadeAnims[4] }}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-5 shadow-lg"
        >
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-2">
              <Network size={20} color="#818cf8" />
              <Text className="text-lg font-bold text-slate-100">IP Diagnostics</Text>
            </View>
            <View
              className={`px-3 py-1 rounded-full border ${netDetails?.ipAddress ? "bg-emerald-500/10 border-emerald-500/20" : "bg-rose-500/10 border-rose-500/20"}`}
            >
              <Text className={`text-xs font-bold ${netDetails?.ipAddress ? "text-emerald-400" : "text-rose-400"}`}>
                {netDetails?.ipAddress ? (netDetails.isMetered ? "METERED" : "CONNECTED") : "DISCONNECTED"}
              </Text>
            </View>
          </View>
          <View style={{ gap: 14 }}>
            {renderCopyRow("Local IPv4", netDetails?.ipAddress)}
            {renderCopyRow(
              "Subnet Mask",
              netDetails?.subnetPrefix != null
                ? `${getSubnetMask(netDetails.subnetPrefix)} (/${netDetails.subnetPrefix})`
                : null
            )}
            {renderCopyRow("IPv6 Address", netDetails?.ipv6Address, true, true)}
            {renderCopyRow("Gateway", netDetails?.gateway)}
            {renderCopyRow("DNS Servers", netDetails?.dns)}
            {renderCopyRow("Interface", netDetails?.interfaceName)}

            <View className="flex-row justify-between items-start border-b border-slate-800/40 pb-2.5">
              <View className="flex-1">
                <Text className="text-slate-400 text-sm">Ping Latency</Text>
                <Text className="text-[10px] text-slate-500 mt-0.5">{settings.customPingTarget || "1.1.1.1"}</Text>
              </View>
              <View className="flex-row items-center gap-3">
                {pingHistory.length >= 2 && (
                  <View className="bg-slate-950/40 border border-slate-800/45 px-1.5 py-1 rounded-xl">
                    <Svg width="80" height="20" viewBox="0 0 80 20">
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
                            const x = (idx / (pingHistory.length - 1)) * 80;
                            const y = 20 - ((val - min) / range) * 16 - 2;
                            return `${x},${y}`;
                          })
                          .join(" ")}
                      />
                    </Svg>
                  </View>
                )}
                <Text
                  className={`font-mono text-sm font-bold ${pingLatency !== null ? "text-sky-400" : "text-slate-400"}`}
                >
                  {pingLatency !== null ? `${pingLatency.toFixed(1)} ms` : "—"}
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between items-center">
              <Text className="text-slate-400 text-sm">VPN Tunnel</Text>
              <View className="flex-row items-center gap-1.5">
                <Shield size={14} color={netDetails?.vpnActive ? "#10b981" : "#64748b"} />
                <Text className={`font-bold text-sm ${netDetails?.vpnActive ? "text-emerald-400" : "text-slate-400"}`}>
                  {netDetails?.vpnActive ? "Active" : "Inactive"}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* System Hardware */}
        <Animated.View
          style={{ transform: [{ translateY: slideAnims[5] }], opacity: fadeAnims[5] }}
          className="bg-slate-900/60 border border-slate-800/60 rounded-3xl mb-5 overflow-hidden"
        >
          <TouchableOpacity
            onPress={() => setIsSystemExpanded(!isSystemExpanded)}
            className="p-5 flex-row justify-between items-center bg-slate-900"
          >
            <View className="flex-row items-center gap-2">
              <Cpu size={18} color="#a78bfa" />
              <Text className="text-sm font-bold text-slate-200">Device Hardware Info</Text>
            </View>
            {isSystemExpanded ? <ChevronUp size={18} color="#64748b" /> : <ChevronDown size={18} color="#64748b" />}
          </TouchableOpacity>

          {isSystemExpanded && (
            <View className="p-5 pt-2 border-t border-slate-800/40" style={{ gap: 14 }}>
              {renderCopyRow("Manufacturer", Device.manufacturer || "Unknown", false)}
              {renderCopyRow("Device Model", Device.modelName || "Unknown", false)}
              {renderCopyRow("Board / Design", Device.designName || "Unknown", false)}
              {renderCopyRow(
                "Hardware Year",
                Device.deviceYearClass ? String(Device.deviceYearClass) : "Unknown",
                false
              )}
              {renderCopyRow(
                "Total RAM",
                Device.totalMemory ? `${(Device.totalMemory / 1024 / 1024 / 1024).toFixed(1)} GB` : "Unknown"
              )}
              {renderCopyRow(
                "OS / Build",
                `${Device.osName || "Android"} ${Device.osVersion || ""} (${Device.osBuildId || "Unknown"})`,
                false
              )}
              {renderCopyRow("ABI Architecture", netDetails?.supportedAbi || "Unknown", true, true)}
              <View className="flex-row justify-between items-start">
                <Text className="text-slate-400 text-sm mr-4">Environment</Text>
                <Text className="text-slate-200 font-bold text-sm text-right flex-shrink-1">
                  {Device.isDevice ? "Physical Device" : "Emulator"}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}
