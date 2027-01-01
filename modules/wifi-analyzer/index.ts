import { requireNativeModule } from "expo-modules-core";

interface NativeWifiAnalyzer {
  startScan(): boolean;
  getLastScanTimestamp(): number;
  getScanResults(): WifiScanResult[];
  getConnectedWifiInfo(): ConnectedWifiInfo | null;
}

let WifiAnalyzer: NativeWifiAnalyzer | null = null;
try {
  WifiAnalyzer = requireNativeModule<NativeWifiAnalyzer>("WifiAnalyzer");
} catch {
  // Fallback for unsupported platforms (Web / iOS)
}

export interface WifiScanResult {
  ssid: string;
  bssid: string;
  level: number;
  frequency: number;
  capabilities: string;
  channel: number;
  channelWidthMhz?: number;
  wifiStandard: string;
}

export interface ConnectedWifiInfo {
  ssid: string | null;
  bssid: string | null;
  level: number | null;
  frequency: number | null;
  linkSpeed: number | null;
}

export const isNativeWifiSupported = WifiAnalyzer !== null;

export function startScan(): boolean {
  return WifiAnalyzer ? WifiAnalyzer.startScan() : false;
}

export function getLastScanTimestamp(): number {
  return WifiAnalyzer ? WifiAnalyzer.getLastScanTimestamp() : 0;
}

export function getScanResults(): WifiScanResult[] {
  if (WifiAnalyzer) {
    return WifiAnalyzer.getScanResults();
  }
  return [];
}

export function getConnectedWifiInfo(): ConnectedWifiInfo | null {
  if (WifiAnalyzer) {
    return WifiAnalyzer.getConnectedWifiInfo();
  }
  return null;
}
