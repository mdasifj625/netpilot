import { Platform } from "react-native";
import NativeNetworkIntent from "./src/specs/NativeNetworkIntent";

export type RadioInfoStatus = "opened" | "dialer_fallback" | "failed" | "unavailable";

export type ShortcutLaunchStatus = "opened" | "unsupported" | "invalid_id" | "unavailable" | "failed";

export type ShortcutCapabilityTier = "settings_view" | "user_modifiable" | "best_effort";

export interface IntentShortcutCapability {
  id: string;
  label: string;
  category: "network" | "system" | "power" | "radio";
  tier: ShortcutCapabilityTier;
  action: string;
  supported: boolean;
  fallbackNote: string;
}

export function getIntentCapabilityMatrix(): IntentShortcutCapability[] {
  if (Platform.OS !== "android" || !NativeNetworkIntent) {
    return [];
  }
  try {
    const raw = NativeNetworkIntent.getCapabilityMatrixJson();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as IntentShortcutCapability[]) : [];
  } catch {
    return [];
  }
}

export function launchSettingsShortcut(shortcutId: string): ShortcutLaunchStatus {
  if (Platform.OS !== "android" || !NativeNetworkIntent) {
    return "unavailable";
  }
  const status = NativeNetworkIntent.launchShortcut(shortcutId);
  if (status === "opened" || status === "unsupported" || status === "invalid_id" || status === "failed") {
    return status;
  }
  return "failed";
}

export function launchRadioInfoStatus(): RadioInfoStatus {
  if (Platform.OS !== "android" || !NativeNetworkIntent) {
    return "unavailable";
  }
  const status = NativeNetworkIntent.launchRadioInfoStatus();
  if (status === "opened" || status === "dialer_fallback" || status === "failed") {
    return status;
  }
  return "failed";
}

export function launchDiagnosticCode(code: string): RadioInfoStatus {
  if (Platform.OS !== "android" || !NativeNetworkIntent) {
    return "unavailable";
  }
  const status = NativeNetworkIntent.launchDiagnosticCode(code);
  if (status === "opened" || status === "dialer_fallback" || status === "failed") {
    return status;
  }
  return "failed";
}

export function launchMobileNetworkSettings(): boolean {
  if (Platform.OS !== "android" || !NativeNetworkIntent) {
    return false;
  }
  return NativeNetworkIntent.launchMobileNetworkSettings();
}

export function copyToClipboard(text: string): boolean {
  if (Platform.OS === "android" && NativeNetworkIntent) {
    return NativeNetworkIntent.copyToClipboard(text);
  }
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
    return true;
  }
  return false;
}
