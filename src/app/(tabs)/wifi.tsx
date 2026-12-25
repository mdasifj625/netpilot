import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, TextInput, Alert } from "react-native";
import Svg, { Polyline, Rect, Text as SvgText } from "react-native-svg";
import {
  Wifi,
  Network,
  RefreshCw,
  Sliders,
  Cpu,
  Globe,
  Signal,
  CheckCircle,
  Laptop,
  Smartphone,
  Router,
  Server,
  Tablet,
  Tv,
  AlertTriangle,
  Lock,
  Unlock,
  Shield,
  ShieldAlert,
  Power,
} from "lucide-react-native";
import { isRandomizedMac, resolveMacVendor } from "../../utils/macVendors";
import { parseWifiSecurity } from "../../utils/networkMath";
import { useWifiViewModel } from "../../features/wifi/useWifiViewModel";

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

const getDeviceIcon = (hostname: string | null) => {
  if (!hostname) return <Cpu size={16} color="#818cf8" />;
  const host = hostname.toLowerCase();
  if (host.includes("gateway") || host.includes("router") || host.includes("modem") || host.includes("ap")) {
    return <Router size={16} color="#0ea5e9" />;
  }
  if (
    host.includes("iphone") ||
    host.includes("phone") ||
    host.includes("android") ||
    host.includes("galaxy") ||
    host.includes("pixel")
  ) {
    return <Smartphone size={16} color="#34d399" />;
  }
  if (host.includes("ipad") || host.includes("tablet")) return <Tablet size={16} color="#a78bfa" />;
  if (host.includes("tv") || host.includes("cast") || host.includes("player")) return <Tv size={16} color="#f472b6" />;
  if (
    host.includes("macbook") ||
    host.includes("pc") ||
    host.includes("desktop") ||
    host.includes("laptop") ||
    host.includes("win")
  ) {
    return <Laptop size={16} color="#38bdf8" />;
  }
  if (host.includes("nas") || host.includes("server") || host.includes("cloud")) {
    return <Server size={16} color="#fbbf24" />;
  }
  return <Cpu size={16} color="#818cf8" />;
};

export default function WifiScreen() {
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

  const renderPortAudit = () => {
    if (isScanningPorts) {
      return (
        <View className="flex-row items-center gap-2 my-2">
          <ActivityIndicator size="small" color="#0ea5e9" />
          <Text className="text-slate-500 text-[10px]">Probing ports in parallel...</Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {openPorts.length > 0 ? (
          <View className="flex-row flex-wrap gap-2 mt-1">
            {openPorts.map((port) => (
              <View
                key={port}
                className="px-3 py-1.5 rounded-xl border flex-row items-center gap-1.5 bg-emerald-500/10 border-emerald-500/25"
              >
                <View className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <Text className="font-bold text-[9px] uppercase tracking-wider text-emerald-400">
                  {port} • {PORT_NAMES[port] || "Open"}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 items-center mt-1 flex-row justify-center gap-2">
            <Shield size={14} color="#10b981" />
            <Text className="text-slate-400 font-semibold text-[10px]">No scanned ports open</Text>
          </View>
        )}

        <View className="flex-row gap-2 pt-1">
          <TextInput
            value={customPortInput}
            onChangeText={setCustomPortInput}
            placeholder="Custom ports e.g. 8096,9000"
            placeholderTextColor="#475569"
            keyboardType="numbers-and-punctuation"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-200 font-mono text-[10px]"
          />
          <TouchableOpacity
            onPress={handleProbeCustomPorts}
            className="bg-sky-500/20 border border-sky-500/40 px-3 rounded-xl items-center justify-center"
          >
            <Text className="text-sky-400 font-bold text-[10px] uppercase">Probe</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const connectedAp = connectedInfo?.bssid ? scanResults.find((r) => r.bssid === connectedInfo.bssid) : undefined;
  const connectedSecurity = connectedAp ? parseWifiSecurity(connectedAp.capabilities) : null;
  const maxChannelWeight = Math.max(1, ...channelInfo.channels.map((ch) => channelInfo.weights[ch] || 0));

  return (
    <View style={{ flex: 1, backgroundColor: "transparent" }} className="flex-1">
      <View style={{ flex: 1 }}>
        {permissionGranted === false && (
          <View
            className="bg-slate-900 border border-amber-500/35 rounded-3xl p-5 mx-4 mt-5 shadow-lg"
            style={{ gap: 12 }}
          >
            <View className="flex-row items-center gap-2.5">
              <AlertTriangle size={20} color="#f59e0b" />
              <Text className="text-sm font-bold text-amber-200">Precise Location Required</Text>
            </View>
            <Text className="text-slate-400 text-xs leading-relaxed">
              Android restricts Wi-Fi scanning and BSSID access unless Precise Location is granted. Your data stays 100%
              local.
            </Text>
            <TouchableOpacity
              onPress={requestPermission}
              className="bg-amber-500 py-2.5 rounded-xl items-center justify-center active:bg-amber-600 mt-1"
            >
              <Text className="text-slate-950 font-black text-xs uppercase tracking-wider">Enable Location Access</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Sub Tabs Toggle */}
        <View
          className={`flex-row mx-4 bg-slate-900 border border-slate-800 rounded-xl p-1 ${permissionGranted === false ? "mt-4" : "mt-5"}`}
        >
          <TouchableOpacity
            onPress={() => setActiveTab("wifi")}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-lg gap-2 ${activeTab === "wifi" ? "bg-sky-500" : "bg-transparent"}`}
          >
            <Wifi size={16} color={activeTab === "wifi" ? "#ffffff" : "#94a3b8"} />
            <Text className={`font-bold text-xs ${activeTab === "wifi" ? "text-white" : "text-slate-400"}`}>
              WiFi Analyzer
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("lan")}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-lg gap-2 ${activeTab === "lan" ? "bg-sky-500" : "bg-transparent"}`}
          >
            <Network size={16} color={activeTab === "lan" ? "#ffffff" : "#94a3b8"} />
            <Text className={`font-bold text-xs ${activeTab === "lan" ? "text-white" : "text-slate-400"}`}>
              LAN Devices
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "wifi" ? (
          <ScrollView className="flex-1 px-4 mt-4" contentContainerStyle={{ paddingBottom: 28, gap: 18 }}>
            {/* Connected Wifi Card */}
            {connectedInfo?.ssid ? (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg">
                <View className="flex-row justify-between items-center mb-4 border-b border-slate-800/50 pb-3">
                  <View className="flex-row items-center gap-2.5">
                    <CheckCircle size={18} color="#10b981" />
                    <Text className="text-sm font-black text-slate-100">Connected Wi-Fi</Text>
                  </View>
                  <Text className="text-slate-400 font-mono text-xs">{connectedInfo.bssid}</Text>
                </View>

                {connectedInfo.level != null && (
                  <View className="mb-4 bg-slate-950/40 border border-slate-800/40 p-3.5 rounded-2xl">
                    <View className="flex-row justify-between items-center mb-2">
                      <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Signal Strength
                      </Text>
                      <Text
                        className={`text-xs font-black ${
                          connectedInfo.level >= -55
                            ? "text-emerald-400"
                            : connectedInfo.level >= -70
                              ? "text-teal-400"
                              : connectedInfo.level >= -85
                                ? "text-amber-400"
                                : "text-rose-400"
                        }`}
                      >
                        {connectedInfo.level} dBm •{" "}
                        {connectedInfo.level >= -55
                          ? "Excellent"
                          : connectedInfo.level >= -70
                            ? "Good"
                            : connectedInfo.level >= -85
                              ? "Fair"
                              : "Poor"}
                      </Text>
                    </View>
                    <View className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <View
                        style={{
                          width: `${Math.max(0, Math.min(100, (connectedInfo.level + 100) * 1.66))}%`,
                        }}
                        className={`h-full ${
                          connectedInfo.level >= -55
                            ? "bg-emerald-500"
                            : connectedInfo.level >= -70
                              ? "bg-teal-400"
                              : connectedInfo.level >= -85
                                ? "bg-amber-400"
                                : "bg-rose-500"
                        }`}
                      />
                    </View>

                    {signalHistory.length > 2 && (
                      <View className="mt-4 border-t border-slate-800/40 pt-3">
                        <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                          Signal Sweet Spot Finder
                        </Text>
                        <View className="h-12 bg-slate-950 rounded-xl overflow-hidden justify-end">
                          <Svg width="100%" height="100%" viewBox="0 0 300 48" preserveAspectRatio="none">
                            <Polyline
                              points={signalHistory
                                .map((val, idx) => {
                                  const x = (idx / (Math.max(2, signalHistory.length) - 1)) * 300;
                                  const normalized = Math.max(0, Math.min(100, (val + 100) * 1.66));
                                  const y = 46 - (normalized / 100) * 42;
                                  return `${x},${y}`;
                                })
                                .join(" ")}
                              fill="none"
                              stroke={
                                connectedInfo.level >= -55
                                  ? "#10b981"
                                  : connectedInfo.level >= -70
                                    ? "#2dd4bf"
                                    : connectedInfo.level >= -85
                                      ? "#fbbf24"
                                      : "#f43f5e"
                              }
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                <View style={{ gap: 10 }}>
                  <View className="flex-row justify-between">
                    <Text className="text-slate-500 text-xs font-semibold">SSID</Text>
                    <Text className="text-slate-200 text-xs font-bold">{connectedInfo.ssid}</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-slate-500 text-xs font-semibold">Security</Text>
                    <View className="flex-row items-center gap-1.5">
                      {connectedSecurity?.isWeak ? (
                        <ShieldAlert size={12} color="#f43f5e" />
                      ) : (
                        <Shield size={12} color="#10b981" />
                      )}
                      <Text
                        className={`text-xs font-bold ${connectedSecurity?.isWeak ? "text-rose-400" : "text-emerald-400"}`}
                      >
                        {connectedSecurity?.label ?? "Unknown"}
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-slate-500 text-xs font-semibold">Frequency</Text>
                    <Text className="text-slate-200 text-xs font-semibold">{connectedInfo.frequency} MHz</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-slate-500 text-xs font-semibold">Link Speed</Text>
                    <Text className="text-slate-200 text-xs font-bold">{connectedInfo.linkSpeed} Mbps</Text>
                  </View>
                  {!!connectedInfo.bssid && !!resolveMacVendor(connectedInfo.bssid) && (
                    <View className="flex-row justify-between">
                      <Text className="text-slate-500 text-xs font-semibold">Manufacturer</Text>
                      <Text className="text-slate-200 text-xs font-bold">{resolveMacVendor(connectedInfo.bssid)}</Text>
                    </View>
                  )}
                </View>
              </View>
            ) : (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg flex-row items-center gap-3">
                <Wifi size={24} color="#64748b" />
                <View>
                  <Text className="text-slate-200 font-bold text-sm">Not Connected to WiFi</Text>
                  <Text className="text-slate-500 text-xs">Connect to a router to inspect link metrics</Text>
                </View>
              </View>
            )}

            {/* RSSI-Weighted Channel Congestion Chart */}
            {scanResults.length > 0 && (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg">
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2">
                    <Sliders size={18} color="#0ea5e9" />
                    <Text className="text-sm font-bold text-slate-200">Channel Spectrum ({channelInfo.band})</Text>
                  </View>
                  <View className="bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                    <Text className="text-emerald-400 font-black text-[10px]">Best: Ch {channelInfo.recommended}</Text>
                  </View>
                </View>

                <Text className="text-slate-400 text-[11px] mb-3 leading-relaxed">
                  RSSI-weighted congestion score (strong nearby APs weigh more than faint distant networks).
                </Text>

                <View className="bg-slate-950/50 rounded-2xl border border-slate-800/50 p-3">
                  <Svg width="100%" height={110} viewBox="0 0 320 110">
                    {channelInfo.channels.map((ch, idx) => {
                      const weight = channelInfo.weights[ch] || 0;
                      const slotW = 320 / channelInfo.channels.length;
                      const barW = Math.min(28, slotW * 0.62);
                      const barH = Math.max(4, (weight / maxChannelWeight) * 68);
                      const x = idx * slotW + (slotW - barW) / 2;
                      const y = 84 - barH;
                      const isBest = ch === channelInfo.recommended;
                      return (
                        <React.Fragment key={ch}>
                          <Rect
                            x={x}
                            y={y}
                            width={barW}
                            height={barH}
                            rx={4}
                            fill={isBest ? "#10b981" : weight > maxChannelWeight * 0.65 ? "#f43f5e" : "#0ea5e9"}
                            opacity={weight === 0 ? 0.25 : 0.9}
                          />
                          <SvgText
                            x={x + barW / 2}
                            y={100}
                            fill={isBest ? "#34d399" : "#94a3b8"}
                            fontSize={channelInfo.channels.length > 8 ? 7.5 : 10}
                            fontWeight="bold"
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
            )}

            {/* Header + Working Scan Button */}
            <View className="flex-row justify-between items-center px-1">
              <View>
                <Text className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                  Discovered Networks ({scanResults.length})
                </Text>
                {lastScannedAt > 0 && (
                  <Text className="text-[10px] text-slate-600 mt-0.5">
                    Updated{" "}
                    {new Date(lastScannedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                    {scanThrottled ? " • Android scan throttled" : ""}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={handleManualWifiScan}
                disabled={isWifiScanning}
                className="flex-row items-center gap-1.5 bg-slate-900 border border-slate-700 active:bg-slate-800 px-3 py-1.5 rounded-full"
              >
                {isWifiScanning ? (
                  <ActivityIndicator size="small" color="#38bdf8" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <RefreshCw size={12} color="#38bdf8" />
                )}
                <Text className="text-xs text-sky-400 font-bold">{isWifiScanning ? "Scanning" : "Scan"}</Text>
              </TouchableOpacity>
            </View>

            {scanResults.length > 0 ? (
              <View style={{ gap: 12 }}>
                {scanResults.map((item) => {
                  const sec = parseWifiSecurity(item.capabilities);
                  const vendor = resolveMacVendor(item.bssid);
                  const randomized = !vendor && isRandomizedMac(item.bssid);
                  return (
                    <View key={item.bssid} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-1 pr-3">
                          <View className="flex-row items-center gap-2 mb-0.5">
                            {sec.isOpen ? <Unlock size={14} color="#f43f5e" /> : <Lock size={14} color="#10b981" />}
                            <Text className="text-slate-200 font-bold text-sm" numberOfLines={1}>
                              {item.ssid || "Hidden Network"}
                            </Text>
                          </View>
                          <Text className="text-slate-500 font-mono text-[10px] mt-0.5 mb-1.5">
                            {item.bssid}
                            {vendor ? ` • ${vendor}` : randomized ? " • Private MAC" : ""}
                          </Text>
                          <View className="flex-row gap-1.5 items-center flex-wrap">
                            <Text className="text-sky-400 font-bold text-[10px] px-1.5 py-0.5 bg-sky-500/10 rounded-md">
                              Ch {item.channel}
                              {item.channelWidthMhz ? ` (${item.channelWidthMhz}MHz)` : ""}
                            </Text>
                            <Text className="text-indigo-400 font-semibold text-[10px] px-1.5 py-0.5 bg-indigo-500/10 rounded-md">
                              {item.wifiStandard}
                            </Text>
                            <Text
                              className={`font-bold text-[10px] px-1.5 py-0.5 rounded-md ${
                                sec.isWeak ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"
                              }`}
                            >
                              {sec.label}
                            </Text>
                          </View>
                        </View>

                        <View className="items-end justify-center">
                          <View className="flex-row items-center gap-1.5 mb-1">
                            <Signal
                              size={14}
                              color={item.level >= -70 ? "#10b981" : item.level >= -85 ? "#f59e0b" : "#f43f5e"}
                            />
                            <Text
                              className={`font-black text-sm ${item.level >= -70 ? "text-emerald-400" : item.level >= -85 ? "text-amber-400" : "text-rose-400"}`}
                            >
                              {item.level}
                            </Text>
                          </View>
                          <Text className="text-slate-500 text-[10px] font-semibold">{item.frequency} MHz</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 items-center justify-center py-12">
                <Wifi size={32} color="#475569" className="mb-3" />
                <Text className="text-slate-400 font-semibold text-sm">No Networks Cached</Text>
                <Text className="text-slate-500 text-xs text-center mt-1 max-w-[240px]">
                  Tap Scan above to search for nearby Wi-Fi access points.
                </Text>
              </View>
            )}
          </ScrollView>
        ) : (
          <View className="flex-1 px-4 mt-4">
            <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4 shadow-lg">
              <View className="flex-row justify-between items-center mb-3">
                <View>
                  <View className="flex-row items-center gap-2">
                    <Network size={18} color="#818cf8" />
                    <Text className="text-sm font-bold text-slate-200">Local Network Discovery</Text>
                  </View>
                  {subnetCidr && (
                    <Text className="text-slate-500 font-mono text-[10px] mt-1">Subnet: {subnetCidr}</Text>
                  )}
                </View>
                {isLanScanning && (
                  <Text className="text-slate-400 font-mono text-xs">{(lanProgress * 100).toFixed(0)}%</Text>
                )}
              </View>

              {isLanScanning && (
                <View className="w-full bg-slate-950/40 border border-slate-800/40 h-2.5 rounded-full overflow-hidden mb-4">
                  <View style={{ width: `${lanProgress * 100}%` }} className="h-full bg-indigo-500" />
                </View>
              )}

              <TouchableOpacity
                onPress={handleStartLanScan}
                className={`w-full py-3 rounded-xl justify-center items-center ${isLanScanning ? "bg-slate-800 border border-slate-700 active:bg-slate-700" : "bg-indigo-500 active:bg-indigo-600"}`}
              >
                <Text className="text-white font-extrabold text-sm uppercase tracking-wider">
                  {isLanScanning ? "Cancel Scan" : "Start LAN Discovery"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Wake-on-LAN */}
            <View className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 mb-4 flex-row items-center gap-2">
              <Power size={15} color="#a78bfa" />
              <TextInput
                value={wolMac}
                onChangeText={setWolMac}
                placeholder="Wake-on-LAN MAC (AA:BB:CC:DD:EE:FF)"
                placeholderTextColor="#475569"
                autoCapitalize="characters"
                autoCorrect={false}
                className="flex-1 text-slate-200 font-mono text-[11px]"
              />
              <TouchableOpacity
                onPress={() => {
                  if (!wolMac.trim()) {
                    Alert.alert("MAC Required", "Enter target MAC address to send magic packet.");
                    return;
                  }
                  handleWakeOnLan(wolMac);
                }}
                className="bg-indigo-500/20 border border-indigo-500/40 px-3 py-1.5 rounded-lg"
              >
                <Text className="text-indigo-300 font-bold text-[10px] uppercase">Wake</Text>
              </TouchableOpacity>
            </View>

            <Text className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 px-1">
              Active Devices ({lanDevices.length})
            </Text>

            {lanDevices.length > 0 ? (
              <FlatList
                data={lanDevices}
                keyExtractor={(item) => item.ip}
                contentContainerStyle={{ paddingBottom: 24 }}
                renderItem={({ item }) => {
                  const isSelected = selectedIp === item.ip;
                  return (
                    <TouchableOpacity
                      onPress={() => handleDevicePress(item.ip)}
                      activeOpacity={0.8}
                      className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-3 shadow-md"
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-3.5 flex-1 pr-3">
                          <View className="p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl">
                            {getDeviceIcon(item.hostname)}
                          </View>
                          <View className="flex-1">
                            <Text className="text-slate-200 font-bold text-sm font-mono">{item.ip}</Text>
                            <Text className="text-slate-500 font-medium text-xs mt-0.5" numberOfLines={1}>
                              {item.hostname || "Unknown Host"}
                            </Text>
                          </View>
                        </View>
                        <View className="items-end">
                          <Text className="text-indigo-400 font-bold text-xs font-mono">{item.ping.toFixed(1)} ms</Text>
                          <Text className="text-slate-500 text-[9px] font-semibold mt-0.5">RTT</Text>
                        </View>
                      </View>

                      {isSelected && (
                        <View className="mt-4 pt-3.5 border-t border-slate-800/60" style={{ gap: 8 }}>
                          <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Port Audit (30 Common Services)
                          </Text>
                          {renderPortAudit()}
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            ) : (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-5 items-center justify-center py-16 flex-1">
                <Globe size={32} color="#475569" className="mb-3" />
                <Text className="text-slate-400 font-semibold text-sm text-center">No Devices Discovered</Text>
                <Text className="text-slate-500 text-xs text-center mt-1.5 max-w-[240px]">
                  Tap Start LAN Discovery to sweep the active subnet and inspect open ports.
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}
