import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Switch, TextInput, TouchableOpacity, Alert, Share } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import {
  Sliders,
  Shield,
  Database,
  RotateCcw,
  Share2,
  Trash2,
  BookOpen,
  ChevronRight,
  Server,
  Info,
  Wrench,
  FileJson,
  Check,
  Lock,
  Navigation,
} from "lucide-react-native";
import { useAppStore, type MotionMode, type SpeedUnit, type ThemePreference } from "../store/useAppStore";
import { clearSpeedTestHistory, fetchSpeedTestHistory, historyToCsv } from "../database/speedHistoryRepo";
import { clearMotionTrips, fetchMotionTrips, tripsToCsv } from "../database/motionTripsRepo";
import pkg from "../../package.json";

const THEME_OPTIONS: { label: string; value: ThemePreference }[] = [
  { label: "Dark", value: "dark" },
  { label: "AMOLED", value: "amoled" },
  { label: "Light", value: "light" },
  { label: "System", value: "system" },
];

const POLL_OPTIONS = [
  { label: "2s", value: 2000 },
  { label: "5s", value: 5000 },
  { label: "10s", value: 10000 },
  { label: "30s", value: 30000 },
];

const UNIT_OPTIONS: { label: string; value: SpeedUnit }[] = [
  { label: "km/h", value: "kmh" },
  { label: "mph", value: "mph" },
  { label: "m/s", value: "ms" },
];

const MODE_OPTIONS: { label: string; value: MotionMode }[] = [
  { label: "Run", value: "run" },
  { label: "Cycle", value: "cycle" },
  { label: "Bike", value: "bike" },
  { label: "Car", value: "car" },
  { label: "Train", value: "train" },
];

const PING_PRESETS = ["1.1.1.1", "8.8.8.8", "9.9.9.9", "cloudflare.com"];

export default function SettingsScreen() {
  const { settings, updateSettings, resetSettings } = useAppStore();
  const [pingInput, setPingInput] = useState(settings.customPingTarget);
  const [dlInput, setDlInput] = useState(settings.customDownloadUrl);
  const [ulInput, setUlInput] = useState(settings.customUploadUrl);
  const [recordCount, setRecordCount] = useState<number>(0);
  const [tripCount, setTripCount] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState<"ping" | "server" | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashSaved = (key: "ping" | "server") => {
    setSavedNotice(key);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setSavedNotice(null), 1800);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const loadCount = useCallback(async () => {
    try {
      const [rows, trips] = await Promise.all([fetchSpeedTestHistory(1000), fetchMotionTrips(1000)]);
      setRecordCount(rows.length);
      setTripCount(trips.length);
    } catch {
      setRecordCount(0);
      setTripCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCount();
    }, [loadCount])
  );

  const savePingTarget = (override?: string) => {
    const clean = (override ?? pingInput).trim() || "1.1.1.1";
    updateSettings({ customPingTarget: clean });
    setPingInput(clean);
    flashSaved("ping");
  };

  const saveCustomServer = () => {
    const dl = dlInput.trim();
    const ul = ulInput.trim();
    if ((dl && !/^https:\/\//i.test(dl)) || (ul && !/^https:\/\//i.test(ul))) {
      Alert.alert("HTTPS Required", "Custom endpoints must start with https:// (cleartext HTTP is disabled).");
      return;
    }
    updateSettings({
      customDownloadUrl: dl,
      customUploadUrl: ul,
      selectedServerId: dl && ul ? "custom" : "cloudflare-auto",
    });
    flashSaved("server");
  };

  const revertToCloudflare = () => {
    setDlInput("");
    setUlInput("");
    updateSettings({ customDownloadUrl: "", customUploadUrl: "", selectedServerId: "cloudflare-auto" });
    flashSaved("server");
  };

  const handleExportCsv = async () => {
    try {
      const rows = await fetchSpeedTestHistory(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to Export", "Run at least one speed test first.");
        return;
      }
      await Share.share({ title: "NetPilot Speed History (CSV)", message: historyToCsv(rows) });
    } catch {
      Alert.alert("Export Failed", "Could not share CSV history.");
    }
  };

  const handleExportJson = async () => {
    try {
      const rows = await fetchSpeedTestHistory(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to Export", "Run at least one speed test first.");
        return;
      }
      await Share.share({ title: "NetPilot Speed History (JSON)", message: JSON.stringify(rows, null, 2) });
    } catch {
      Alert.alert("Export Failed", "Could not share JSON history.");
    }
  };

  const handleClearData = () => {
    Alert.alert("Clear Speed History", `Delete all ${recordCount} saved speed test records?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          await clearSpeedTestHistory();
          setRecordCount(0);
        },
      },
    ]);
  };

  const handleExportTripsCsv = async () => {
    try {
      const rows = await fetchMotionTrips(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to Export", "Record at least one GPS trip first.");
        return;
      }
      await Share.share({ title: "NetPilot Motion Trips (CSV)", message: tripsToCsv(rows) });
    } catch {
      Alert.alert("Export Failed", "Could not share GPS trips CSV.");
    }
  };

  const handleClearTrips = () => {
    Alert.alert("Clear GPS Trips", `Delete all ${tripCount} saved GPS trips?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          await clearMotionTrips();
          setTripCount(0);
        },
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert("Reset Settings", "Restore all preferences to defaults?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          resetSettings();
          setPingInput("1.1.1.1");
          setDlInput("");
          setUlInput("");
        },
      },
    ]);
  };

  const isCustomServer = settings.selectedServerId === "custom";

  return (
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}>
        {/* Appearance */}
        <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4" style={{ gap: 10 }}>
          <Text className="text-slate-100 font-bold text-sm">Appearance</Text>
          <View className="flex-row bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
            {THEME_OPTIONS.map((opt) => {
              const active = settings.themePreference === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => updateSettings({ themePreference: opt.value })}
                  className={`flex-1 py-2 rounded-lg items-center ${active ? "bg-sky-500" : "bg-transparent"}`}
                >
                  <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-slate-400"}`}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Live Config Summary Strip */}
        <View className="bg-slate-900 border border-slate-800 rounded-2xl px-3.5 py-3 flex-row justify-between items-center">
          <View className="flex-1 items-center">
            <Text className="text-[9px] font-bold uppercase text-slate-500">Refresh</Text>
            <Text className="text-xs font-mono font-black text-sky-400 mt-0.5">
              {settings.pollingIntervalMs / 1000}s
            </Text>
          </View>
          <View className="w-[1px] h-6 bg-slate-800" />
          <View className="flex-1 items-center">
            <Text className="text-[9px] font-bold uppercase text-slate-500">Server</Text>
            <Text className="text-xs font-bold text-indigo-300 mt-0.5">{isCustomServer ? "Custom" : "Edge"}</Text>
          </View>
          <View className="w-[1px] h-6 bg-slate-800" />
          <View className="flex-1 items-center">
            <Text className="text-[9px] font-bold uppercase text-slate-500">ISP Lookup</Text>
            <Text
              className={`text-xs font-bold mt-0.5 ${settings.enableIspLookup ? "text-amber-400" : "text-emerald-400"}`}
            >
              {settings.enableIspLookup ? "On" : "Off"}
            </Text>
          </View>
          <View className="w-[1px] h-6 bg-slate-800" />
          <View className="flex-1 items-center">
            <Text className="text-[9px] font-bold uppercase text-slate-500">Saved</Text>
            <Text className="text-xs font-mono font-black text-slate-200 mt-0.5">{recordCount}</Text>
          </View>
        </View>

        {/* Telemetry & Controls */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 14 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="p-1.5 rounded-lg bg-sky-500/15 border border-sky-500/25">
                <Sliders size={14} color="#0ea5e9" />
              </View>
              <Text className="text-slate-100 font-bold text-sm">Telemetry & Controls</Text>
            </View>
            {savedNotice === "ping" && (
              <View className="flex-row items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <Check size={10} color="#10b981" />
                <Text className="text-[9px] font-bold text-emerald-400 uppercase">Saved</Text>
              </View>
            )}
          </View>

          <View>
            <Text className="text-slate-400 text-[11px] font-semibold mb-1.5">Dashboard Ping Target</Text>
            <View className="flex-row gap-2">
              <TextInput
                value={pingInput}
                onChangeText={setPingInput}
                placeholder="1.1.1.1"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-xs"
              />
              <TouchableOpacity
                onPress={() => savePingTarget()}
                className="bg-sky-500 active:bg-sky-600 px-4 rounded-xl items-center justify-center"
              >
                <Text className="text-white font-bold text-[11px] uppercase">Save</Text>
              </TouchableOpacity>
            </View>
            <View className="flex-row flex-wrap gap-1.5 mt-2">
              {PING_PRESETS.map((host) => {
                const active = settings.customPingTarget === host;
                return (
                  <TouchableOpacity
                    key={host}
                    onPress={() => savePingTarget(host)}
                    className={`px-2.5 py-1 rounded-full border ${
                      active ? "bg-sky-500/20 border-sky-500" : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    <Text className={`text-[10px] font-mono font-bold ${active ? "text-sky-400" : "text-slate-400"}`}>
                      {host}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className="pt-2 border-t border-slate-800/60">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-slate-400 text-[11px] font-semibold">Refresh Interval</Text>
              <Text className="text-[10px] text-slate-500">Lower uses more battery</Text>
            </View>
            <View className="flex-row bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
              {POLL_OPTIONS.map((opt) => {
                const active = settings.pollingIntervalMs === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => updateSettings({ pollingIntervalMs: opt.value })}
                    className={`flex-1 py-2 rounded-lg items-center ${active ? "bg-sky-500" : "bg-transparent"}`}
                  >
                    <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-slate-400"}`}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-slate-800/60">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-xs">Haptic Feedback</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5">Subtle vibration on speed test milestones.</Text>
            </View>
            <Switch
              value={settings.enableHaptics}
              onValueChange={(val) => updateSettings({ enableHaptics: val })}
              trackColor={{ false: "#1e293b", true: "#0ea5e9" }}
              thumbColor={settings.enableHaptics ? "#f8fafc" : "#64748b"}
            />
          </View>
        </View>

        {/* GPS Speedometer */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25">
                <Navigation size={14} color="#10b981" />
              </View>
              <Text className="text-slate-100 font-bold text-sm">GPS Speedometer</Text>
            </View>
            <View className="bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-mono text-slate-300">{tripCount} trips</Text>
            </View>
          </View>

          <View>
            <Text className="text-slate-400 text-[11px] font-semibold mb-2">Speed Units</Text>
            <View className="flex-row bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
              {UNIT_OPTIONS.map((opt) => {
                const active = settings.speedUnit === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => updateSettings({ speedUnit: opt.value })}
                    className={`flex-1 py-2 rounded-lg items-center ${active ? "bg-emerald-500" : "bg-transparent"}`}
                  >
                    <Text className={`text-xs font-bold ${active ? "text-slate-950" : "text-slate-400"}`}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View>
            <Text className="text-slate-400 text-[11px] font-semibold mb-2">Default Activity Mode</Text>
            <View className="flex-row bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
              {MODE_OPTIONS.map((opt) => {
                const active = settings.defaultMotionMode === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => updateSettings({ defaultMotionMode: opt.value })}
                    className={`flex-1 py-2 rounded-lg items-center ${active ? "bg-sky-500" : "bg-transparent"}`}
                  >
                    <Text className={`text-[11px] font-bold ${active ? "text-white" : "text-slate-400"}`}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-slate-800/60">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-xs">Auto-Pause When Stopped</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5">
                Keeps average speed accurate at lights & breaks.
              </Text>
            </View>
            <Switch
              value={settings.motionAutoPause}
              onValueChange={(val) => updateSettings({ motionAutoPause: val })}
              trackColor={{ false: "#1e293b", true: "#10b981" }}
              thumbColor={settings.motionAutoPause ? "#f8fafc" : "#64748b"}
            />
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-slate-800/60">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-xs">Keep Screen Awake</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5">Prevents sleep while viewing live GPS speed.</Text>
            </View>
            <Switch
              value={settings.motionKeepAwake}
              onValueChange={(val) => updateSettings({ motionKeepAwake: val })}
              trackColor={{ false: "#1e293b", true: "#10b981" }}
              thumbColor={settings.motionKeepAwake ? "#f8fafc" : "#64748b"}
            />
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-slate-800/60">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-xs">Screen-Off Background Recording</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5">
                Uses a persistent foreground notification when background location is granted.
              </Text>
            </View>
            <Switch
              value={settings.motionBackgroundTracking}
              onValueChange={(val) => updateSettings({ motionBackgroundTracking: val })}
              trackColor={{ false: "#1e293b", true: "#10b981" }}
              thumbColor={settings.motionBackgroundTracking ? "#f8fafc" : "#64748b"}
            />
          </View>

          <View className="flex-row gap-2 pt-2 border-t border-slate-800/60">
            <TouchableOpacity
              onPress={handleExportTripsCsv}
              className="flex-1 flex-row items-center justify-center gap-1.5 bg-slate-950 border border-slate-700 active:bg-slate-800 py-2.5 rounded-xl"
            >
              <Share2 size={14} color="#38bdf8" />
              <Text className="text-slate-200 font-bold text-[11px] uppercase">Export Trips</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleClearTrips}
              disabled={tripCount === 0}
              className={`flex-1 flex-row items-center justify-center gap-1.5 border py-2.5 rounded-xl ${
                tripCount === 0
                  ? "bg-slate-950/40 border-slate-800/50 opacity-40"
                  : "bg-rose-500/10 border-rose-500/30 active:bg-rose-500/20"
              }`}
            >
              <Trash2 size={14} color="#f43f5e" />
              <Text className="text-rose-400 font-bold text-[11px] uppercase">Clear Trips</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Speed Test Server */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 10 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="p-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/25">
                <Server size={14} color="#818cf8" />
              </View>
              <Text className="text-slate-100 font-bold text-sm">Speed Test Server</Text>
            </View>
            {savedNotice === "server" ? (
              <View className="flex-row items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <Check size={10} color="#10b981" />
                <Text className="text-[9px] font-bold text-emerald-400 uppercase">Saved</Text>
              </View>
            ) : (
              <View className="bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-full">
                <Text className="text-[9px] font-bold text-indigo-300 uppercase">
                  {isCustomServer ? "Custom" : "Cloudflare"}
                </Text>
              </View>
            )}
          </View>
          <Text className="text-slate-500 text-[10px] leading-relaxed">
            Optional HTTPS endpoints. Leave blank to use Cloudflare Edge automatically.
          </Text>
          <TextInput
            value={dlInput}
            onChangeText={setDlInput}
            placeholder="Download URL (https://...)"
            placeholderTextColor="#475569"
            autoCapitalize="none"
            autoCorrect={false}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-[11px]"
          />
          <TextInput
            value={ulInput}
            onChangeText={setUlInput}
            placeholder="Upload URL (https://...)"
            placeholderTextColor="#475569"
            autoCapitalize="none"
            autoCorrect={false}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-[11px]"
          />
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={saveCustomServer}
              className="flex-1 bg-indigo-500 active:bg-indigo-600 py-2.5 rounded-xl items-center"
            >
              <Text className="text-white font-bold text-xs uppercase tracking-wider">Save Endpoints</Text>
            </TouchableOpacity>
            {isCustomServer && (
              <TouchableOpacity
                onPress={revertToCloudflare}
                className="px-3.5 bg-slate-950 border border-slate-700 active:bg-slate-800 py-2.5 rounded-xl items-center justify-center"
              >
                <Text className="text-slate-300 font-bold text-[10px] uppercase">Use Default</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Privacy & Security */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
          <View className="flex-row items-center gap-2">
            <View className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25">
              <Shield size={14} color="#10b981" />
            </View>
            <Text className="text-slate-100 font-bold text-sm">Privacy & Security</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-xs">Public IP / ISP Lookup</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5 leading-relaxed">
                Off by default. Queries api.ipify.org & ipwho.is on the Speed tab only when enabled.
              </Text>
            </View>
            <Switch
              value={settings.enableIspLookup}
              onValueChange={(val) => updateSettings({ enableIspLookup: val })}
              trackColor={{ false: "#1e293b", true: "#10b981" }}
              thumbColor={settings.enableIspLookup ? "#f8fafc" : "#64748b"}
            />
          </View>
          <View className="flex-row flex-wrap gap-1.5 pt-2 border-t border-slate-800/60">
            {["Zero Analytics", "HTTPS Only", "No Cloud Backup"].map((badge) => (
              <View
                key={badge}
                className="flex-row items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full"
              >
                <Lock size={9} color="#10b981" />
                <Text className="text-[9px] font-bold text-emerald-400">{badge}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Data & Export */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 10 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="p-1.5 rounded-lg bg-violet-500/15 border border-violet-500/25">
                <Database size={14} color="#a78bfa" />
              </View>
              <Text className="text-slate-100 font-bold text-sm">Data & Export</Text>
            </View>
            <View className="bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-full">
              <Text className="text-[10px] font-mono text-slate-300">{recordCount} saved</Text>
            </View>
          </View>

          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={handleExportCsv}
              className="flex-1 flex-row items-center justify-center gap-1.5 bg-slate-950 border border-slate-700 active:bg-slate-800 py-2.5 rounded-xl"
            >
              <Share2 size={14} color="#38bdf8" />
              <Text className="text-slate-200 font-bold text-[11px] uppercase">Export CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleExportJson}
              className="flex-1 flex-row items-center justify-center gap-1.5 bg-slate-950 border border-slate-700 active:bg-slate-800 py-2.5 rounded-xl"
            >
              <FileJson size={14} color="#a78bfa" />
              <Text className="text-slate-200 font-bold text-[11px] uppercase">Export JSON</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleClearData}
            disabled={recordCount === 0}
            className={`flex-row items-center justify-center gap-2 border py-2.5 rounded-xl ${
              recordCount === 0
                ? "bg-slate-950/40 border-slate-800/50 opacity-40"
                : "bg-rose-500/10 border-rose-500/30 active:bg-rose-500/20"
            }`}
          >
            <Trash2 size={14} color="#f43f5e" />
            <Text className="text-rose-400 font-bold text-[11px] uppercase">Clear Speed History</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Links */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
          <Link href="/privacy" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between border-b border-slate-800/70 active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/25">
                  <Shield size={15} color="#22C55E" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">Privacy centre</Text>
                  <Text className="text-slate-500 text-[10px]">Retention, integrity check, encryption status</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#64748b" />
            </TouchableOpacity>
          </Link>
          <Link href="/tools" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between border-b border-slate-800/70 active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/25">
                  <Wrench size={15} color="#818cf8" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">Network Tools</Text>
                  <Text className="text-slate-500 text-[10px]">Ping/Loss, DNS benchmark & Traceroute</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#64748b" />
            </TouchableOpacity>
          </Link>
          <Link href="/manual" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between border-b border-slate-800/70 active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/25">
                  <BookOpen size={15} color="#0ea5e9" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">User Manual</Text>
                  <Text className="text-slate-500 text-[10px]">Offline guide to every feature & band</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#38bdf8" />
            </TouchableOpacity>
          </Link>
          <Link href="/about" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-slate-800 border border-slate-700">
                  <Info size={15} color="#94a3b8" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">About NetPilot</Text>
                  <Text className="text-slate-500 text-[10px]">v{pkg.version} • Runtime, privacy & GitHub</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#64748b" />
            </TouchableOpacity>
          </Link>
        </View>

        <TouchableOpacity onPress={handleReset} className="flex-row items-center justify-center gap-1.5 py-2">
          <RotateCcw size={13} color="#64748b" />
          <Text className="text-slate-500 font-semibold text-xs">Reset All Settings to Defaults</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
