import { Platform } from "react-native";
import NativeDeviceDiagnostics from "./src/specs/NativeDeviceDiagnostics";

export interface CpuFrequencyInfo {
  core: number;
  currentKhz: number | null;
  maxKhz: number | null;
}

export interface CameraLensInfo {
  id: string;
  facing: string;
  hardwareLevel: string;
  focalLengthsMm: number[];
}

export interface NativeDeviceSnapshot {
  timestamp: number;
  manufacturer: string;
  brand: string;
  model: string;
  device: string;
  product: string;
  hardware: string;
  board: string;
  socManufacturer: string | null;
  socModel: string | null;
  androidVersion: string;
  apiLevel: number;
  securityPatch: string | null;
  buildId: string;
  buildDisplay: string;
  buildType: string;
  buildTags: string;
  buildTimeMs: number | null;
  uptimeMs: number | null;
  fingerprint: string;
  bootloader: string;
  baseband: string | null;
  kernelVersion: string | null;
  cpuArch: string | null;
  cpuCores: number;
  supportedAbis: string[];
  cpuFrequencies: CpuFrequencyInfo[];
  totalRamBytes: number | null;
  availRamBytes: number | null;
  lowMemory: boolean | null;
  ramThresholdBytes: number | null;
  storageTotalBytes: number | null;
  storageAvailBytes: number | null;
  displayWidthPx: number;
  displayHeightPx: number;
  displayDensityDpi: number;
  displayDensity: number;
  refreshRateHz: number;
  supportedRefreshRatesHz: number[];
  hdrTypes: string[];
  cameras: CameraLensInfo[];
  hardwareFeatures: string[];
  thermalStatus: string | null;
  widevineLevel: string | null;
  rootBinaryDetected: boolean;
  error?: string;
}

export interface NativeBatterySnapshot {
  timestamp: number;
  levelPct: number | null;
  scale: number | null;
  status: string;
  plugged: string;
  health: string;
  technology: string | null;
  voltageMv: number | null;
  temperatureC: number | null;
  currentNowUa: number | null;
  currentAvgUa: number | null;
  chargeCounterUah: number | null;
  energyCounterNwh: number | null;
  cycleCount: number | null;
  manufacturingDateMs: number | null;
  firstUsageDateMs: number | null;
  powerSaveMode: boolean | null;
  present: boolean | null;
  error?: string;
}

export const isNativeDeviceSupported = Platform.OS === "android" && NativeDeviceDiagnostics !== null;

export function getNativeDeviceSnapshot(): NativeDeviceSnapshot | null {
  if (Platform.OS !== "android" || !NativeDeviceDiagnostics) {
    return null;
  }
  const raw = NativeDeviceDiagnostics.getDeviceSnapshotJson();
  return JSON.parse(raw) as NativeDeviceSnapshot;
}

export function getNativeBatterySnapshot(): NativeBatterySnapshot | null {
  if (Platform.OS !== "android" || !NativeDeviceDiagnostics) {
    return null;
  }
  const raw = NativeDeviceDiagnostics.getBatterySnapshotJson();
  return JSON.parse(raw) as NativeBatterySnapshot;
}
