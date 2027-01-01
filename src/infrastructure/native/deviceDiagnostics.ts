import { Platform } from "react-native";
import {
  getNativeBatterySnapshot,
  getNativeDeviceSnapshot,
  isNativeDeviceSupported,
  type NativeBatterySnapshot,
  type NativeDeviceSnapshot,
} from "../../../modules/device-diagnostics";
import { okResult, sanitizeErrorMessage, unavailableResult, type NativeResult } from "../../shared/result";

export type { NativeBatterySnapshot, NativeDeviceSnapshot };

export function readDeviceSnapshot(): NativeResult<NativeDeviceSnapshot> {
  if (Platform.OS !== "android" || !isNativeDeviceSupported) {
    return unavailableResult(
      "platform_unsupported",
      "Hardware and system diagnostics require the native Android NetPilotDeviceDiagnostics TurboModule."
    );
  }
  try {
    const data = getNativeDeviceSnapshot();
    if (!data) {
      return unavailableResult("not_available", "Device diagnostics snapshot returned empty.");
    }
    return okResult(data, "reported", data.timestamp);
  } catch (error) {
    return unavailableResult("error", sanitizeErrorMessage(error, "Failed to read device diagnostics."));
  }
}

export function readBatterySnapshot(): NativeResult<NativeBatterySnapshot> {
  if (Platform.OS !== "android" || !isNativeDeviceSupported) {
    return unavailableResult(
      "platform_unsupported",
      "Battery diagnostics require Android BatteryManager and ACTION_BATTERY_CHANGED."
    );
  }
  try {
    const data = getNativeBatterySnapshot();
    if (!data) {
      return unavailableResult("not_available", "Battery snapshot returned empty.");
    }
    return okResult(data, "reported", data.timestamp);
  } catch (error) {
    return unavailableResult("error", sanitizeErrorMessage(error, "Failed to read battery diagnostics."));
  }
}
