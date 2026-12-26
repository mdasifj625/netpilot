import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Animated, Switch, StyleSheet } from "react-native";
import { Link } from "expo-router";
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Zap,
  Settings,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Trash2,
  Activity,
} from "lucide-react-native";
import Svg, { Circle, Defs, Pattern, RadialGradient, Rect, Stop } from "react-native-svg";
import { Speedometer } from "../../features/speed/components/Speedometer";
import { Sparkline, RadarChart, SpeedHistoryChart } from "../../features/speed/components/Charts";
import { useSpeedViewModel, type HistoryFilter } from "../../features/speed/useSpeedViewModel";
import { useAppStore } from "../../store/useAppStore";
import { evaluateBufferbloatGrade, evaluateSpeedRating, getTargetMax } from "../../utils/networkMath";

export default function SpeedScreen() {
  const {
    settings,
    status,
    errorMessage,
    isAdvancedExpanded,
    setIsAdvancedExpanded,
    handleToggleMultiConnection,
    activeServerLabel,
    progress,
    ping,
    jitter,
    loadedDownPing,
    loadedUpPing,
    downloadSpeed,
    uploadSpeed,
    history,
    chartHistory,
    page,
    totalPages,
    goToPage,
    totalFilteredCount,
    totalHistoryCount,
    historyFilter,
    setHistoryFilter,
    downloadHistory,
    uploadHistory,
    networkInfo,
    isFetchingIsp,
    pulseAnim,
    fadeAnim,
    clearHistory,
    deleteRecord,
    handleStartTest,
    currentSpeed,
  } = useSpeedViewModel();

  const { updateSettings } = useAppStore();
  const isRunning = status === "ping" || status === "download" || status === "upload";
  const rating = evaluateSpeedRating({
    downloadMbps: downloadSpeed,
    uploadMbps: uploadSpeed,
    pingMs: ping,
    jitterMs: jitter,
  });
  const bloat = evaluateBufferbloatGrade(ping, loadedDownPing, loadedUpPing);

  return (
    <View style={{ flex: 1 }} className="flex-1">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 100 }}
        className="flex-1"
      >
        {/* Gauge Card — Cyber Telemetry blueprint backdrop */}
        <View
          className="rounded-[32px] mb-5 shadow-lg relative overflow-hidden"
          style={{
            backgroundColor: "rgba(10, 17, 36, 0.88)",
            borderWidth: 1,
            borderColor:
              status === "upload"
                ? "rgba(236, 72, 153, 0.45)"
                : status === "download"
                  ? "rgba(6, 182, 212, 0.5)"
                  : "rgba(56, 189, 248, 0.28)",
          }}
        >
          {/* Full-bleed dot-matrix pattern + glow (outside padding box) */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" preserveAspectRatio="none">
              <Defs>
                <Pattern id="speedDotMatrix" width="18" height="18" patternUnits="userSpaceOnUse">
                  <Circle cx="2" cy="2" r="0.9" fill="#38bdf8" fillOpacity="0.16" />
                </Pattern>
                <RadialGradient id="speedCardGlow" cx="50%" cy="38%" rx="65%" ry="55%">
                  <Stop
                    offset="0%"
                    stopColor={status === "upload" ? "#ec4899" : status === "download" ? "#06b6d4" : "#6366f1"}
                    stopOpacity={isRunning ? "0.28" : "0.14"}
                  />
                  <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#speedDotMatrix)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#speedCardGlow)" />
            </Svg>
          </View>

          <View className="p-4 items-center">
            <View style={{ transform: [{ scale: 0.92 }], marginVertical: -10 }}>
              <Speedometer speed={currentSpeed} />
            </View>

            {isRunning && (
              <View className="w-44 h-8 items-center justify-center -mt-2">
                {status === "download" && downloadHistory.length > 0 ? (
                  <Sparkline data={downloadHistory} color="#0ea5e9" max={getTargetMax(currentSpeed)} />
                ) : status === "upload" && uploadHistory.length > 0 ? (
                  <Sparkline data={uploadHistory} color="#ec4899" max={getTargetMax(currentSpeed)} />
                ) : (
                  <View className="w-full bg-slate-950 border border-slate-800 h-2 rounded-full overflow-hidden">
                    <View
                      style={{ width: `${Math.min(100, progress * 100)}%` }}
                      className={`h-full ${status === "download" ? "bg-sky-500" : status === "upload" ? "bg-pink-500" : "bg-teal-400"}`}
                    />
                  </View>
                )}
              </View>
            )}

            {isRunning && (
              <Text className="text-[10px] font-black text-sky-400 uppercase tracking-widest mt-3">
                {status === "ping"
                  ? "MEASURING LATENCY"
                  : status === "download"
                    ? "TESTING DOWNLOAD"
                    : "TESTING UPLOAD"}
              </Text>
            )}

            <TouchableOpacity
              onPress={handleStartTest}
              className={`mt-3 px-10 py-3 rounded-full shadow-lg items-center justify-center ${
                isRunning ? "bg-slate-800 border border-slate-700 active:bg-slate-700" : "bg-sky-500 active:bg-sky-600"
              }`}
            >
              <Text className="text-white font-extrabold text-sm uppercase tracking-wider">
                {isRunning ? "Cancel Test" : status === "error" ? "Retry Test" : "Start Test"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Explicit Error Banner */}
        {status === "error" && errorMessage && (
          <View className="bg-rose-500/10 border border-rose-500/35 rounded-2xl p-4 mb-5 flex-row items-start gap-3">
            <AlertTriangle size={18} color="#f43f5e" />
            <View className="flex-1">
              <Text className="text-rose-300 font-bold text-xs">Test Failed</Text>
              <Text className="text-rose-200/80 text-[11px] mt-0.5 leading-relaxed">{errorMessage}</Text>
            </View>
          </View>
        )}

        {/* Metrics Grid */}
        <View className="flex-row flex-wrap gap-4 mb-5">
          <Animated.View
            style={{
              borderColor:
                status === "download" ? "#0ea5e9" : status === "finished" ? "rgba(14, 165, 233, 0.4)" : "#1e293b",
              opacity: status === "download" ? pulseAnim : 1.0,
              borderWidth: 1,
            }}
            className="flex-1 min-w-[45%] bg-slate-900 rounded-2xl p-4 shadow-md flex-row items-center gap-3"
          >
            <View className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <ArrowDown size={20} color="#0ea5e9" />
            </View>
            <View>
              <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Download</Text>
              <Text className="text-lg font-black text-slate-100 mt-0.5">
                {downloadSpeed > 0 ? downloadSpeed.toFixed(1) : "—"}
                {downloadSpeed > 0 && <Text className="text-xs font-semibold text-slate-400"> Mbps</Text>}
              </Text>
            </View>
          </Animated.View>

          <Animated.View
            style={{
              borderColor:
                status === "upload" ? "#ec4899" : status === "finished" ? "rgba(236, 72, 153, 0.4)" : "#1e293b",
              opacity: status === "upload" ? pulseAnim : 1.0,
              borderWidth: 1,
            }}
            className="flex-1 min-w-[45%] bg-slate-900 rounded-2xl p-4 shadow-md flex-row items-center gap-3"
          >
            <View className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20">
              <ArrowUp size={20} color="#ec4899" />
            </View>
            <View>
              <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Upload</Text>
              <Text className="text-lg font-black text-slate-100 mt-0.5">
                {uploadSpeed > 0 ? uploadSpeed.toFixed(1) : "—"}
                {uploadSpeed > 0 && <Text className="text-xs font-semibold text-slate-400"> Mbps</Text>}
              </Text>
            </View>
          </Animated.View>

          <Animated.View
            style={{
              borderColor:
                status === "ping" ? "#2dd4bf" : status === "finished" ? "rgba(45, 212, 191, 0.4)" : "#1e293b",
              opacity: status === "ping" ? pulseAnim : 1.0,
              borderWidth: 1,
            }}
            className="flex-1 min-w-[45%] bg-slate-900 rounded-2xl p-4 shadow-md flex-row items-center gap-3"
          >
            <View className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20">
              <Clock size={20} color="#2dd4bf" />
            </View>
            <View>
              <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Idle Ping</Text>
              <Text className="text-lg font-black text-slate-100 mt-0.5">
                {ping !== null ? ping.toFixed(0) : "—"}
                {ping !== null && <Text className="text-xs font-semibold text-slate-400"> ms</Text>}
              </Text>
            </View>
          </Animated.View>

          <Animated.View
            style={{
              borderColor:
                status === "ping" ? "#34d399" : status === "finished" ? "rgba(52, 211, 153, 0.4)" : "#1e293b",
              opacity: status === "ping" ? pulseAnim : 1.0,
              borderWidth: 1,
            }}
            className="flex-1 min-w-[45%] bg-slate-900 rounded-2xl p-4 shadow-md flex-row items-center gap-3"
          >
            <View className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <Zap size={20} color="#34d399" />
            </View>
            <View>
              <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Jitter</Text>
              <Text className="text-lg font-black text-slate-100 mt-0.5">
                {jitter !== null ? jitter.toFixed(1) : "—"}
                {jitter !== null && <Text className="text-xs font-semibold text-slate-400"> ms</Text>}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Bufferbloat / Loaded Latency Card */}
        {(loadedDownPing !== null || loadedUpPing !== null || bloat !== null) && (
          <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-5">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2">
                <Activity size={16} color="#a78bfa" />
                <Text className="text-slate-200 font-bold text-xs uppercase tracking-wider">
                  Loaded Latency (Bufferbloat)
                </Text>
              </View>
              {bloat && (
                <View className="bg-slate-950 border border-slate-700 px-2.5 py-0.5 rounded-full">
                  <Text className={`font-black text-xs ${bloat.color}`}>Grade {bloat.grade}</Text>
                </View>
              )}
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-slate-400 text-xs font-mono">
                DL: {loadedDownPing !== null ? `${Math.round(loadedDownPing)} ms` : "—"}
              </Text>
              <Text className="text-slate-400 text-xs font-mono">
                UL: {loadedUpPing !== null ? `${Math.round(loadedUpPing)} ms` : "—"}
              </Text>
              {bloat && <Text className="text-slate-500 text-[10px]">+{Math.round(bloat.deltaMs)} ms</Text>}
            </View>
            {bloat && <Text className="text-slate-500 text-[10px] mt-1.5">{bloat.desc}</Text>}
          </View>
        )}

        {/* Network Info Footer */}
        <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex-row justify-between mb-5">
          <View className="flex-1 pr-3">
            <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-0.5">Public ISP</Text>
            {settings.enableIspLookup ? (
              <>
                <Text className="text-slate-200 text-sm font-semibold" numberOfLines={1}>
                  {isFetchingIsp ? "Looking up..." : networkInfo?.isp || "Unavailable"}
                </Text>
                <Text className="text-slate-400 text-xs font-mono mt-0.5">{networkInfo?.ip || "—"}</Text>
              </>
            ) : (
              <Link href="/settings" asChild>
                <TouchableOpacity>
                  <Text className="text-slate-400 text-xs font-semibold">Disabled (Private)</Text>
                  <Text className="text-sky-400 text-[10px] mt-0.5">Enable in Settings →</Text>
                </TouchableOpacity>
              </Link>
            )}
          </View>
          <View className="items-end">
            <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-0.5">Test Server</Text>
            <Text className="text-sky-400 text-sm font-semibold">{activeServerLabel}</Text>
            <Text className="text-slate-400 text-xs mt-0.5">
              {settings.isMultiConnection ? "Multi-stream" : "Single-stream"}
            </Text>
          </View>
        </View>

        {/* Advanced Options */}
        <View className="bg-slate-900/60 border border-slate-800/60 rounded-2xl mb-5 overflow-hidden">
          <TouchableOpacity
            onPress={() => setIsAdvancedExpanded(!isAdvancedExpanded)}
            className="p-4 flex-row justify-between items-center bg-slate-900"
          >
            <View className="flex-row items-center gap-2">
              <Settings size={16} color="#818cf8" />
              <Text className="text-sm font-bold text-slate-300">Advanced Configuration</Text>
            </View>
            {isAdvancedExpanded ? <ChevronUp size={18} color="#64748b" /> : <ChevronDown size={18} color="#64748b" />}
          </TouchableOpacity>

          {isAdvancedExpanded && (
            <View className="p-4 pt-1 border-t border-slate-800/40" style={{ gap: 12 }}>
              <View className="flex-row justify-between items-center py-1">
                <View className="flex-1 pr-4">
                  <Text className="text-slate-300 font-semibold text-xs">Multi-Connection Streams</Text>
                  <Text className="text-slate-500 text-[10px] mt-0.5 leading-relaxed">
                    Runs parallel download & upload streams for peak capacity, or single-stream to diagnose throttling.
                  </Text>
                </View>
                <Switch
                  value={settings.isMultiConnection}
                  onValueChange={handleToggleMultiConnection}
                  trackColor={{ false: "#1e293b", true: "#818cf8" }}
                  thumbColor={settings.isMultiConnection ? "#f8fafc" : "#64748b"}
                />
              </View>

              <View className="pt-2 border-t border-slate-800/40 flex-row gap-2">
                <TouchableOpacity
                  onPress={() => updateSettings({ selectedServerId: "cloudflare-auto" })}
                  className={`flex-1 px-3 py-2 rounded-lg border items-center ${
                    settings.selectedServerId !== "custom"
                      ? "bg-indigo-500/10 border-indigo-500/40"
                      : "bg-slate-950/40 border-slate-800/60"
                  }`}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      settings.selectedServerId !== "custom" ? "text-indigo-400" : "text-slate-400"
                    }`}
                  >
                    Cloudflare Edge
                  </Text>
                </TouchableOpacity>
                <Link href="/settings" asChild>
                  <TouchableOpacity
                    className={`flex-1 px-3 py-2 rounded-lg border items-center ${
                      settings.selectedServerId === "custom"
                        ? "bg-indigo-500/10 border-indigo-500/40"
                        : "bg-slate-950/40 border-slate-800/60"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-semibold ${
                        settings.selectedServerId === "custom" ? "text-indigo-400" : "text-slate-400"
                      }`}
                    >
                      Custom Server…
                    </Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>
          )}
        </View>

        {/* Completion Rating Summary */}
        {status === "finished" && (
          <Animated.View
            style={{ opacity: fadeAnim }}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-5 shadow-lg relative overflow-hidden"
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Composite Rating</Text>
              <Text className={`text-xs font-black ${rating.color}`}>{rating.score} / 100</Text>
            </View>

            <RadarChart down={downloadSpeed} up={uploadSpeed} ping={ping ?? 0} jitter={jitter ?? 0} />

            <Text className={`text-sm font-black mt-1 ${rating.color}`}>{rating.label}</Text>
            <Text className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{rating.summary}</Text>
          </Animated.View>
        )}

        {/* History Filter */}
        {totalHistoryCount > 0 && (
          <View className="flex-row gap-2 mb-3">
            {(["all", "wifi", "cellular"] as HistoryFilter[]).map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setHistoryFilter(f)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  historyFilter === f ? "bg-sky-500/20 border-sky-500" : "bg-slate-900 border-slate-800"
                }`}
              >
                <Text
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    historyFilter === f ? "text-sky-400" : "text-slate-400"
                  }`}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <SpeedHistoryChart data={chartHistory} />

        {/* History List */}
        {history.length > 0 && (
          <View style={{ gap: 10 }} className="mb-5">
            <View className="flex-row justify-between items-center px-1">
              <Text className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                History ({totalFilteredCount})
              </Text>
              <TouchableOpacity onPress={clearHistory} className="px-2 py-1">
                <Text className="text-[10px] font-bold text-rose-400 uppercase tracking-widest">Clear All</Text>
              </TouchableOpacity>
            </View>
            {history.map((item) => {
              const timeString =
                new Date(item.timestamp).toLocaleDateString([], { month: "short", day: "numeric" }) +
                " " +
                new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              return (
                <View
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex-row items-center justify-between shadow-md"
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-slate-200 font-bold text-xs" numberOfLines={1}>
                      {item.carrier || item.networkType}
                    </Text>
                    <Text className="text-slate-500 text-[10px] font-semibold mt-0.5">
                      {item.networkType}
                      {item.band ? ` (${item.band})` : ""} • {timeString}
                    </Text>
                  </View>

                  <View className="flex-row gap-3 items-center">
                    <View className="items-end">
                      <View className="flex-row items-center gap-1">
                        <ArrowDown size={11} color="#0ea5e9" />
                        <Text className="text-slate-200 font-black text-xs font-mono">
                          {item.download?.toFixed(1) ?? "—"}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1 mt-0.5">
                        <ArrowUp size={11} color="#ec4899" />
                        <Text className="text-slate-400 font-semibold text-[10px] font-mono">
                          {item.upload?.toFixed(1) ?? "—"}
                        </Text>
                      </View>
                    </View>

                    {item.ping != null && (
                      <View className="border-l border-slate-800/80 pl-2.5 items-center min-w-[38px]">
                        <Text className="text-teal-400 font-black text-xs font-mono">{Math.round(item.ping)}</Text>
                        <Text className="text-slate-500 text-[7px] uppercase font-bold">ms</Text>
                      </View>
                    )}

                    <TouchableOpacity onPress={() => deleteRecord(item.id)} style={{ padding: 4 }}>
                      <Trash2 size={14} color="#64748b" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <View className="flex-row items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl px-3 py-2 mt-1">
                <TouchableOpacity
                  onPress={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                    page <= 1
                      ? "border-slate-800/50 bg-slate-950/30 opacity-40"
                      : "border-slate-700 bg-slate-950 active:bg-slate-800"
                  }`}
                >
                  <ChevronLeft size={14} color="#38bdf8" />
                  <Text className="text-[11px] font-bold text-slate-200">Prev</Text>
                </TouchableOpacity>

                <Text className="text-[11px] font-mono font-bold text-slate-400">
                  Page {page} / {totalPages}
                </Text>

                <TouchableOpacity
                  onPress={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                  className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                    page >= totalPages
                      ? "border-slate-800/50 bg-slate-950/30 opacity-40"
                      : "border-slate-700 bg-slate-950 active:bg-slate-800"
                  }`}
                >
                  <Text className="text-[11px] font-bold text-slate-200">Next</Text>
                  <ChevronRight size={14} color="#38bdf8" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
