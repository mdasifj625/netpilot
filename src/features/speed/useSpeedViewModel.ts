import { useState, useEffect, useCallback, useRef } from "react";
import { Alert, Platform, Animated } from "react-native";
import { useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";

import {
  isNativeSpeedSupported,
  startSpeedTest,
  stopSpeedTest,
  addPingFinishedListener,
  addPingProgressListener,
  addSpeedFinishedListener,
  addSpeedProgressListener,
  addLoadedLatencyListener,
  addSpeedErrorListener,
} from "../../../modules/network-speed";
import { getCellularDetails, getNetworkDetails } from "../../../modules/cellular-diagnostics";
import { getConnectedWifiInfo } from "../../../modules/wifi-analyzer";
import {
  clearSpeedTestHistory,
  deleteSpeedTestById,
  fetchSpeedTestHistory,
  insertSpeedTestRecord,
} from "../../database/speedHistoryRepo";
import { type NetworkHistorySelect } from "../../database/schema";
import { useAppStore } from "../../store/useAppStore";

export type TestStatus = "idle" | "ping" | "download" | "upload" | "finished" | "error";
export type HistoryFilter = "all" | "wifi" | "cellular";

export const DEFAULT_CLOUDFLARE_DL = "https://speed.cloudflare.com/__down?bytes=250000000";
export const DEFAULT_CLOUDFLARE_UL = "https://speed.cloudflare.com/__up";

export function useSpeedViewModel() {
  const { settings, updateSettings } = useAppStore();
  const [status, setStatus] = useState<TestStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAdvancedExpanded, setIsAdvancedExpanded] = useState(false);

  const [progress, setProgress] = useState(0);
  const [ping, setPing] = useState<number | null>(null);
  const [jitter, setJitter] = useState<number | null>(null);
  const [loadedDownPing, setLoadedDownPing] = useState<number | null>(null);
  const [loadedUpPing, setLoadedUpPing] = useState<number | null>(null);
  const [downloadSpeed, setDownloadSpeed] = useState<number>(0);
  const [uploadSpeed, setUploadSpeed] = useState<number>(0);
  const [history, setHistory] = useState<NetworkHistorySelect[]>([]);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  const [downloadHistory, setDownloadHistory] = useState<number[]>([]);
  const [uploadHistory, setUploadHistory] = useState<number[]>([]);
  const [networkInfo, setNetworkInfo] = useState<{ ip: string; isp: string } | null>(null);
  const [isFetchingIsp, setIsFetchingIsp] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const downloadSpeedRef = useRef(0);
  const pingRef = useRef<number | null>(null);
  const jitterRef = useRef<number | null>(null);
  const loadedDownRef = useRef<number | null>(null);
  const loadedUpRef = useRef<number | null>(null);
  const ispRef = useRef<string | null>(null);

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (status === "ping" || status === "download" || status === "upload") {
      pulseAnim.setValue(1.0);
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.45, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 600, useNativeDriver: true }),
        ])
      );
      loop.start();
    } else {
      pulseAnim.setValue(1.0);
    }
    return () => {
      loop?.stop();
    };
  }, [status, pulseAnim]);

  useEffect(() => {
    if (status === "finished") {
      Animated.timing(fadeAnim, { toValue: 1.0, duration: 500, useNativeDriver: true }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [status, fadeAnim]);

  useEffect(() => {
    if (!settings.enableHaptics) return;
    if (status === "ping" || status === "download" || status === "upload") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } else if (status === "finished") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (status === "error") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  }, [status, settings.enableHaptics]);

  const loadHistory = useCallback(async () => {
    try {
      const list = await fetchSpeedTestHistory(50);
      setHistory(list);
    } catch (e) {
      console.error("Failed to query speed test history:", e);
    }
  }, []);

  const fetchIspInfo = useCallback(async () => {
    if (!settings.enableIspLookup) {
      setNetworkInfo(null);
      ispRef.current = null;
      return;
    }
    setIsFetchingIsp(true);
    try {
      const ipRes = await fetch("https://api.ipify.org?format=json");
      const ipData = (await ipRes.json()) as { ip?: string };
      if (!ipData.ip) return;
      const whoRes = await fetch(`https://ipwho.is/${ipData.ip}`);
      const data = (await whoRes.json()) as {
        success?: boolean;
        ip?: string;
        connection?: { isp?: string; org?: string };
      };
      if (data.success && data.ip) {
        const isp = data.connection?.isp || data.connection?.org || "Unknown ISP";
        setNetworkInfo({ ip: data.ip, isp });
        ispRef.current = isp;
      }
    } catch (err) {
      console.log("ISP lookup skipped/failed:", err);
    } finally {
      setIsFetchingIsp(false);
    }
  }, [settings.enableIspLookup]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
      if (settings.enableIspLookup) {
        fetchIspInfo();
      } else {
        setNetworkInfo(null);
      }
    }, [loadHistory, fetchIspInfo, settings.enableIspLookup])
  );

  const downloadUrl =
    settings.selectedServerId === "custom" && settings.customDownloadUrl.trim() !== ""
      ? settings.customDownloadUrl.trim()
      : DEFAULT_CLOUDFLARE_DL;
  const uploadUrl =
    settings.selectedServerId === "custom" && settings.customUploadUrl.trim() !== ""
      ? settings.customUploadUrl.trim()
      : DEFAULT_CLOUDFLARE_UL;
  const activeServerLabel =
    settings.selectedServerId === "custom" && settings.customDownloadUrl.trim() !== ""
      ? "Custom Server"
      : "Cloudflare Edge";

  const saveTestResult = useCallback(
    async (finalDownload: number, finalUpload: number) => {
      try {
        let carrier = "Unknown Network";
        let connType = "Unknown";
        let band: string | null = null;

        if (Platform.OS !== "web") {
          const net = getNetworkDetails();
          if (net?.activeTransport === "wifi") {
            const wifi = getConnectedWifiInfo();
            carrier = wifi?.ssid || "Wi-Fi";
            connType = "WiFi";
            band = wifi?.frequency ? `${wifi.frequency} MHz` : null;
          } else {
            const cells = getCellularDetails();
            const activeSim = cells.find((c) => c.isDefaultDataSim) || cells[0];
            if (activeSim) {
              carrier = activeSim.carrier || "Cellular";
              connType = activeSim.networkType || "Cellular";
              band = activeSim.band
                ? activeSim.radioTech === "NR"
                  ? `n${activeSim.band}`
                  : `B${activeSim.band}`
                : null;
            }
          }
        }

        await insertSpeedTestRecord({
          timestamp: Date.now(),
          signal: null,
          carrier,
          networkType: connType,
          download: finalDownload,
          upload: finalUpload,
          ping: pingRef.current,
          jitter: jitterRef.current,
          loadedDownPing: loadedDownRef.current,
          loadedUpPing: loadedUpRef.current,
          server: activeServerLabel,
          isp: ispRef.current,
          band,
          isMulti: settings.isMultiConnection ? 1 : 0,
          latitude: null,
          longitude: null,
        });
        await loadHistory();
      } catch (e) {
        console.error("Failed to save speed test history:", e);
      }
    },
    [loadHistory, activeServerLabel, settings.isMultiConnection]
  );

  const saveTestResultRef = useRef(saveTestResult);
  useEffect(() => {
    saveTestResultRef.current = saveTestResult;
  }, [saveTestResult]);

  useEffect(() => {
    const subPing = addPingFinishedListener((event) => {
      pingRef.current = event.pingMs >= 0 ? event.pingMs : null;
      jitterRef.current = event.jitterMs >= 0 ? event.jitterMs : null;
      setPing(pingRef.current);
      setJitter(jitterRef.current);
      setStatus("download");
      setProgress(0);
    });

    const subPingProgress = addPingProgressListener((event) => {
      if (event.pingMs >= 0) {
        setPing(event.pingMs);
      }
      setProgress(event.progress);
    });

    const subLoaded = addLoadedLatencyListener((event) => {
      if (event.phase === "download") {
        loadedDownRef.current = event.latencyMs;
        setLoadedDownPing(event.latencyMs);
      } else if (event.phase === "upload") {
        loadedUpRef.current = event.latencyMs;
        setLoadedUpPing(event.latencyMs);
      }
    });

    const subProgress = addSpeedProgressListener((event) => {
      setProgress(event.progress);
      if (event.type === "download") {
        setDownloadSpeed(event.speedMbps);
        setDownloadHistory((prev) => [...prev.slice(-30), event.speedMbps]);
      } else if (event.type === "upload") {
        setUploadSpeed(event.speedMbps);
        setUploadHistory((prev) => [...prev.slice(-30), event.speedMbps]);
      }
    });

    const subFinished = addSpeedFinishedListener((event) => {
      if (event.type === "download") {
        downloadSpeedRef.current = event.averageSpeedMbps;
        setDownloadSpeed(event.averageSpeedMbps);
        setStatus("upload");
        setProgress(0);
      } else if (event.type === "upload") {
        setUploadSpeed(event.averageSpeedMbps);
        setStatus("finished");
        setProgress(1);
        saveTestResultRef.current(downloadSpeedRef.current, event.averageSpeedMbps);
      }
    });

    const subError = addSpeedErrorListener((event) => {
      setErrorMessage(event.message);
      setStatus("error");
      setProgress(0);
    });

    return () => {
      subPing.remove();
      subPingProgress.remove();
      subLoaded.remove();
      subProgress.remove();
      subFinished.remove();
      subError.remove();
      stopSpeedTest();
    };
  }, []);

  const handleToggleMultiConnection = (val: boolean) => {
    updateSettings({ isMultiConnection: val });
  };

  const handleClearHistory = () => {
    Alert.alert("Clear Speed History", "Delete all saved speed test records?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          await clearSpeedTestHistory();
          setHistory([]);
        },
      },
    ]);
  };

  const handleDeleteRecord = async (id: number) => {
    await deleteSpeedTestById(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleStartTest = () => {
    if (status === "ping" || status === "download" || status === "upload") {
      stopSpeedTest();
      setStatus("idle");
      setProgress(0);
      return;
    }

    if (!isNativeSpeedSupported) {
      Alert.alert(
        "Android Native Feature",
        "Accurate multi-stream speed testing uses NetPilot's native OkHttp engine on Android devices."
      );
      return;
    }

    downloadSpeedRef.current = 0;
    pingRef.current = null;
    jitterRef.current = null;
    loadedDownRef.current = null;
    loadedUpRef.current = null;

    setErrorMessage(null);
    setPing(null);
    setJitter(null);
    setLoadedDownPing(null);
    setLoadedUpPing(null);
    setDownloadSpeed(0);
    setUploadSpeed(0);
    setDownloadHistory([]);
    setUploadHistory([]);
    setProgress(0);
    setStatus("ping");

    const success = startSpeedTest(downloadUrl, uploadUrl, settings.isMultiConnection);
    if (!success) {
      setErrorMessage("Could not initiate native speed test routine.");
      setStatus("error");
    }
  };

  const filteredHistory = history.filter((item) => {
    if (historyFilter === "all") return true;
    const isWifi = item.networkType.toLowerCase().includes("wifi");
    return historyFilter === "wifi" ? isWifi : !isWifi;
  });

  const currentSpeed = status === "download" ? downloadSpeed : status === "upload" ? uploadSpeed : 0;

  return {
    settings,
    status,
    errorMessage,
    isAdvancedExpanded,
    setIsAdvancedExpanded,
    handleToggleMultiConnection,
    activeServerLabel,
    progress,
    ping,
    jitter,
    loadedDownPing,
    loadedUpPing,
    downloadSpeed,
    uploadSpeed,
    history: filteredHistory,
    totalHistoryCount: history.length,
    historyFilter,
    setHistoryFilter,
    downloadHistory,
    uploadHistory,
    networkInfo,
    isFetchingIsp,
    fetchIspInfo,
    pulseAnim,
    fadeAnim,
    clearHistory: handleClearHistory,
    deleteRecord: handleDeleteRecord,
    handleStartTest,
    currentSpeed,
  };
}
