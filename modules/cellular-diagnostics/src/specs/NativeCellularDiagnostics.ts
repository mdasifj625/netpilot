import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  getCellularDetailsJson(): string;
  getNeighborCellsJson(): string;
  getNetworkDetailsJson(): string;
  startSignalListener(): void;
  stopSignalListener(): void;
  getLatestSignalEventJson(): string;
}

export default TurboModuleRegistry.get<Spec>("NetPilotCellularDiagnostics");
