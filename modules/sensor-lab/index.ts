import { DeviceEventEmitter, Platform } from "react-native";
import NativeSensorLab from "./src/specs/NativeSensorLab";

export interface SensorCatalogEntry {
  type: number;
  key: string;
  label: string;
  unit: string;
  featured: boolean;
  name: string;
  vendor: string;
  version: number;
  powerMa: number;
  resolution: number;
  maxRange: number;
  minDelayUs: number;
  isWakeUp: boolean;
}

export interface SensorReading {
  type: number;
  key: string;
  label: string;
  unit: string;
  values: number[];
  magnitude: number;
  accuracy: string;
  timestampMs: number;
}

export const isNativeSensorLabSupported = Platform.OS === "android" && NativeSensorLab !== null;

export function getSensorCatalog(): SensorCatalogEntry[] {
  if (!isNativeSensorLabSupported || !NativeSensorLab) return [];
  try {
    const raw = NativeSensorLab.getSensorCatalogJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SensorCatalogEntry[]) : [];
  } catch {
    return [];
  }
}

export function startSensorListening(sensorType: number, samplingPeriodUs = 100_000): boolean {
  if (!isNativeSensorLabSupported || !NativeSensorLab) return false;
  return NativeSensorLab.startListening(sensorType, samplingPeriodUs);
}

export function stopSensorListening(): void {
  if (!isNativeSensorLabSupported || !NativeSensorLab) return;
  NativeSensorLab.stopListening();
}

export function getLatestSensorReading(): SensorReading | null {
  if (!isNativeSensorLabSupported || !NativeSensorLab) return null;
  try {
    const raw = NativeSensorLab.getLatestReadingJson();
    return raw && raw !== "null" ? (JSON.parse(raw) as SensorReading) : null;
  } catch {
    return null;
  }
}

export function addSensorReadingListener(listener: (reading: SensorReading) => void): { remove(): void } {
  if (!isNativeSensorLabSupported) return { remove: () => {} };
  return DeviceEventEmitter.addListener("onSensorReading", (event: { payloadJson?: string }) => {
    if (!event?.payloadJson) return;
    try {
      listener(JSON.parse(event.payloadJson) as SensorReading);
    } catch {
      // Ignore malformed event
    }
  });
}
