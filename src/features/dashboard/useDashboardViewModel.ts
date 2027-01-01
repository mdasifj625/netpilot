import { useState, useCallback, useRef, useEffect } from "react";
import { Platform, Animated } from "react-native";
import { useFocusEffect } from "expo-router";

import {
  getCellularDetails,
  getNeighborCells,
  getNetworkDetails,
  type CellularDiagnosticsData,
  type NeighborCellData,
  type NetworkDetailsData,
} from "../../../modules/cellular-diagnostics";
import { getConnectedWifiInfo, type ConnectedWifiInfo } from "../../../modules/wifi-analyzer";
import { pingHost } from "../../../modules/lan-scanner";
import { useAppStore } from "../../store/useAppStore";
import { useAppPermissions } from "../../hooks/useAppPermissions";

export interface LiveThroughput {
  rxBps: number;
  txBps: number;
}

export function useDashboardViewModel() {
  const { settings } = useAppStore();
  const { permissionGranted, checkPermissions, requestPermissions } = useAppPermissions();

  const [cellDetails, setCellDetails] = useState<CellularDiagnosticsData[] | null>(null);
  const [neighborCells, setNeighborCells] = useState<NeighborCellData[]>([]);
  const [netDetails, setNetDetails] = useState<NetworkDetailsData | null>(null);
  const [wifiDetails, setWifiDetails] = useState<ConnectedWifiInfo | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pingLatency, setPingLatency] = useState<number | null>(null);
  const [pingHistory, setPingHistory] = useState<number[]>([]);
  const [throughput, setThroughput] = useState<LiveThroughput>({ rxBps: 0, txBps: 0 });
  const [selectedSimIndex, setSelectedSimIndex] = useState(0);
  const [isSystemExpanded, setIsSystemExpanded] = useState(false);
  const [isNeighborsExpanded, setIsNeighborsExpanded] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number>(() => Date.now());

  const prevTrafficRef = useRef<{ rx: number; tx: number; ts: number } | null>(null);
  const isPingingRef = useRef(false);

  const fadeAnims = useRef(Array.from({ length: 6 }, () => new Animated.Value(0))).current;
  const slideAnims = useRef(Array.from({ length: 6 }, () => new Animated.Value(20))).current;

  useEffect(() => {
    const anims = fadeAnims.map((fade, idx) =>
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(slideAnims[idx], { toValue: 0, duration: 420, useNativeDriver: true }),
      ])
    );
    Animated.stagger(70, anims).start();
  }, [fadeAnims, slideAnims]);

  const updateTelemetry = useCallback(() => {
    try {
      const cell = getCellularDetails();
      const net = getNetworkDetails();
      const wifi = getConnectedWifiInfo();
      const neighbors = getNeighborCells();

      setCellDetails(cell);
      setNetDetails(net);
      setWifiDetails(wifi);
      setNeighborCells(neighbors);
      setLastUpdatedAt(Date.now());

      if (net && net.rxBytes != null && net.txBytes != null) {
        const now = Date.now();
        const prev = prevTrafficRef.current;
        if (prev && now > prev.ts) {
          const dtSec = (now - prev.ts) / 1000;
          setThroughput({
            rxBps: Math.max(0, (net.rxBytes - prev.rx) / dtSec),
            txBps: Math.max(0, (net.txBytes - prev.tx) / dtSec),
          });
        }
        prevTrafficRef.current = { rx: net.rxBytes, tx: net.txBytes, ts: now };
      }

      // Default to active data SIM if user hasn't picked one out of bounds
      if (cell && cell.length > 0) {
        setSelectedSimIndex((curr) => {
          if (curr < cell.length) return curr;
          const dataIdx = cell.findIndex((s) => s.isDefaultDataSim);
          return dataIdx >= 0 ? dataIdx : 0;
        });
      }
    } catch (error) {
      console.error("Failed to retrieve native telemetry:", error);
    }
  }, []);

  const runPingSample = useCallback(async () => {
    if (isPingingRef.current) return;
    isPingingRef.current = true;
    const rawTarget = settings.customPingTarget.trim() || "1.1.1.1";
    const cleanHost = rawTarget.replace(/^https?:\/\//i, "").split("/")[0] || "1.1.1.1";

    try {
      if (Platform.OS === "web") {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const start = Date.now();
        try {
          await fetch(`https://${cleanHost}`, { method: "HEAD", mode: "no-cors", signal: controller.signal });
          const ms = Date.now() - start;
          setPingLatency(ms);
          setPingHistory((prev) => [...prev.slice(-14), ms]);
        } catch {
          setPingLatency(null);
        } finally {
          clearTimeout(timer);
        }
        return;
      }

      const res = await pingHost(cleanHost, 1);
      if (res.received > 0 && res.avgMs >= 0) {
        const ms = Math.round(res.avgMs * 10) / 10;
        setPingLatency(ms);
        setPingHistory((prev) => [...prev.slice(-14), ms]);
      } else {
        setPingLatency(null);
      }
    } catch {
      setPingLatency(null);
    } finally {
      isPingingRef.current = false;
    }
  }, [settings.customPingTarget]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      updateTelemetry();
      await runPingSample();
    } finally {
      setIsRefreshing(false);
    }
  }, [updateTelemetry, runPingSample]);

  useFocusEffect(
    useCallback(() => {
      checkPermissions();
      updateTelemetry();
      const pollMs = Math.max(2000, settings.pollingIntervalMs || 5000);
      const interval = setInterval(updateTelemetry, pollMs);
      return () => clearInterval(interval);
    }, [checkPermissions, updateTelemetry, settings.pollingIntervalMs])
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const run = () => {
        if (active) runPingSample();
      };
      run();
      const interval = setInterval(run, Math.max(4000, settings.pollingIntervalMs || 5000));
      return () => {
        active = false;
        clearInterval(interval);
      };
    }, [runPingSample, settings.pollingIntervalMs])
  );

  return {
    settings,
    permissionGranted,
    cellDetails,
    neighborCells,
    netDetails,
    wifiDetails,
    isRefreshing,
    pingLatency,
    pingHistory,
    throughput,
    selectedSimIndex,
    setSelectedSimIndex,
    isSystemExpanded,
    setIsSystemExpanded,
    isNeighborsExpanded,
    setIsNeighborsExpanded,
    lastUpdatedAt,
    fadeAnims,
    slideAnims,
    handleRefresh,
    requestPermission: requestPermissions,
  };
}
