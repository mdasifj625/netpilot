import { Platform } from "react-native";
import NativeNetworkMonitor from "./src/specs/NativeNetworkMonitor";

export interface NetworkMonitorEvent {
  timestampMs: number;
  kind: "available" | "lost" | "capabilities_changed";
  transport: string;
  validated: boolean;
  metered: boolean;
}

export const isNativeMonitorSupported = Platform.OS === "android" && NativeNetworkMonitor !== null;

export function startNetworkMonitoring(): boolean {
  if (!isNativeMonitorSupported || !NativeNetworkMonitor) return false;
  return NativeNetworkMonitor.startMonitoring();
}

export function stopNetworkMonitoring(): void {
  if (!isNativeMonitorSupported || !NativeNetworkMonitor) return;
  NativeNetworkMonitor.stopMonitoring();
}

export function isNetworkMonitoringActive(): boolean {
  if (!isNativeMonitorSupported || !NativeNetworkMonitor) return false;
  return NativeNetworkMonitor.isMonitoring();
}

export function getNetworkMonitorEvents(): NetworkMonitorEvent[] {
  if (!isNativeMonitorSupported || !NativeNetworkMonitor) return [];
  try {
    const raw = NativeNetworkMonitor.getEventsJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NetworkMonitorEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearNetworkMonitorEvents(): void {
  if (!isNativeMonitorSupported || !NativeNetworkMonitor) return;
  NativeNetworkMonitor.clearEvents();
}
