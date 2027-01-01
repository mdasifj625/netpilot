import { Platform } from "react-native";
import NativeCellularDiagnostics from "./src/specs/NativeCellularDiagnostics";

export interface CellularDiagnosticsData {
  subscriptionId?: number | null;
  carrier: string | null;
  networkType: string;
  voiceNetworkType?: string | null;
  dataState?: string | null;
  isRoaming?: boolean;
  radioTech?: "LTE" | "NR" | "WCDMA" | "GSM" | "CDMA" | "UNKNOWN";
  mcc?: string | null;
  mnc?: string | null;
  plmn?: string | null;
  rsrp: number | null;
  rsrq: number | null;
  rssi: number | null;
  sinr: number | null;
  cqi?: number | null;
  timingAdvance?: number | null;
  bandwidthKhz?: number | null;
  ssRsrp?: number | null;
  ssRsrq?: number | null;
  ssSinr?: number | null;
  csiRsrp?: number | null;
  csiRsrq?: number | null;
  csiSinr?: number | null;
  band: number | null;
  pci: number | null;
  tac: number | null;
  cid: number | null;
  cgi: string | null;
  earfcn?: number | null;
  cellTimestampMs?: number | null;
  isStale?: boolean;
  signalSource?: "CellInfo" | "SignalStrength" | "Unavailable";
  isRegistered: boolean;
  simId?: number;
  isDefaultDataSim?: boolean;
  isNrNsa?: boolean;
  error?: string;
}

export interface NeighborCellData {
  radioTech: "LTE" | "NR";
  pci: number | null;
  band: number | null;
  rsrp: number;
  rsrq: number | null;
  earfcn: number | null;
  cellTimestampMs?: number | null;
  isStale?: boolean;
}

export type ActiveTransport = "wifi" | "cellular" | "ethernet" | "vpn" | "other" | "none";

export interface NetworkDetailsData {
  ipAddress: string | null;
  gateway: string | null;
  dns: string | null;
  vpnActive: boolean;
  subnetPrefix: number | null;
  ipv6Address: string | null;
  interfaceName: string | null;
  activeTransport?: ActiveTransport;
  isMetered?: boolean;
  supportedAbi?: string;
  rxBytes?: number | null;
  txBytes?: number | null;
  mobileRxBytes?: number | null;
  mobileTxBytes?: number | null;
  error?: string;
}

export interface CellularSignalEvent {
  timestamp: number;
  listening: boolean;
  eventType?: string;
  error?: string;
}

export const isNativeCellularSupported = Platform.OS === "android" && NativeCellularDiagnostics !== null;

export function getCellularDetails(): CellularDiagnosticsData[] {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) {
    return [];
  }
  try {
    const raw = NativeCellularDiagnostics.getCellularDetailsJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CellularDiagnosticsData[]) : [];
  } catch {
    return [];
  }
}

export function getNeighborCells(): NeighborCellData[] {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) {
    return [];
  }
  try {
    const raw = NativeCellularDiagnostics.getNeighborCellsJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NeighborCellData[]) : [];
  } catch {
    return [];
  }
}

export function getNetworkDetails(): NetworkDetailsData | null {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) {
    return null;
  }
  try {
    const raw = NativeCellularDiagnostics.getNetworkDetailsJson();
    return JSON.parse(raw) as NetworkDetailsData;
  } catch {
    return null;
  }
}

export function startCellularSignalListener(): void {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) return;
  NativeCellularDiagnostics.startSignalListener();
}

export function stopCellularSignalListener(): void {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) return;
  NativeCellularDiagnostics.stopSignalListener();
}

export function getLatestCellularSignalEvent(): CellularSignalEvent | null {
  if (!isNativeCellularSupported || !NativeCellularDiagnostics) return null;
  try {
    const raw = NativeCellularDiagnostics.getLatestSignalEventJson();
    return JSON.parse(raw) as CellularSignalEvent;
  } catch {
    return null;
  }
}
