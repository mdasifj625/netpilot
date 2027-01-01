import { Platform } from "react-native";
import {
  clearNetworkMonitorEvents,
  getNetworkMonitorEvents,
  isNativeMonitorSupported,
  isNetworkMonitoringActive,
  startNetworkMonitoring,
  stopNetworkMonitoring,
  type NetworkMonitorEvent,
} from "../../../modules/network-monitor";
import { okResult, unavailableResult, type NativeResult } from "../../shared/result";

export type { NetworkMonitorEvent };

export function readMonitorEvents(): NativeResult<NetworkMonitorEvent[]> {
  if (Platform.OS !== "android" || !isNativeMonitorSupported) {
    return unavailableResult(
      "platform_unsupported",
      "Event-driven connectivity monitoring requires the Android NetPilotNetworkMonitor TurboModule."
    );
  }
  return okResult(getNetworkMonitorEvents(), "reported", Date.now());
}

export { startNetworkMonitoring, stopNetworkMonitoring, isNetworkMonitoringActive, clearNetworkMonitorEvents };
