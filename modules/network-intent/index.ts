import { requireNativeModule } from "expo-modules-core";

export type RadioInfoStatus = "opened" | "dialer_fallback" | "failed";

interface NativeNetworkIntent {
  launchRadioInfo(): boolean;
  launchRadioInfoStatus(): RadioInfoStatus;
  launchMobileNetworkSettings(): boolean;
  copyToClipboard(text: string): boolean;
}

let NetworkIntent: NativeNetworkIntent | null = null;
try {
  NetworkIntent = requireNativeModule<NativeNetworkIntent>("NetworkIntent");
} catch {
  // Fallback for unsupported platforms (Web / iOS)
}

export function launchRadioInfo(): boolean {
  if (NetworkIntent) {
    return NetworkIntent.launchRadioInfo();
  }
  return false;
}

export function launchRadioInfoStatus(): RadioInfoStatus {
  if (NetworkIntent) {
    return NetworkIntent.launchRadioInfoStatus();
  }
  return "failed";
}

export function launchMobileNetworkSettings(): boolean {
  if (NetworkIntent) {
    return NetworkIntent.launchMobileNetworkSettings();
  }
  return false;
}

export function copyToClipboard(text: string): boolean {
  if (NetworkIntent) {
    return NetworkIntent.copyToClipboard(text);
  }
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
    return true;
  }
  return false;
}
