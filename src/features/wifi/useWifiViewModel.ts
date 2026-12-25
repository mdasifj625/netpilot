import { useState, useEffect, useCallback, useRef } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";

import {
  getConnectedWifiInfo,
  getLastScanTimestamp,
  getScanResults,
  startScan as startWifiScan,
  type WifiScanResult,
  type ConnectedWifiInfo,
} from "../../../modules/wifi-analyzer";

import {
  getSubnetCidr,
  startScan as startLanScan,
  stopScan as stopLanScan,
  sendWakeOnLan,
  addDeviceFoundListener,
  addScanFinishedListener,
  addScanProgressListener,
  scanDevicePorts,
  type DiscoveredDevice,
} from "../../../modules/lan-scanner";
import { useAppPermissions } from "../../hooks/useAppPermissions";
import { useAppStore } from "../../store/useAppStore";
import { recommendWifiChannels } from "../../utils/networkMath";

export function useWifiViewModel() {
  const { settings } = useAppStore();
  const { permissionGranted, requestPermissions } = useAppPermissions();
  const [activeTab, setActiveTab] = useState<"wifi" | "lan">("wifi");

  // WiFi State
  const [connectedInfo, setConnectedInfo] = useState<ConnectedWifiInfo | null>(null);
  const [scanResults, setScanResults] = useState<WifiScanResult[]>([]);
  const [isWifiScanning, setIsWifiScanning] = useState(false);
  const [lastScannedAt, setLastScannedAt] = useState<number>(0);
  const [scanThrottled, setScanThrottled] = useState(false);
  const [signalHistory, setSignalHistory] = useState<number[]>([]);

  // LAN Scanner State
  const [subnetCidr, setSubnetCidr] = useState<string | null>(null);
  const [lanDevices, setLanDevices] = useState<DiscoveredDevice[]>([]);
  const [selectedIp, setSelectedIp] = useState<string | null>(null);
  const [openPorts, setOpenPorts] = useState<number[]>([]);
  const [isScanningPorts, setIsScanningPorts] = useState(false);
  const [customPortInput, setCustomPortInput] = useState("");
  const [lanProgress, setLanProgress] = useState(0);
  const [isLanScanning, setIsLanScanning] = useState(false);

  const isLanScanningRef = useRef(false);
  const portRequestIdRef = useRef(0);

  useEffect(() => {
    isLanScanningRef.current = isLanScanning;
  }, [isLanScanning]);

  const updateWifiData = useCallback((manualTrigger = false) => {
    setIsWifiScanning(true);
    try {
      const started = startWifiScan();
      setScanThrottled(!started && manualTrigger);

      const connected = getConnectedWifiInfo();
      const results = getScanResults();
      const ts = getLastScanTimestamp();

      setConnectedInfo(connected);
      if (ts > 0) setLastScannedAt(ts);
      else if (results.length > 0) setLastScannedAt(Date.now());

      if (connected && connected.level !== null) {
        setSignalHistory((prev) => [...prev.slice(-29), connected.level as number]);
      }

      setScanResults([...results].sort((a, b) => b.level - a.level));
    } catch (e) {
      console.error("Failed to query WiFi metrics:", e);
    } finally {
      setIsWifiScanning(false);
    }
  }, []);

  const handleManualWifiScan = useCallback(() => {
    updateWifiData(true);
  }, [updateWifiData]);

  const runPortScanForIp = useCallback(async (ip: string, customPorts?: number[]) => {
    const reqId = ++portRequestIdRef.current;
    setIsScanningPorts(true);
    setOpenPorts([]);
    try {
      const ports = await scanDevicePorts(ip, customPorts);
      if (reqId === portRequestIdRef.current) {
        setOpenPorts(ports);
      }
    } catch (e) {
      console.error("Failed to scan device ports:", e);
    } finally {
      if (reqId === portRequestIdRef.current) {
        setIsScanningPorts(false);
      }
    }
  }, []);

  const handleDevicePress = useCallback(
    async (ip: string) => {
      if (selectedIp === ip) {
        portRequestIdRef.current++;
        setSelectedIp(null);
        setOpenPorts([]);
        setIsScanningPorts(false);
        return;
      }
      setSelectedIp(ip);
      await runPortScanForIp(ip);
    },
    [selectedIp, runPortScanForIp]
  );

  const handleProbeCustomPorts = useCallback(async () => {
    if (!selectedIp) return;
    const parsed = customPortInput
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 65535);
    if (parsed.length === 0) {
      Alert.alert("Invalid Ports", "Enter one or more comma-separated ports between 1 and 65535.");
      return;
    }
    await runPortScanForIp(selectedIp, parsed);
  }, [selectedIp, customPortInput, runPortScanForIp]);

  const handleWakeOnLan = useCallback((mac: string) => {
    const clean = mac.trim();
    if (!clean) {
      Alert.alert("MAC Required", "Enter a MAC address (e.g. AA:BB:CC:DD:EE:FF).");
      return;
    }
    const ok = sendWakeOnLan(clean);
    Alert.alert(
      ok ? "Magic Packet Sent" : "Failed",
      ok ? `Broadcast WoL packet sent to ${clean}.` : "Check MAC format or Wi-Fi connection."
    );
  }, []);

  // Fixed: does NOT depend on isLanScanning so starting a scan won't cancel itself!
  useFocusEffect(
    useCallback(() => {
      updateWifiData(false);
      setSubnetCidr(getSubnetCidr());

      const pollMs = Math.max(5000, settings.pollingIntervalMs || 5000);
      const interval = setInterval(() => {
        if (!isLanScanningRef.current) {
          updateWifiData(false);
        }
      }, pollMs);

      return () => {
        clearInterval(interval);
        stopLanScan();
      };
    }, [updateWifiData, settings.pollingIntervalMs])
  );

  useEffect(() => {
    const subDevice = addDeviceFoundListener((device) => {
      setLanDevices((prev) => {
        if (prev.some((d) => d.ip === device.ip)) return prev;
        return [...prev, device].sort((a, b) => {
          const aParts = a.ip.split(".").map(Number);
          const bParts = b.ip.split(".").map(Number);
          for (let i = 0; i < 4; i++) {
            if (aParts[i] !== bParts[i]) return aParts[i] - bParts[i];
          }
          return 0;
        });
      });
    });

    const subProgress = addScanProgressListener((event) => {
      setLanProgress(event.progress);
    });

    const subFinished = addScanFinishedListener(() => {
      setIsLanScanning(false);
      setLanProgress(1);
    });

    return () => {
      subDevice.remove();
      subProgress.remove();
      subFinished.remove();
    };
  }, []);

  const handleStartLanScan = useCallback(() => {
    if (isLanScanning) {
      stopLanScan();
      setIsLanScanning(false);
      return;
    }

    setSubnetCidr(getSubnetCidr());
    setLanDevices([]);
    setSelectedIp(null);
    setOpenPorts([]);
    setLanProgress(0);
    setIsLanScanning(true);

    const success = startLanScan();
    if (!success) {
      setIsLanScanning(false);
      Alert.alert("Error", "Could not start LAN Scanner. Ensure you are connected to a Wi-Fi network.");
    }
  }, [isLanScanning]);

  const channelInfo = recommendWifiChannels(scanResults, connectedInfo?.frequency);

  return {
    activeTab,
    setActiveTab,
    connectedInfo,
    scanResults,
    isWifiScanning,
    lastScannedAt,
    scanThrottled,
    handleManualWifiScan,
    subnetCidr,
    lanDevices,
    selectedIp,
    openPorts,
    isScanningPorts,
    customPortInput,
    setCustomPortInput,
    handleProbeCustomPorts,
    handleWakeOnLan,
    signalHistory,
    handleDevicePress,
    lanProgress,
    isLanScanning,
    permissionGranted,
    requestPermission: requestPermissions,
    handleStartLanScan,
    channelInfo,
  };
}
