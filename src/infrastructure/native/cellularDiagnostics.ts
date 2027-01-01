import { Platform } from "react-native";
import {
  getCellularDetails,
  getLatestCellularSignalEvent,
  getNeighborCells,
  getNetworkDetails,
  isNativeCellularSupported,
  startCellularSignalListener,
  stopCellularSignalListener,
  type CellularDiagnosticsData,
  type CellularSignalEvent,
  type NeighborCellData,
  type NetworkDetailsData,
} from "../../../modules/cellular-diagnostics";
import { okResult, sanitizeErrorMessage, unavailableResult, type NativeResult } from "../../shared/result";

export type { CellularDiagnosticsData, CellularSignalEvent, NeighborCellData, NetworkDetailsData };

export { startCellularSignalListener, stopCellularSignalListener, getLatestCellularSignalEvent };

export function readCellularDetails(): NativeResult<CellularDiagnosticsData[]> {
  if (Platform.OS !== "android" || !isNativeCellularSupported) {
    return unavailableResult(
      "platform_unsupported",
      "Cellular diagnostics require the native Android NetPilotCellularDiagnostics TurboModule."
    );
  }
  try {
    const data = getCellularDetails();
    return okResult(data, "reported", Date.now());
  } catch (error) {
    return unavailableResult("error", sanitizeErrorMessage(error, "Failed to read cellular diagnostics."));
  }
}

export function readNeighborCells(): NativeResult<NeighborCellData[]> {
  if (Platform.OS !== "android" || !isNativeCellularSupported) {
    return unavailableResult(
      "platform_unsupported",
      "Neighbor cell scans require Android TelephonyManager.getAllCellInfo()."
    );
  }
  try {
    const data = getNeighborCells();
    return okResult(data, "reported", Date.now());
  } catch (error) {
    return unavailableResult("error", sanitizeErrorMessage(error, "Failed to read neighbor cells."));
  }
}

export function readNetworkDetails(): NativeResult<NetworkDetailsData> {
  if (Platform.OS !== "android" || !isNativeCellularSupported) {
    return unavailableResult("platform_unsupported", "Active transport details require Android ConnectivityManager.");
  }
  try {
    const data = getNetworkDetails();
    if (!data) {
      return unavailableResult("not_available", "No active network details returned.");
    }
    return okResult(data, "reported", Date.now());
  } catch (error) {
    return unavailableResult("error", sanitizeErrorMessage(error, "Failed to read network transport details."));
  }
}
