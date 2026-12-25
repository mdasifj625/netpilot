import React, { useState } from "react";
import { View, Text, ScrollView, Switch, TextInput, TouchableOpacity, Alert, Share } from "react-native";
import { Link } from "expo-router";
import { Sliders, Shield, Database, RotateCcw, Share2, Trash2, BookOpen, ChevronRight } from "lucide-react-native";
import { useAppStore } from "../store/useAppStore";
import { clearSpeedTestHistory, fetchSpeedTestHistory, historyToCsv } from "../database/speedHistoryRepo";

const POLL_OPTIONS = [
  { label: "2s", value: 2000 },
  { label: "5s", value: 5000 },
  { label: "10s", value: 10000 },
  { label: "30s", value: 30000 },
];

export default function SettingsScreen() {
  const { settings, updateSettings, resetSettings } = useAppStore();
  const [pingInput, setPingInput] = useState(settings.customPingTarget);
  const [dlInput, setDlInput] = useState(settings.customDownloadUrl);
  const [ulInput, setUlInput] = useState(settings.customUploadUrl);

  const savePingTarget = () => {
    const clean = pingInput.trim() || "1.1.1.1";
    updateSettings({ customPingTarget: clean });
    setPingInput(clean);
    Alert.alert("Saved", `Dashboard ping target set to ${clean}.`);
  };

  const saveCustomServer = () => {
    const dl = dlInput.trim();
    const ul = ulInput.trim();
    if ((dl && !/^https:\/\//i.test(dl)) || (ul && !/^https:\/\//i.test(ul))) {
      Alert.alert("HTTPS Required", "For security, custom endpoints must use https:// (cleartext HTTP is disabled).");
      return;
    }
    updateSettings({
      customDownloadUrl: dl,
      customUploadUrl: ul,
      selectedServerId: dl && ul ? "custom" : "cloudflare-auto",
    });
    Alert.alert("Saved", dl && ul ? "Custom speed test endpoints enabled." : "Reverted to Cloudflare Edge.");
  };

  const handleExportCsv = async () => {
    try {
      const rows = await fetchSpeedTestHistory(500);
      if (rows.length === 0) {
        Alert.alert("Nothing to Export", "Run at least one speed test first.");
        return;
      }
      const csv = historyToCsv(rows);
      await Share.share({
        title: "NetPilot Speed Test History (CSV)",
        message: csv,
      });
    } catch {
      Alert.alert("Export Failed", "Could not share CSV history.");
    }
  };

  const handleClearData = () => {
    Alert.alert("Clear Speed History", "Delete all saved speed test records from SQLite?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          await clearSpeedTestHistory();
          Alert.alert("Cleared", "All speed test records removed.");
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

  return (
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 18 }}>
        {/* Diagnostics Preferences */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5" style={{ gap: 16 }}>
          <View className="flex-row items-center gap-2.5">
            <Sliders size={18} color="#0ea5e9" />
            <Text className="text-slate-100 font-bold text-base">Diagnostics & UI</Text>
          </View>

          <View>
            <Text className="text-slate-400 text-xs font-semibold mb-2">Dashboard Ping Target (Host or IP)</Text>
            <View className="flex-row gap-2">
              <TextInput
                value={pingInput}
                onChangeText={setPingInput}
                placeholder="1.1.1.1"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs"
              />
              <TouchableOpacity
                onPress={savePingTarget}
                className="bg-sky-500 active:bg-sky-600 px-4 rounded-xl items-center justify-center"
              >
                <Text className="text-white font-bold text-xs uppercase">Save</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View>
            <Text className="text-slate-400 text-xs font-semibold mb-2">Telemetry Refresh Interval</Text>
            <View className="flex-row gap-2">
              {POLL_OPTIONS.map((opt) => {
                const active = settings.pollingIntervalMs === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => updateSettings({ pollingIntervalMs: opt.value })}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      active ? "bg-sky-500/20 border-sky-500" : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    <Text className={`text-xs font-bold ${active ? "text-sky-400" : "text-slate-400"}`}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-2 border-t border-slate-800/60">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-sm">Haptic Feedback</Text>
              <Text className="text-slate-500 text-[11px] mt-0.5">Subtle vibration on speed test milestones.</Text>
            </View>
            <Switch
              value={settings.enableHaptics}
              onValueChange={(val) => updateSettings({ enableHaptics: val })}
              trackColor={{ false: "#1e293b", true: "#0ea5e9" }}
              thumbColor={settings.enableHaptics ? "#f8fafc" : "#64748b"}
            />
          </View>
        </View>

        {/* Privacy */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5" style={{ gap: 12 }}>
          <View className="flex-row items-center gap-2.5">
            <Shield size={18} color="#10b981" />
            <Text className="text-slate-100 font-bold text-base">Privacy</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-slate-200 font-semibold text-sm">External Public IP / ISP Lookup</Text>
              <Text className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                Off by default. When enabled, the Speed tab queries api.ipify.org and ipwho.is to display your public IP
                and ISP name.
              </Text>
            </View>
            <Switch
              value={settings.enableIspLookup}
              onValueChange={(val) => updateSettings({ enableIspLookup: val })}
              trackColor={{ false: "#1e293b", true: "#10b981" }}
              thumbColor={settings.enableIspLookup ? "#f8fafc" : "#64748b"}
            />
          </View>
        </View>

        {/* Custom Speed Test Server */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5" style={{ gap: 12 }}>
          <Text className="text-slate-100 font-bold text-base">Custom Speed Test Endpoints</Text>
          <Text className="text-slate-500 text-[11px] leading-relaxed">
            Optional HTTPS endpoints. Leave blank to use Cloudflare Edge automatically.
          </Text>
          <View>
            <Text className="text-slate-400 text-[11px] font-semibold mb-1.5">Download URL</Text>
            <TextInput
              value={dlInput}
              onChangeText={setDlInput}
              placeholder="https://speed.cloudflare.com/__down?bytes=250000000"
              placeholderTextColor="#475569"
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-[11px]"
            />
          </View>
          <View>
            <Text className="text-slate-400 text-[11px] font-semibold mb-1.5">Upload URL</Text>
            <TextInput
              value={ulInput}
              onChangeText={setUlInput}
              placeholder="https://speed.cloudflare.com/__up"
              placeholderTextColor="#475569"
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-[11px]"
            />
          </View>
          <TouchableOpacity
            onPress={saveCustomServer}
            className="bg-indigo-500 active:bg-indigo-600 py-3 rounded-xl items-center mt-1"
          >
            <Text className="text-white font-bold text-xs uppercase tracking-wider">Save Server Endpoints</Text>
          </TouchableOpacity>
        </View>

        {/* Data Management */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5" style={{ gap: 12 }}>
          <View className="flex-row items-center gap-2.5">
            <Database size={18} color="#a78bfa" />
            <Text className="text-slate-100 font-bold text-base">Data Management</Text>
          </View>

          <TouchableOpacity
            onPress={handleExportCsv}
            className="flex-row items-center justify-center gap-2 bg-slate-950 border border-slate-700 active:bg-slate-800 py-3 rounded-xl"
          >
            <Share2 size={15} color="#38bdf8" />
            <Text className="text-slate-200 font-bold text-xs uppercase tracking-wider">Export History as CSV</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleClearData}
            className="flex-row items-center justify-center gap-2 bg-rose-500/10 border border-rose-500/30 active:bg-rose-500/20 py-3 rounded-xl"
          >
            <Trash2 size={15} color="#f43f5e" />
            <Text className="text-rose-400 font-bold text-xs uppercase tracking-wider">Clear Speed History</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleReset} className="flex-row items-center justify-center gap-2 py-2.5">
            <RotateCcw size={13} color="#64748b" />
            <Text className="text-slate-500 font-semibold text-xs">Reset All Settings to Defaults</Text>
          </TouchableOpacity>
        </View>

        <Link href="/manual" asChild>
          <TouchableOpacity className="bg-slate-900 border border-sky-500/30 active:bg-slate-800 rounded-3xl p-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-3">
              <View className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/25">
                <BookOpen size={18} color="#0ea5e9" />
              </View>
              <View>
                <Text className="text-slate-100 font-bold text-sm">Open User Manual</Text>
                <Text className="text-slate-500 text-[11px]">Searchable offline guide for all features</Text>
              </View>
            </View>
            <ChevronRight size={18} color="#38bdf8" />
          </TouchableOpacity>
        </Link>
      </ScrollView>
    </View>
  );
}
