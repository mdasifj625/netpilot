import { Platform } from "react-native";
import NativeWifiAnalyzer from "./src/specs/NativeWifiAnalyzer";

export interface WifiScanResult {
  ssid: string;
  bssid: string;
  level: number;
  frequency: number;
  bandLabel?: string;
  capabilities: string;
  channel: number;
  channelWidthMhz?: number;
  wifiStandard: string;
  timestampMs?: number;
}

export interface ConnectedWifiInfo {
  ssid: string | null;
  bssid: string | null;
  level: number | null;
  frequency: number | null;
  bandLabel?: string | null;
  linkSpeed: number | null;
  txLinkSpeedMbps?: number | null;
  rxLinkSpeedMbps?: number | null;
  wifiStandard?: string | null;
  source?: string;
  error?: string;
}

export const isNativeWifiSupported = Platform.OS === "android" && NativeWifiAnalyzer !== null;

export function startScan(): boolean {
  return isNativeWifiSupported && NativeWifiAnalyzer ? NativeWifiAnalyzer.startScan() : false;
}

export function getLastScanTimestamp(): number {
  return isNativeWifiSupported && NativeWifiAnalyzer ? NativeWifiAnalyzer.getLastScanTimestamp() : 0;
}

export function getScanResults(): WifiScanResult[] {
  if (!isNativeWifiSupported || !NativeWifiAnalyzer) return [];
  try {
    const raw = NativeWifiAnalyzer.getScanResultsJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as WifiScanResult[]) : [];
  } catch {
    return [];
  }
}

export function getConnectedWifiInfo(): ConnectedWifiInfo | null {
  if (!isNativeWifiSupported || !NativeWifiAnalyzer) return null;
  try {
    const raw = NativeWifiAnalyzer.getConnectedWifiInfoJson();
    return JSON.parse(raw) as ConnectedWifiInfo;
  } catch {
    return null;
  }
}
