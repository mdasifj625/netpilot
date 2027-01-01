import { DeviceEventEmitter, Platform } from "react-native";
import NativeNetworkSpeed from "./src/specs/NativeNetworkSpeed";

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

export const isNativeSpeedSupported = Platform.OS === "android" && NativeNetworkSpeed !== null;

export function startSpeedTest(downloadUrl: string, uploadUrl: string, isMulti: boolean): boolean {
  return isNativeSpeedSupported && NativeNetworkSpeed
    ? NativeNetworkSpeed.startSpeedTest(downloadUrl, uploadUrl, isMulti)
    : false;
}

export function stopSpeedTest(): boolean {
  return isNativeSpeedSupported && NativeNetworkSpeed ? NativeNetworkSpeed.stopSpeedTest() : true;
}

export function addSpeedProgressListener(listener: (event: SpeedTestProgressEvent) => void): { remove(): void } {
  return isNativeSpeedSupported
    ? DeviceEventEmitter.addListener("onSpeedTestProgress", listener)
    : { remove: () => {} };
}

export function addSpeedFinishedListener(listener: (event: SpeedTestFinishedEvent) => void): { remove(): void } {
  return isNativeSpeedSupported
    ? DeviceEventEmitter.addListener("onSpeedTestFinished", listener)
    : { remove: () => {} };
}

export function addPingFinishedListener(listener: (event: PingFinishedEvent) => void): { remove(): void } {
  return isNativeSpeedSupported ? DeviceEventEmitter.addListener("onPingFinished", listener) : { remove: () => {} };
}

export function addPingProgressListener(listener: (event: PingProgressEvent) => void): { remove(): void } {
  return isNativeSpeedSupported ? DeviceEventEmitter.addListener("onPingProgress", listener) : { remove: () => {} };
}

export function addLoadedLatencyListener(listener: (event: LoadedLatencyEvent) => void): { remove(): void } {
  return isNativeSpeedSupported ? DeviceEventEmitter.addListener("onLoadedLatency", listener) : { remove: () => {} };
}

export function addSpeedErrorListener(listener: (event: SpeedTestErrorEvent) => void): { remove(): void } {
  return isNativeSpeedSupported ? DeviceEventEmitter.addListener("onSpeedTestError", listener) : { remove: () => {} };
}
