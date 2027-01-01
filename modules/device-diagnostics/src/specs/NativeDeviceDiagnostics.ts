import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  getDeviceSnapshotJson(): string;
  getBatterySnapshotJson(): string;
}

export default TurboModuleRegistry.get<Spec>("NetPilotDeviceDiagnostics");
