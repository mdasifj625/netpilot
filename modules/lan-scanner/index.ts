import { DeviceEventEmitter, Platform } from "react-native";
import NativeLanScanner from "./src/specs/NativeLanScanner";

export interface DiscoveredDevice {
  ip: string;
  hostname: string | null;
  ping: number;
}

export interface PingHostResult {
  host: string;
  transmitted: number;
  received: number;
  icmpReceived?: number;
  tcpFallbackReceived?: number;
  lossPercent: number;
  icmpLossPercent?: number;
  minMs: number;
  avgMs: number;
  maxMs: number;
  jitterMs: number;
  samples: number[];
}

export interface DnsBenchmarkResult {
  server: string;
  latencyMs: number;
  ok: boolean;
}

export interface TracerouteHop {
  ttl: number;
  ip: string | null;
  hostname: string | null;
  rttMs: number;
  reached: boolean;
}

export const isNativeLanSupported = Platform.OS === "android" && NativeLanScanner !== null;

export function getSubnetCidr(): string | null {
  return isNativeLanSupported && NativeLanScanner ? NativeLanScanner.getSubnetCidr() : null;
}

export function startScan(): boolean {
  return isNativeLanSupported && NativeLanScanner ? NativeLanScanner.startScan() : false;
}

export function stopScan(): boolean {
  return isNativeLanSupported && NativeLanScanner ? NativeLanScanner.stopScan() : false;
}

export function addDeviceFoundListener(listener: (device: DiscoveredDevice) => void): { remove(): void } {
  return isNativeLanSupported ? DeviceEventEmitter.addListener("onDeviceFound", listener) : { remove: () => {} };
}

export function addScanProgressListener(listener: (event: { progress: number }) => void): { remove(): void } {
  return isNativeLanSupported ? DeviceEventEmitter.addListener("onScanProgress", listener) : { remove: () => {} };
}

export function addScanFinishedListener(listener: (event: { devicesCount: number }) => void): { remove(): void } {
  return isNativeLanSupported ? DeviceEventEmitter.addListener("onScanFinished", listener) : { remove: () => {} };
}

export async function scanDevicePorts(ip: string, customPorts?: number[] | null): Promise<number[]> {
  if (!isNativeLanSupported || !NativeLanScanner) {
    throw new Error("Native LAN scanner is unavailable on this platform.");
  }
  const raw = await NativeLanScanner.scanDevicePorts(ip, JSON.stringify(customPorts ?? []));
  const parsed = JSON.parse(raw) as unknown;
  return Array.isArray(parsed) ? (parsed as number[]) : [];
}

export async function pingHost(host: string, count = 4): Promise<PingHostResult> {
  if (!isNativeLanSupported || !NativeLanScanner) {
    throw new Error("Native ping diagnostics are unavailable on this platform.");
  }
  const raw = await NativeLanScanner.pingHost(host, count);
  return JSON.parse(raw) as PingHostResult;
}

export async function benchmarkDns(domain: string, servers: string[]): Promise<DnsBenchmarkResult[]> {
  if (!isNativeLanSupported || !NativeLanScanner) {
    throw new Error("Native DNS benchmarking is unavailable on this platform.");
  }
  const raw = await NativeLanScanner.benchmarkDns(domain, JSON.stringify(servers));
  const parsed = JSON.parse(raw) as unknown;
  return Array.isArray(parsed) ? (parsed as DnsBenchmarkResult[]) : [];
}

export async function runTraceroute(host: string, maxHops = 15): Promise<TracerouteHop[]> {
  if (!isNativeLanSupported || !NativeLanScanner) {
    throw new Error("Native traceroute is unavailable on this platform.");
  }
  const raw = await NativeLanScanner.runTraceroute(host, maxHops);
  const parsed = JSON.parse(raw) as unknown;
  return Array.isArray(parsed) ? (parsed as TracerouteHop[]) : [];
}

export function sendWakeOnLan(macAddress: string): boolean {
  return isNativeLanSupported && NativeLanScanner ? NativeLanScanner.sendWakeOnLan(macAddress) : false;
}
