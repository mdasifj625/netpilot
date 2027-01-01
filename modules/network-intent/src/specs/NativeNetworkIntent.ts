import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  getCapabilityMatrixJson(): string;
  launchShortcut(shortcutId: string): string;
  launchMobileNetworkSettings(): boolean;
  launchRadioInfoStatus(): string;
  launchDiagnosticCode(code: string): string;
  copyToClipboard(text: string): boolean;
}

export default TurboModuleRegistry.get<Spec>("NetPilotNetworkIntent");
