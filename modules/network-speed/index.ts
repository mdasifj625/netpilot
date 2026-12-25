import { requireNativeModule, type NativeModule } from "expo-modules-core";

export interface SpeedTestProgressEvent {
  type: "download" | "upload";
  speedMbps: number;
  progress: number;
}

export interface SpeedTestFinishedEvent {
  type: "download" | "upload";
  averageSpeedMbps: number;
}

export interface PingFinishedEvent {
  pingMs: number;
  jitterMs: number;
}

export interface PingProgressEvent {
  pingMs: number;
  progress: number;
}

export interface LoadedLatencyEvent {
  phase: "download" | "upload";
  latencyMs: number;
}

export interface SpeedTestErrorEvent {
  phase: "ping" | "download" | "upload" | "unknown";
  message: string;
}

type NetworkSpeedEvents = {
  onSpeedTestProgress: (event: SpeedTestProgressEvent) => void;
  onSpeedTestFinished: (event: SpeedTestFinishedEvent) => void;
  onPingFinished: (event: PingFinishedEvent) => void;
  onPingProgress: (event: PingProgressEvent) => void;
  onLoadedLatency: (event: LoadedLatencyEvent) => void;
  onSpeedTestError: (event: SpeedTestErrorEvent) => void;
};

declare class NativeNetworkSpeed extends NativeModule<NetworkSpeedEvents> {
  startSpeedTest(downloadUrl: string, uploadUrl: string, isMulti: boolean): boolean;
  stopSpeedTest(): boolean;
}

let NetworkSpeed: NativeNetworkSpeed | null = null;
try {
  NetworkSpeed = requireNativeModule<NativeNetworkSpeed>("NetworkSpeed");
} catch {
  // Fallback for unsupported platforms (Web / iOS)
}

export const isNativeSpeedSupported = NetworkSpeed !== null;

export function startSpeedTest(downloadUrl: string, uploadUrl: string, isMulti: boolean): boolean {
  if (NetworkSpeed) {
    return NetworkSpeed.startSpeedTest(downloadUrl, uploadUrl, isMulti);
  }
  return false;
}

export function stopSpeedTest(): boolean {
  if (NetworkSpeed) {
    return NetworkSpeed.stopSpeedTest();
  }
  return true;
}

export function addSpeedProgressListener(listener: (event: SpeedTestProgressEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onSpeedTestProgress", listener) : { remove: () => {} };
}

export function addSpeedFinishedListener(listener: (event: SpeedTestFinishedEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onSpeedTestFinished", listener) : { remove: () => {} };
}

export function addPingFinishedListener(listener: (event: PingFinishedEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onPingFinished", listener) : { remove: () => {} };
}

export function addPingProgressListener(listener: (event: PingProgressEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onPingProgress", listener) : { remove: () => {} };
}

export function addLoadedLatencyListener(listener: (event: LoadedLatencyEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onLoadedLatency", listener) : { remove: () => {} };
}

export function addSpeedErrorListener(listener: (event: SpeedTestErrorEvent) => void): { remove(): void } {
  return NetworkSpeed ? NetworkSpeed.addListener("onSpeedTestError", listener) : { remove: () => {} };
}
