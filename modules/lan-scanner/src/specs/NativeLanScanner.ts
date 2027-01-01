import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  getSubnetCidr(): string | null;
  startScan(): boolean;
  stopScan(): boolean;
  scanDevicePorts(ip: string, customPortsJson: string): Promise<string>;
  pingHost(host: string, count: number): Promise<string>;
  benchmarkDns(domain: string, serversJson: string): Promise<string>;
  runTraceroute(host: string, maxHops: number): Promise<string>;
  sendWakeOnLan(macAddress: string): boolean;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export default TurboModuleRegistry.get<Spec>("NetPilotLanScanner");
