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

export function getCellularDetails(): CellularDiagnosticsData[] {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getCellularDetails();
  }
  return [
    {
      carrier: "Mock Carrier (Web)",
      networkType: "5G SA (Web)",
      radioTech: "NR",
      rsrp: -78,
      rsrq: -12,
      rssi: null,
      sinr: 15,
      band: 78,
      pci: 312,
      tac: 4636,
      cid: 1234567890,
      cgi: "405-840-4636-1234567890",
      isRegistered: true,
      simId: 0,
      isDefaultDataSim: true,
      isNrNsa: false,
    },
  ];
}

export function getNeighborCells(): NeighborCellData[] {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getNeighborCells();
  }
  return [
    { radioTech: "NR", pci: 214, band: 78, rsrp: -92, rsrq: -13, earfcn: 632000 },
    { radioTech: "LTE", pci: 88, band: 40, rsrp: -98, rsrq: -15, earfcn: 39150 },
  ];
}

export function getNetworkDetails(): NetworkDetailsData | null {
  if (CellularDiagnostics) {
    return CellularDiagnostics.getNetworkDetails();
  }
  return {
    ipAddress: "192.168.1.52",
    gateway: "192.168.1.1",
    dns: "1.1.1.1, 8.8.8.8",
    vpnActive: false,
    subnetPrefix: 24,
    ipv6Address: "fe80::1",
    interfaceName: "wlan0",
    activeTransport: "wifi",
    isMetered: false,
    supportedAbi: "web",
    rxBytes: 125_000_000,
    txBytes: 34_000_000,
    mobileRxBytes: 0,
    mobileTxBytes: 0,
  };
}
