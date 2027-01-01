import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  startSpeedTest(downloadUrl: string, uploadUrl: string, isMulti: boolean): boolean;
  stopSpeedTest(): boolean;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export default TurboModuleRegistry.get<Spec>("NetPilotNetworkSpeed");
