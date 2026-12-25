import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Link } from "expo-router";
import { Info, Shield, Zap, BookOpen, ChevronRight } from "lucide-react-native";
import pkg from "../../package.json";

export default function AboutScreen() {
  const expoVersion = pkg.dependencies.expo.replace(/^[^\d]*/, "");

  return (
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
        <View className="items-center justify-center my-8">
          <View className="w-24 h-24 bg-slate-900 rounded-3xl border border-slate-800 items-center justify-center mb-6 shadow-2xl">
            <Zap size={48} color="#0ea5e9" />
          </View>
          <Text className="text-3xl font-black text-slate-50 tracking-tight">NetPilot</Text>
          <Text className="text-sky-400 font-bold text-sm tracking-widest uppercase mt-2">
            Network Diagnostics & Telemetry
          </Text>
        </View>

        {/* User Manual Shortcut */}
        <Link href="/manual" asChild>
          <TouchableOpacity className="bg-slate-900 border border-sky-500/30 active:bg-slate-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-3.5 flex-1 pr-3">
              <View className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-500/25">
                <BookOpen size={20} color="#0ea5e9" />
              </View>
              <View className="flex-1">
                <Text className="text-slate-100 font-bold text-base">User Manual</Text>
                <Text className="text-slate-400 text-xs mt-0.5">Complete offline guide to every feature & flow</Text>
              </View>
            </View>
            <ChevronRight size={18} color="#38bdf8" />
          </TouchableOpacity>
        </Link>

        <View className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 mb-4">
          <View className="flex-row items-center gap-3 mb-3">
            <Info size={20} color="#94a3b8" />
            <Text className="text-slate-200 font-bold text-base">App Information</Text>
          </View>
          <View className="flex-row justify-between py-3 border-b border-slate-800/60">
            <Text className="text-slate-400">Version</Text>
            <Text className="text-slate-100 font-bold">{pkg.version}</Text>
          </View>
          <View className="flex-row justify-between py-3 border-b border-slate-800/60">
            <Text className="text-slate-400">Expo Runtime</Text>
            <Text className="text-slate-100 font-bold">{expoVersion}</Text>
          </View>
          <View className="flex-row justify-between py-3 border-b border-slate-800/60">
            <Text className="text-slate-400">Telemetry Engine</Text>
            <Text className="text-slate-100 font-bold">Native Kotlin Modules</Text>
          </View>
          <View className="flex-row justify-between py-3">
            <Text className="text-slate-400">Storage</Text>
            <Text className="text-slate-100 font-bold">SQLite + MMKV (Local)</Text>
          </View>
        </View>

        <View className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 mb-6">
          <View className="flex-row items-center gap-3 mb-2">
            <Shield size={20} color="#10b981" />
            <Text className="text-slate-200 font-bold text-base">Privacy & Network Activity</Text>
          </View>
          <Text className="text-slate-400 text-sm leading-relaxed mt-2">
            NetPilot contains zero ads, trackers, or analytics SDKs. All diagnostic history stays strictly on-device.
            External requests occur only for active tests you initiate or configure:
          </Text>
          <View className="mt-3 gap-1.5">
            <Text className="text-slate-400 text-xs">• Dashboard ping → your configured host (default 1.1.1.1)</Text>
            <Text className="text-slate-400 text-xs">• Speed Test → Cloudflare Edge (or your custom URLs)</Text>
            <Text className="text-slate-400 text-xs">
              • Optional ISP Lookup (Off by default) → api.ipify.org & ipwho.is
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
