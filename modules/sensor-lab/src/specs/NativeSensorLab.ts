import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  getSensorCatalogJson(): string;
  startListening(sensorType: number, samplingPeriodUs: number): boolean;
  stopListening(): void;
  getLatestReadingJson(): string;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export default TurboModuleRegistry.get<Spec>("NetPilotSensorLab");
