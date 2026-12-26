import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking } from "react-native";
import { Link } from "expo-router";
import * as Device from "expo-device";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import {
  Shield,
  Zap,
  BookOpen,
  ChevronRight,
  Cpu,
  Radio,
  Wifi,
  Gauge,
  Lock,
  Navigation,
  ExternalLink,
  Settings,
  Wrench,
} from "lucide-react-native";
import pkg from "../../package.json";

const REPO_URL = "https://github.com/mdasifj625/netpilot";
const ISSUES_URL = `${REPO_URL}/issues`;

export default function AboutScreen() {
  const expoVersion = pkg.dependencies.expo.replace(/^[^\d]*/, "");
  const rnVersion = pkg.dependencies["react-native"].replace(/^[^\d]*/, "");

  const openUrl = (url: string) => {
    if (!url.startsWith("https://")) return;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}>
        {/* Hero Header */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-6 items-center relative overflow-hidden">
          <View className="absolute -top-12 w-56 h-56 opacity-25">
            <Svg width="100%" height="100%">
              <Defs>
                <RadialGradient id="aboutGlow" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0%" stopColor="#0ea5e9" stopOpacity="1" />
                  <Stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx="50%" cy="50%" r="50%" fill="url(#aboutGlow)" />
            </Svg>
          </View>

          <View className="w-20 h-20 bg-slate-950 rounded-3xl border border-sky-500/30 items-center justify-center mb-4">
            <Zap size={38} color="#0ea5e9" />
          </View>
          <View className="flex-row items-center gap-2">
            <Text className="text-2xl font-black text-slate-50 tracking-tight">NetPilot</Text>
            <View className="bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-full">
              <Text className="text-sky-400 font-mono text-[10px] font-black">v{pkg.version}</Text>
            </View>
          </View>
          <Text className="text-slate-400 text-xs text-center mt-1.5 leading-relaxed max-w-[270px]">
            On-device Android network diagnostics & GPS speedometer powered by native Kotlin modules.
          </Text>
        </View>

        {/* Core Capabilities Grid */}
        <View className="flex-row flex-wrap gap-2.5">
          {[
            { Icon: Radio, color: "#0ea5e9", title: "Dual-SIM 5G/LTE", sub: "SA/NSA, bands & neighbors" },
            { Icon: Wifi, color: "#2dd4bf", title: "Wi-Fi 4–7 & LAN", sub: "Spectrum, ports & WoL" },
            { Icon: Gauge, color: "#ec4899", title: "Speed & Bloat", sub: "Multi-stream OkHttp" },
            { Icon: Lock, color: "#10b981", title: "Private by Default", sub: "Zero ads or trackers" },
          ].map(({ Icon, color, title, sub }) => (
            <View
              key={title}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5"
              style={{ width: "48.3%", flexGrow: 1 }}
            >
              <Icon size={17} color={color} />
              <Text className="text-slate-100 font-bold text-xs mt-2">{title}</Text>
              <Text className="text-slate-500 text-[10px] mt-0.5">{sub}</Text>
            </View>
          ))}
        </View>

        <View className="bg-slate-900 border border-amber-500/25 rounded-2xl p-3.5 flex-row items-center gap-3">
          <View className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30">
            <Navigation size={16} color="#fbbf24" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-100 font-bold text-xs">GPS Speedometer & Trip Logger</Text>
            <Text className="text-slate-500 text-[10px] mt-0.5">
              Run, Cycle, Bike, Car & Train modes with HUD mirror, screen-off recording & GPX/CSV export.
            </Text>
          </View>
        </View>

        {/* Quick Navigation */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
          <Link href="/manual" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between border-b border-slate-800/70 active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/25">
                  <BookOpen size={16} color="#0ea5e9" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">User Manual</Text>
                  <Text className="text-slate-500 text-[10px]">Offline guide to every feature & band</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#38bdf8" />
            </TouchableOpacity>
          </Link>

          <Link href="/tools" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between border-b border-slate-800/70 active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/25">
                  <Wrench size={16} color="#818cf8" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">Network Tools</Text>
                  <Text className="text-slate-500 text-[10px]">Ping/Loss, DNS benchmark & Traceroute</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#64748b" />
            </TouchableOpacity>
          </Link>

          <Link href="/settings" asChild>
            <TouchableOpacity className="px-4 py-3.5 flex-row items-center justify-between active:bg-slate-800">
              <View className="flex-row items-center gap-3">
                <View className="p-2 rounded-xl bg-slate-800 border border-slate-700">
                  <Settings size={16} color="#94a3b8" />
                </View>
                <View>
                  <Text className="text-slate-100 font-bold text-xs">Settings</Text>
                  <Text className="text-slate-500 text-[10px]">Ping target, privacy, custom servers & export</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#64748b" />
            </TouchableOpacity>
          </Link>
        </View>

        {/* Runtime & Stack */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 10 }}>
          <View className="flex-row items-center gap-2">
            <Cpu size={15} color="#a78bfa" />
            <Text className="text-slate-100 font-bold text-sm">Runtime & Stack</Text>
          </View>
          <View className="flex-row flex-wrap border-t border-slate-800/70 pt-3" style={{ rowGap: 10 }}>
            <View className="w-1/2 pr-2">
              <Text className="text-[9px] font-bold uppercase text-slate-500">Expo SDK</Text>
              <Text className="text-xs font-mono font-bold text-slate-200 mt-0.5">{expoVersion}</Text>
            </View>
            <View className="w-1/2 pl-2">
              <Text className="text-[9px] font-bold uppercase text-slate-500">React Native</Text>
              <Text className="text-xs font-mono font-bold text-slate-200 mt-0.5">{rnVersion}</Text>
            </View>
            <View className="w-1/2 pr-2">
              <Text className="text-[9px] font-bold uppercase text-slate-500">Android API</Text>
              <Text className="text-xs font-mono font-bold text-slate-200 mt-0.5">
                {Device.platformApiLevel ? `API ${Device.platformApiLevel}` : "Web Preview"}
              </Text>
            </View>
            <View className="w-1/2 pl-2">
              <Text className="text-[9px] font-bold uppercase text-slate-500">Local Storage</Text>
              <Text className="text-xs font-mono font-bold text-slate-200 mt-0.5">SQLite + MMKV</Text>
            </View>
          </View>
        </View>

        {/* Privacy & Security */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 8 }}>
          <View className="flex-row items-center gap-2">
            <Shield size={15} color="#10b981" />
            <Text className="text-slate-100 font-bold text-sm">Privacy & Security</Text>
          </View>
          <Text className="text-slate-400 text-xs leading-5">
            No ads, no analytics SDKs, no background tracking, HTTPS enforced, and Android backups disabled. External
            traffic happens only for active tests:
          </Text>
          <View style={{ gap: 4 }} className="pt-1">
            <Text className="text-slate-400 text-[11px]">
              • Dashboard ping → your configured host (default 1.1.1.1)
            </Text>
            <Text className="text-slate-400 text-[11px]">• Speed Test → Cloudflare Edge (or custom HTTPS URLs)</Text>
            <Text className="text-slate-400 text-[11px]">
              • Optional ISP lookup (off by default) → ipify & ipwho.is
            </Text>
          </View>
        </View>

        {/* Open Source Links */}
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            onPress={() => openUrl(REPO_URL)}
            className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-2xl py-3 flex-row items-center justify-center gap-1.5"
          >
            <ExternalLink size={13} color="#38bdf8" />
            <Text className="text-slate-200 font-bold text-xs">GitHub</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => openUrl(ISSUES_URL)}
            className="flex-1 bg-slate-900 border border-slate-800 active:bg-slate-800 rounded-2xl py-3 flex-row items-center justify-center gap-1.5"
          >
            <ExternalLink size={13} color="#a78bfa" />
            <Text className="text-slate-200 font-bold text-xs">Report Issue</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-center text-[10px] text-slate-600 font-semibold mt-1">
          Open-Source • MIT License • Made with Expo & Kotlin
        </Text>
      </ScrollView>
    </View>
  );
}
