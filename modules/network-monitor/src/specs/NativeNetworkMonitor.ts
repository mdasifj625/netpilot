import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  startMonitoring(): boolean;
  stopMonitoring(): void;
  isMonitoring(): boolean;
  getEventsJson(): string;
  clearEvents(): void;
}

export default TurboModuleRegistry.get<Spec>("NetPilotNetworkMonitor");
