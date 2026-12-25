import { requireNativeModule, type NativeModule } from "expo-modules-core";

export interface DiscoveredDevice {
  ip: string;
  hostname: string | null;
  ping: number;
}

export interface PingHostResult {
  host: string;
  transmitted: number;
  received: number;
  lossPercent: number;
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

type LanScannerEvents = {
  onDeviceFound: (device: DiscoveredDevice) => void;
  onScanProgress: (event: { progress: number }) => void;
  onScanFinished: (event: { devicesCount: number }) => void;
};

declare class NativeLanScanner extends NativeModule<LanScannerEvents> {
  getSubnetCidr(): string | null;
  startScan(): boolean;
  stopScan(): boolean;
  scanDevicePorts(ip: string, customPorts?: number[] | null): Promise<number[]>;
  pingHost(host: string, count: number): Promise<PingHostResult>;
  benchmarkDns(domain: string, servers: string[]): Promise<DnsBenchmarkResult[]>;
  runTraceroute(host: string, maxHops: number): Promise<TracerouteHop[]>;
  sendWakeOnLan(macAddress: string): boolean;
}

let LanScanner: NativeLanScanner | null = null;
try {
  LanScanner = requireNativeModule<NativeLanScanner>("LanScanner");
} catch {
  // Fallback for unsupported platforms (Web / iOS)
}

export function getSubnetCidr(): string | null {
  return LanScanner ? LanScanner.getSubnetCidr() : null;
}

export function startScan(): boolean {
  return LanScanner ? LanScanner.startScan() : false;
}

export function stopScan(): boolean {
  return LanScanner ? LanScanner.stopScan() : false;
}

export function addDeviceFoundListener(listener: (device: DiscoveredDevice) => void): { remove(): void } {
  return LanScanner ? LanScanner.addListener("onDeviceFound", listener) : { remove: () => {} };
}

export function addScanProgressListener(listener: (event: { progress: number }) => void): { remove(): void } {
  return LanScanner ? LanScanner.addListener("onScanProgress", listener) : { remove: () => {} };
}

export function addScanFinishedListener(listener: (event: { devicesCount: number }) => void): { remove(): void } {
  return LanScanner ? LanScanner.addListener("onScanFinished", listener) : { remove: () => {} };
}

export function scanDevicePorts(ip: string, customPorts?: number[] | null): Promise<number[]> {
  if (LanScanner) {
    return LanScanner.scanDevicePorts(ip, customPorts ?? null);
  }
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(ip.endsWith(".1") ? [80, 443] : []);
    }, 300);
  });
}

export function pingHost(host: string, count = 4): Promise<PingHostResult> {
  if (LanScanner) {
    return LanScanner.pingHost(host, count);
  }
  return Promise.resolve({
    host,
    transmitted: count,
    received: count,
    lossPercent: 0,
    minMs: 12.1,
    avgMs: 15.4,
    maxMs: 19.2,
    jitterMs: 2.3,
    samples: [12.1, 16.0, 14.3, 19.2].slice(0, count),
  });
}

export function benchmarkDns(domain: string, servers: string[]): Promise<DnsBenchmarkResult[]> {
  if (LanScanner) {
    return LanScanner.benchmarkDns(domain, servers);
  }
  return Promise.resolve(servers.map((server, idx) => ({ server, latencyMs: 12 + idx * 7, ok: true })));
}

export function runTraceroute(host: string, maxHops = 15): Promise<TracerouteHop[]> {
  if (LanScanner) {
    return LanScanner.runTraceroute(host, maxHops);
  }
  return Promise.resolve([
    { ttl: 1, ip: "192.168.1.1", hostname: "router.local", rttMs: 2.1, reached: false },
    { ttl: 2, ip: "1.1.1.1", hostname: "one.one.one.one", rttMs: 14.5, reached: true },
  ]);
}

export function sendWakeOnLan(macAddress: string): boolean {
  return LanScanner ? LanScanner.sendWakeOnLan(macAddress) : false;
}
