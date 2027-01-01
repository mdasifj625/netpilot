import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  startScan(): boolean;
  getLastScanTimestamp(): number;
  getScanResultsJson(): string;
  getConnectedWifiInfoJson(): string;
}

export default TurboModuleRegistry.get<Spec>("NetPilotWifiAnalyzer");
