import React from "react";
import { View, Text, Animated, TouchableOpacity } from "react-native";
import { Wifi, Zap, Activity, Globe, AlertTriangle, Copy } from "lucide-react-native";
import { type ConnectedWifiInfo } from "../../../../modules/wifi-analyzer";
import { resolveMacVendor } from "../../../utils/macVendors";
import { type HealthBanner } from "../../../utils/networkMath";

interface WifiLinkCardProps {
  wifiDetails: ConnectedWifiInfo;
  overallHealth: HealthBanner;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  onCopy: (label: string, value: string) => void;
}

export function WifiLinkCard({ wifiDetails, overallHealth, fadeAnim, slideAnim, onCopy }: WifiLinkCardProps) {
  const getWifiSignalQuality = (level: number | null) => {
    if (level === null)
      return { label: "No Signal", color: "text-slate-500", bg: "bg-slate-500/10", border: "border-slate-500/20" };
    if (level >= -55)
      return {
        label: "Excellent",
        color: "text-emerald-400",
        bg: "bg-emerald-500/15",
        border: "border-emerald-500/30",
      };
    if (level >= -70)
      return { label: "Good", color: "text-teal-400", bg: "bg-teal-500/15", border: "border-teal-500/30" };
    if (level >= -85)
      return { label: "Fair", color: "text-amber-400", bg: "bg-amber-500/15", border: "border-amber-500/30" };
    return { label: "Poor", color: "text-rose-400", bg: "bg-rose-500/15", border: "border-rose-500/30" };
  };

  const wifiSignalQuality = getWifiSignalQuality(wifiDetails.level ?? null);
  const vendor = resolveMacVendor(wifiDetails.bssid);
  const bandLabel = wifiDetails.frequency
    ? wifiDetails.frequency >= 5925
      ? "6 GHz"
      : wifiDetails.frequency >= 5000
        ? "5 GHz"
        : "2.4 GHz"
    : "—";

  return (
    <Animated.View
      style={{ transform: [{ translateY: slideAnim }], opacity: fadeAnim }}
      className="bg-slate-900 border border-slate-800 rounded-3xl mb-3.5 shadow-lg overflow-hidden"
    >
      <View className="p-4">
        <View className="flex-row justify-between items-center mb-2.5">
          <View className="flex-row items-center gap-2 flex-1 pr-2">
            <Wifi size={16} color="#0ea5e9" />
            <Text className="text-sm font-bold text-slate-100" numberOfLines={1}>
              {wifiDetails.ssid}
            </Text>
          </View>
          <View className={`${wifiSignalQuality.bg} ${wifiSignalQuality.border} border px-2.5 py-0.5 rounded-full`}>
            <Text className={`text-[10px] font-bold ${wifiSignalQuality.color}`}>{wifiSignalQuality.label}</Text>
          </View>
        </View>

        <View className="flex-row items-baseline justify-between mb-3">
          <View className="flex-row items-baseline">
            <Text className="text-4xl font-black text-slate-50">{wifiDetails.level ?? "—"}</Text>
            {wifiDetails.level !== null && <Text className="text-slate-400 font-semibold text-xs ml-1">dBm</Text>}
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 rounded-full">
              <Text className="text-sky-300 text-[10px] font-bold">{bandLabel}</Text>
            </View>
            {!!wifiDetails.linkSpeed && (
              <View className="bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full">
                <Text className="text-slate-200 text-[10px] font-mono font-bold">{wifiDetails.linkSpeed} Mbps</Text>
              </View>
            )}
          </View>
        </View>

        <View className="flex-row justify-between items-center border-t border-slate-800/70 pt-2.5">
          <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">
            {wifiDetails.frequency ? `${wifiDetails.frequency} MHz` : "—"}
            {vendor ? ` • ${vendor}` : ""}
          </Text>
          {!!wifiDetails.bssid && (
            <TouchableOpacity
              onPress={() => onCopy("BSSID", wifiDetails.bssid!)}
              className="flex-row items-center gap-1"
            >
              <Text className="text-slate-400 font-mono text-[10px]">{wifiDetails.bssid}</Text>
              <Copy size={10} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View className={`px-4 py-2.5 border-t border-slate-800/80 ${overallHealth.bg} flex-row items-center gap-2.5`}>
        {overallHealth.icon === "gaming" ? (
          <Zap size={14} color="#10b981" />
        ) : overallHealth.icon === "streaming" ? (
          <Activity size={14} color="#0ea5e9" />
        ) : overallHealth.icon === "basic" ? (
          <Globe size={14} color="#f59e0b" />
        ) : overallHealth.icon === "alert" ? (
          <AlertTriangle size={14} color="#ef4444" />
        ) : (
          <Activity size={14} color="#94a3b8" />
        )}
        <Text className={`text-[10px] font-black uppercase tracking-wider ${overallHealth.color}`}>
          {overallHealth.label}
        </Text>
        <Text className="text-[10px] text-slate-400 flex-1 text-right" numberOfLines={1}>
          {overallHealth.desc}
        </Text>
      </View>
    </Animated.View>
  );
}
