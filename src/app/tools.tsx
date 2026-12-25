import React, { useState, useCallback, useRef } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import Svg, { Polyline } from "react-native-svg";
import { Activity, Globe, Route, ArrowDown, ArrowUp, Play, Copy } from "lucide-react-native";
import {
  benchmarkDns,
  pingHost,
  runTraceroute,
  type DnsBenchmarkResult,
  type PingHostResult,
  type TracerouteHop,
} from "../../modules/lan-scanner";
import { getNetworkDetails } from "../../modules/cellular-diagnostics";
import { copyToClipboard } from "../../modules/network-intent";
import { formatBytes, formatRate } from "../utils/networkMath";

type ToolTab = "ping" | "dns" | "trace";

const DNS_PROVIDERS: { name: string; ip: string }[] = [
  { name: "Cloudflare", ip: "1.1.1.1" },
  { name: "Google DNS", ip: "8.8.8.8" },
  { name: "Quad9", ip: "9.9.9.9" },
  { name: "AdGuard DNS", ip: "94.140.14.14" },
];

export default function ToolsScreen() {
  const [activeTool, setActiveTool] = useState<ToolTab>("ping");
  const [targetHost, setTargetHost] = useState("1.1.1.1");
  const [dnsDomain, setDnsDomain] = useState("cloudflare.com");
  const [gatewayIp, setGatewayIp] = useState<string | null>(null);
  const [ispDnsIp, setIspDnsIp] = useState<string | null>(null);
  const [transportLabel, setTransportLabel] = useState<string>("Unknown");
  const [ifaceName, setIfaceName] = useState<string>("—");

  const [throughput, setThroughput] = useState<{
    rxBps: number;
    txBps: number;
    peakRxBps: number;
    peakTxBps: number;
    totalRx: number | null;
    totalTx: number | null;
    mobileRx: number | null;
    mobileTx: number | null;
  }>({
    rxBps: 0,
    txBps: 0,
    peakRxBps: 0,
    peakTxBps: 0,
    totalRx: null,
    totalTx: null,
    mobileRx: null,
    mobileTx: null,
  });
  const [rateHistory, setRateHistory] = useState<{ rx: number[]; tx: number[] }>({ rx: [], tx: [] });

  const [isRunningPing, setIsRunningPing] = useState(false);
  const [pingResult, setPingResult] = useState<PingHostResult | null>(null);

  const [isRunningDns, setIsRunningDns] = useState(false);
  const [dnsResults, setDnsResults] = useState<DnsBenchmarkResult[]>([]);

  const [isRunningTrace, setIsRunningTrace] = useState(false);
  const [traceHops, setTraceHops] = useState<TracerouteHop[]>([]);

  const prevRef = useRef<{ rx: number; tx: number; ts: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      const sample = () => {
        const net = getNetworkDetails();
        if (!net) return;
        setGatewayIp(net.gateway);
        setTransportLabel((net.activeTransport || "unknown").toUpperCase());
        setIfaceName(net.interfaceName || "—");
        const firstDns = net.dns?.split(",")[0]?.trim() || null;
        setIspDnsIp(firstDns && !firstDns.includes(":") ? firstDns : null);

        if (net.rxBytes != null && net.txBytes != null) {
          const now = Date.now();
          const prev = prevRef.current;
          if (prev && now > prev.ts) {
            const dt = (now - prev.ts) / 1000;
            const rxBps = Math.max(0, (net.rxBytes - prev.rx) / dt);
            const txBps = Math.max(0, (net.txBytes - prev.tx) / dt);
            setThroughput((old) => ({
              rxBps,
              txBps,
              peakRxBps: Math.max(old.peakRxBps, rxBps),
              peakTxBps: Math.max(old.peakTxBps, txBps),
              totalRx: net.rxBytes ?? null,
              totalTx: net.txBytes ?? null,
              mobileRx: net.mobileRxBytes ?? null,
              mobileTx: net.mobileTxBytes ?? null,
            }));
            setRateHistory((h) => ({
              rx: [...h.rx.slice(-19), rxBps],
              tx: [...h.tx.slice(-19), txBps],
            }));
          } else {
            setThroughput((old) => ({
              ...old,
              totalRx: net.rxBytes ?? null,
              totalTx: net.txBytes ?? null,
              mobileRx: net.mobileRxBytes ?? null,
              mobileTx: net.mobileTxBytes ?? null,
            }));
          }
          prevRef.current = { rx: net.rxBytes, tx: net.txBytes, ts: now };
        }
      };
      sample();
      const id = setInterval(sample, 1500);
      return () => clearInterval(id);
    }, [])
  );

  const handleRunPing = async (overrideHost?: string) => {
    const host = (overrideHost ?? targetHost).trim();
    if (!host) return;
    setTargetHost(host);
    setIsRunningPing(true);
    setPingResult(null);
    try {
      const res = await pingHost(host, 6);
      setPingResult(res);
    } catch {
      Alert.alert("Ping Failed", "Could not run ping diagnostics.");
    } finally {
      setIsRunningPing(false);
    }
  };

  const handleRunDns = async () => {
    const domain = dnsDomain.trim() || "cloudflare.com";
    const servers = [...(ispDnsIp ? [ispDnsIp] : []), ...DNS_PROVIDERS.map((p) => p.ip)].filter(
      (v, idx, arr) => arr.indexOf(v) === idx
    );

    setIsRunningDns(true);
    setDnsResults([]);
    try {
      const res = await benchmarkDns(domain, servers);
      setDnsResults([...res].sort((a, b) => (a.ok ? a.latencyMs : 99999) - (b.ok ? b.latencyMs : 99999)));
    } catch {
      Alert.alert("DNS Benchmark Failed", "Could not query DNS resolvers.");
    } finally {
      setIsRunningDns(false);
    }
  };

  const handleRunTrace = async () => {
    const host = targetHost.trim();
    if (!host) return;
    setIsRunningTrace(true);
    setTraceHops([]);
    try {
      const hops = await runTraceroute(host, 15);
      setTraceHops(hops);
    } catch {
      Alert.alert("Traceroute Failed", "Could not complete traceroute.");
    } finally {
      setIsRunningTrace(false);
    }
  };

  const getDnsLabel = (ip: string) => {
    const known = DNS_PROVIDERS.find((p) => p.ip === ip);
    if (known) return known.name;
    if (ip === ispDnsIp) return "Active Network DNS";
    return "Resolver";
  };

  const wifiTotalRx =
    throughput.totalRx !== null && throughput.mobileRx !== null
      ? Math.max(0, throughput.totalRx - throughput.mobileRx)
      : null;
  const wifiTotalTx =
    throughput.totalTx !== null && throughput.mobileTx !== null
      ? Math.max(0, throughput.totalTx - throughput.mobileTx)
      : null;
  const maxSpark = Math.max(1024, ...rateHistory.rx, ...rateHistory.tx);

  return (
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      <ScrollView className="flex-1 px-4" contentContainerStyle={{ paddingTop: 16, paddingBottom: 40, gap: 14 }}>
        {/* Live Traffic Monitor Card */}
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Live Traffic Monitor
            </Text>
            <View className="bg-slate-950 border border-slate-800 px-2.5 py-0.5 rounded-full">
              <Text className="text-[9px] font-mono font-bold text-sky-400">
                {transportLabel} • {ifaceName}
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between items-center">
            <View className="flex-1">
              <View className="flex-row items-center gap-1">
                <ArrowDown size={13} color="#0ea5e9" />
                <Text className="text-[10px] font-bold text-slate-500 uppercase">Download</Text>
              </View>
              <Text className="text-slate-100 font-mono font-black text-base mt-0.5">
                {formatRate(throughput.rxBps)}
              </Text>
              <Text className="text-slate-500 font-mono text-[10px] mt-0.5">
                Peak {formatRate(throughput.peakRxBps)}
              </Text>
            </View>

            <View className="w-[1px] h-11 bg-slate-800 mx-3" />

            <View className="flex-1 items-end">
              <View className="flex-row items-center gap-1">
                <Text className="text-[10px] font-bold text-slate-500 uppercase">Upload</Text>
                <ArrowUp size={13} color="#ec4899" />
              </View>
              <Text className="text-slate-100 font-mono font-black text-base mt-0.5">
                {formatRate(throughput.txBps)}
              </Text>
              <Text className="text-slate-500 font-mono text-[10px] mt-0.5">
                Peak {formatRate(throughput.peakTxBps)}
              </Text>
            </View>
          </View>

          {rateHistory.rx.length >= 2 && (
            <View className="h-12 bg-slate-950/70 border border-slate-800/60 rounded-xl px-1 justify-end overflow-hidden">
              <Svg width="100%" height="100%" viewBox="0 0 300 44" preserveAspectRatio="none">
                <Polyline
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  points={rateHistory.rx
                    .map((v, i) => `${(i / (rateHistory.rx.length - 1)) * 300},${40 - (v / maxSpark) * 34}`)
                    .join(" ")}
                />
                <Polyline
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  opacity={0.85}
                  points={rateHistory.tx
                    .map((v, i) => `${(i / (rateHistory.tx.length - 1)) * 300},${40 - (v / maxSpark) * 34}`)
                    .join(" ")}
                />
              </Svg>
            </View>
          )}

          {/* Since-boot cumulative breakdown */}
          <View className="flex-row border-t border-slate-800/70 pt-2.5">
            <View className="flex-1">
              <Text className="text-[9px] font-bold uppercase text-slate-500">Wi-Fi / Other (Boot)</Text>
              <Text className="text-slate-300 font-mono text-[10px] mt-0.5">
                ↓ {formatBytes(wifiTotalRx)} • ↑ {formatBytes(wifiTotalTx)}
              </Text>
            </View>
            <View className="flex-1 items-end">
              <Text className="text-[9px] font-bold uppercase text-slate-500">Mobile Data (Boot)</Text>
              <Text className="text-slate-300 font-mono text-[10px] mt-0.5">
                ↓ {formatBytes(throughput.mobileRx)} • ↑ {formatBytes(throughput.mobileTx)}
              </Text>
            </View>
          </View>
        </View>

        {/* Sub-tool tabs */}
        <View className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1">
          {[
            { id: "ping" as ToolTab, label: "Ping", Icon: Activity },
            { id: "dns" as ToolTab, label: "DNS Bench", Icon: Globe },
            { id: "trace" as ToolTab, label: "Traceroute", Icon: Route },
          ].map(({ id, label, Icon }) => {
            const active = activeTool === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setActiveTool(id)}
                className={`flex-1 flex-row items-center justify-center py-2.5 rounded-lg gap-1.5 ${
                  active ? "bg-sky-500" : "bg-transparent"
                }`}
              >
                <Icon size={14} color={active ? "#ffffff" : "#94a3b8"} />
                <Text className={`font-bold text-xs ${active ? "text-white" : "text-slate-400"}`}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTool === "ping" && (
          <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
            <Text className="text-slate-200 font-bold text-sm">ICMP / TCP Ping & Packet Loss</Text>
            <View className="flex-row gap-2">
              <TextInput
                value={targetHost}
                onChangeText={setTargetHost}
                placeholder="1.1.1.1 or google.com"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs"
              />
              <TouchableOpacity
                onPress={() => handleRunPing()}
                disabled={isRunningPing}
                className="bg-sky-500 active:bg-sky-600 px-4 rounded-xl items-center justify-center flex-row gap-1.5"
              >
                {isRunningPing ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Play size={13} color="#ffffff" />
                    <Text className="text-white font-bold text-xs uppercase">Run</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View className="flex-row flex-wrap gap-2">
              {[
                gatewayIp ? { label: "Gateway", host: gatewayIp } : null,
                { label: "1.1.1.1", host: "1.1.1.1" },
                { label: "8.8.8.8", host: "8.8.8.8" },
                { label: "google.com", host: "google.com" },
              ]
                .filter((x): x is { label: string; host: string } => x !== null)
                .map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    onPress={() => handleRunPing(preset.host)}
                    className="px-3 py-1 rounded-full bg-slate-950 border border-slate-800"
                  >
                    <Text className="text-slate-400 text-[11px] font-semibold">{preset.label}</Text>
                  </TouchableOpacity>
                ))}
            </View>

            {pingResult && (
              <View className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4" style={{ gap: 12 }}>
                <View className="flex-row justify-between items-center">
                  <Text className="text-slate-300 font-mono text-xs font-bold">{pingResult.host}</Text>
                  <View
                    className={`px-2.5 py-0.5 rounded-full ${
                      pingResult.lossPercent === 0 ? "bg-emerald-500/15" : "bg-rose-500/15"
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        pingResult.lossPercent === 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {pingResult.lossPercent.toFixed(0)}% Loss ({pingResult.received}/{pingResult.transmitted})
                    </Text>
                  </View>
                </View>

                <View className="flex-row justify-between">
                  {[
                    { label: "Min", val: pingResult.minMs },
                    { label: "Avg", val: pingResult.avgMs },
                    { label: "Max", val: pingResult.maxMs },
                    { label: "Jitter", val: pingResult.jitterMs },
                  ].map((m) => (
                    <View key={m.label} className="items-center flex-1">
                      <Text className="text-slate-500 text-[10px] uppercase font-bold">{m.label}</Text>
                      <Text className="text-slate-100 font-mono font-black text-sm mt-0.5">
                        {m.val >= 0 ? m.val.toFixed(1) : "—"}
                      </Text>
                      <Text className="text-slate-600 text-[9px]">ms</Text>
                    </View>
                  ))}
                </View>

                {pingResult.samples.length > 0 && (
                  <Text className="text-slate-500 font-mono text-[10px] text-center">
                    Samples: {pingResult.samples.map((s) => `${s.toFixed(1)}ms`).join(" • ")}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {activeTool === "dns" && (
          <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
            <Text className="text-slate-200 font-bold text-sm">DNS Resolver Speed Benchmark</Text>
            <View className="flex-row gap-2">
              <TextInput
                value={dnsDomain}
                onChangeText={setDnsDomain}
                placeholder="cloudflare.com"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs"
              />
              <TouchableOpacity
                onPress={handleRunDns}
                disabled={isRunningDns}
                className="bg-sky-500 active:bg-sky-600 px-4 rounded-xl items-center justify-center flex-row gap-1.5"
              >
                {isRunningDns ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Play size={13} color="#ffffff" />
                    <Text className="text-white font-bold text-xs uppercase">Test</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {dnsResults.length > 0 && (
              <View style={{ gap: 8 }}>
                {dnsResults.map((res, idx) => (
                  <TouchableOpacity
                    key={res.server}
                    onPress={() => {
                      copyToClipboard(res.server);
                      Alert.alert("Copied", `${res.server} copied to clipboard.`);
                    }}
                    className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3 flex-row justify-between items-center"
                  >
                    <View className="flex-1 pr-3">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-slate-200 font-bold text-xs">{getDnsLabel(res.server)}</Text>
                        {idx === 0 && res.ok && (
                          <View className="bg-emerald-500/15 px-2 py-0.5 rounded-full">
                            <Text className="text-emerald-400 text-[9px] font-black uppercase">Fastest</Text>
                          </View>
                        )}
                      </View>
                      <View className="flex-row items-center gap-1 mt-0.5">
                        <Text className="text-slate-500 font-mono text-[10px]">{res.server}</Text>
                        <Copy size={10} color="#475569" />
                      </View>
                    </View>
                    <Text
                      className={`font-mono font-black text-sm ${
                        !res.ok ? "text-rose-400" : idx === 0 ? "text-emerald-400" : "text-sky-400"
                      }`}
                    >
                      {res.ok ? `${res.latencyMs.toFixed(1)} ms` : "Timeout"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTool === "trace" && (
          <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4" style={{ gap: 12 }}>
            <Text className="text-slate-200 font-bold text-sm">Hop-by-Hop Traceroute</Text>
            <View className="flex-row gap-2">
              <TextInput
                value={targetHost}
                onChangeText={setTargetHost}
                placeholder="1.1.1.1 or example.com"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono text-xs"
              />
              <TouchableOpacity
                onPress={handleRunTrace}
                disabled={isRunningTrace}
                className="bg-sky-500 active:bg-sky-600 px-4 rounded-xl items-center justify-center flex-row gap-1.5"
              >
                {isRunningTrace ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Play size={13} color="#ffffff" />
                    <Text className="text-white font-bold text-xs uppercase">Trace</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {traceHops.length > 0 && (
              <View style={{ gap: 6 }}>
                {traceHops.map((hop) => (
                  <View
                    key={hop.ttl}
                    className={`flex-row items-center justify-between px-3 py-2 rounded-xl border ${
                      hop.reached ? "bg-emerald-500/10 border-emerald-500/30" : "bg-slate-950/50 border-slate-800/60"
                    }`}
                  >
                    <Text className="text-slate-500 font-mono text-xs w-7">{hop.ttl}.</Text>
                    <View className="flex-1 pr-2">
                      <Text className="text-slate-200 font-mono text-xs">{hop.ip || "* * *"}</Text>
                      {!!hop.hostname && (
                        <Text className="text-slate-500 text-[10px]" numberOfLines={1}>
                          {hop.hostname}
                        </Text>
                      )}
                    </View>
                    <Text
                      className={`font-mono text-xs font-bold ${hop.rttMs >= 0 ? "text-sky-400" : "text-slate-600"}`}
                    >
                      {hop.rttMs >= 0 ? `${hop.rttMs.toFixed(1)} ms` : "—"}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
