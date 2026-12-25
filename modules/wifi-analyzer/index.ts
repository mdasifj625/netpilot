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
  return [
    {
      ssid: "HomeWiFi_5G_Fast",
      bssid: "00:11:22:33:44:55",
      level: -45,
      frequency: 5180,
      capabilities: "[WPA2-PSK-CCMP][RSN-PSK-CCMP][ESS]",
      channel: 36,
      channelWidthMhz: 80,
      wifiStandard: "Wi-Fi 6 (11ax)",
    },
    {
      ssid: "Office_Mesh_Backup",
      bssid: "00:11:22:33:44:66",
      level: -68,
      frequency: 2412,
      capabilities: "[WPA2-PSK-CCMP][ESS]",
      channel: 1,
      channelWidthMhz: 20,
      wifiStandard: "Wi-Fi 4 (11n)",
    },
    {
      ssid: "Public_Hotspot_Free",
      bssid: "00:11:22:33:44:77",
      level: -82,
      frequency: 2437,
      capabilities: "[ESS]",
      channel: 6,
      channelWidthMhz: 20,
      wifiStandard: "Wi-Fi 5 (11ac)",
    },
  ];
}

export function getConnectedWifiInfo(): ConnectedWifiInfo | null {
  if (WifiAnalyzer) {
    return WifiAnalyzer.getConnectedWifiInfo();
  }
  return {
    ssid: "HomeWiFi_5G_Fast",
    bssid: "00:11:22:33:44:55",
    level: -45,
    frequency: 5180,
    linkSpeed: 866,
  };
}
