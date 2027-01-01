import { requireNativeModule } from "expo-modules-core";

interface NativeCellularDiagnostics {
  getCellularDetails(): CellularDiagnosticsData[];
  getNeighborCells(): NeighborCellData[];
  getNetworkDetails(): NetworkDetailsData | null;
}

let CellularDiagnostics: NativeCellularDiagnostics | null = null;
try {
  CellularDiagnostics = requireNativeModule<NativeCellularDiagnostics>("CellularDiagnostics");
} catch {
  // Fallback for unsupported platforms (Web / iOS)
}

export interface CellularDiagnosticsData {
  carrier: string | null;
  networkType: string;
  radioTech?: "LTE" | "NR" | "WCDMA" | "GSM" | "UNKNOWN";
  rsrp: number | null;
  rsrq: number | null;
  rssi: number | null;
  sinr: number | null;
  band: number | null;
  pci: number | null;
  tac: number | null;
  cid: number | null;
  cgi: string | null;
  earfcn?: number | null;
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
}

export const isNativeCellularSupported = CellularDiagnostics !== null;

export function getCellularDetails(): CellularDiagnosticsData[] {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getCellularDetails();
  }
  return [];
}

export function getNeighborCells(): NeighborCellData[] {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getNeighborCells();
  }
  return [];
}

export function getNetworkDetails(): NetworkDetailsData | null {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getNetworkDetails();
  }
  return null;
}
