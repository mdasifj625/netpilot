import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking, Platform, Share } from "react-native";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import { useAppStore } from "../../store/useAppStore";
import {
  clearMotionTrips,
  deleteMotionTripById,
  fetchMotionTrips,
  fetchMotionTripsPage,
  insertMotionTrip,
  tripToGpx,
  tripsToCsv,
  type MotionTripFilter,
} from "../../database/motionTripsRepo";
import { type MotionTripSelect } from "../../database/schema";
import { downsampleRoute, getMotionProfile, type MotionMode } from "../../utils/motionMath";
import {
  applyFixToSession,
  createEmptySnapshot,
  getElapsedDurationMs,
  getSessionSnapshot,
  isBackgroundTaskRunning,
  locationObjectToFix,
  pauseSessionRecord,
  resetSessionRecord,
  resumeSessionRecord,
  setSessionMode,
  startBackgroundLocationUpdates,
  startSessionRecord,
  stopBackgroundLocationUpdates,
  subscribeToMilestones,
  subscribeToSession,
  type MotionSessionSnapshot,
} from "./motionTrackerService";

const KEEP_AWAKE_TAG = "netpilot-motion-speedometer";
export const TRIPS_PAGE_SIZE = 5;

export function useMotionViewModel() {
  const { settings, updateSettings } = useAppStore();
  const [snapshot, setSnapshot] = useState<MotionSessionSnapshot>(() => getSessionSnapshot());
  const [mode, setModeState] = useState<MotionMode>(() => {
    const existing = getSessionSnapshot();
    return existing.recordingState !== "idle" ? existing.mode : settings.defaultMotionMode;
  });
  const [elapsedMs, setElapsedMs] = useState<number>(() => getElapsedDurationMs(getSessionSnapshot()));
  const [isHudMode, setIsHudMode] = useState(false);

  const [locationGranted, setLocationGranted] = useState<boolean | null>(Platform.OS === "web" ? true : null);
  const [bgLocationGranted, setBgLocationGranted] = useState<boolean>(false);
  const [servicesEnabled, setServicesEnabled] = useState<boolean>(true);
  const [isFocused, setIsFocused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [trips, setTrips] = useState<MotionTripSelect[]>([]);
  const [tripFilter, setTripFilterState] = useState<MotionTripFilter>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFilteredCount, setTotalFilteredCount] = useState(0);
  const [totalTripsCount, setTotalTripsCount] = useState(0);

  const watchSubRef = useRef<Location.LocationSubscription | null>(null);
  const modeRef = useRef(mode);
  const autoPauseRef = useRef(settings.motionAutoPause);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    autoPauseRef.current = settings.motionAutoPause;
  }, [settings.motionAutoPause]);

  // Subscribe to shared session state & milestone haptics
  useEffect(() => {
    const unsubSession = subscribeToSession((next) => {
      setSnapshot(next);
      setElapsedMs(getElapsedDurationMs(next));
    });
    const unsubMilestones = subscribeToMilestones(() => {
      if (settings.enableHaptics && Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    });
    return () => {
      unsubSession();
      unsubMilestones();
    };
  }, [settings.enableHaptics]);

  // Keep elapsed timer ticking smoothly while recording
  useEffect(() => {
    if (snapshot.recordingState !== "recording") return;
    const timer = setInterval(() => {
      setElapsedMs(getElapsedDurationMs(getSessionSnapshot()));
    }, 500);
    return () => clearInterval(timer);
  }, [snapshot.recordingState]);

  const checkLocationPermissions = useCallback(async () => {
    if (Platform.OS === "web") {
      setLocationGranted(true);
      setBgLocationGranted(false);
      setServicesEnabled(true);
      return { fgOk: true, bgOk: false, servicesOk: true };
    }
    try {
      const [fg, bg, enabled] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.getBackgroundPermissionsAsync(),
        Location.hasServicesEnabledAsync(),
      ]);
      const fgOk = fg.status === "granted" && (Platform.OS !== "android" || fg.android?.accuracy === "fine");
      const bgOk = bg.status === "granted";
      setLocationGranted(fgOk);
      setBgLocationGranted(bgOk);
      setServicesEnabled(enabled);
      return { fgOk, bgOk, servicesOk: enabled };
    } catch {
      setLocationGranted(false);
      setBgLocationGranted(false);
      return { fgOk: false, bgOk: false, servicesOk: false };
    }
  }, []);

  const requestForegroundLocation = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === "web") {
      setLocationGranted(true);
      return true;
    }
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      const fineOk = res.status === "granted" && (Platform.OS !== "android" || res.android?.accuracy === "fine");
      const enabled = await Location.hasServicesEnabledAsync();
      setLocationGranted(fineOk);
      setServicesEnabled(enabled);

      if (!fineOk) {
        if (res.status === "granted") {
          Alert.alert(
            "Precise Location Required",
            "GPS speedometer needs 'Precise Location' (not Approximate) for accurate speed and distance.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
        } else {
          Alert.alert(
            "Location Permission Required",
            "Grant location access to measure live GPS speed, distance, and elevation. All trip data stays on your device."
          );
        }
      }
      return fineOk;
    } catch (err) {
      console.warn("Failed to request foreground location:", err);
      return false;
    }
  }, []);

  const requestBackgroundLocation = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === "web") return false;
    const fgOk = await requestForegroundLocation();
    if (!fgOk) return false;
    try {
      const current = await Location.getBackgroundPermissionsAsync();
      if (current.status === "granted") {
        setBgLocationGranted(true);
        return true;
      }
      const proceed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          "Allow Background Tracking",
          "To keep recording speed and distance when your screen is locked, choose 'Allow all the time' on the next Android settings prompt. NetPilot shows a persistent notification while recording and never uploads your location.",
          [
            { text: "Not Now", style: "cancel", onPress: () => resolve(false) },
            { text: "Continue", onPress: () => resolve(true) },
          ]
        );
      });
      if (!proceed) return false;

      const res = await Location.requestBackgroundPermissionsAsync();
      const granted = res.status === "granted";
      setBgLocationGranted(granted);
      if (!granted) {
        Alert.alert(
          "Foreground Mode Active",
          "Background location was not granted. Speedometer will continue working while the app stays open."
        );
      }
      return granted;
    } catch (err) {
      console.warn("Background location request failed:", err);
      return false;
    }
  }, [requestForegroundLocation]);

  const stopForegroundWatcher = useCallback(() => {
    if (watchSubRef.current) {
      watchSubRef.current.remove();
      watchSubRef.current = null;
    }
  }, []);

  const startForegroundWatcher = useCallback(async () => {
    if (Platform.OS === "web" || watchSubRef.current) return;
    const profile = getMotionProfile(modeRef.current);
    try {
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: profile.timeIntervalMs,
          distanceInterval: 0,
        },
        (loc) => {
          applyFixToSession(locationObjectToFix(loc), {
            mode: modeRef.current,
            autoPause: autoPauseRef.current,
          });
        }
      );
      watchSubRef.current = sub;
    } catch (err) {
      console.warn("Foreground GPS watcher failed:", err);
    }
  }, []);

  // Load saved trips from SQLite
  const loadTrips = useCallback(
    async (targetPage?: number, targetFilter?: MotionTripFilter) => {
      const p = targetPage ?? page;
      const f = targetFilter ?? tripFilter;
      try {
        const [pageRes, allPage] = await Promise.all([
          fetchMotionTripsPage({ page: p, pageSize: TRIPS_PAGE_SIZE, filter: f }),
          f === "all" ? null : fetchMotionTripsPage({ page: 1, pageSize: 1, filter: "all" }),
        ]);
        setTrips(pageRes.items);
        setPage(pageRes.page);
        setTotalPages(pageRes.totalPages);
        setTotalFilteredCount(pageRes.totalCount);
        setTotalTripsCount(allPage ? allPage.totalCount : pageRes.totalCount);
      } catch (e) {
        console.error("Failed to load motion trips:", e);
      }
    },
    [page, tripFilter]
  );

  const setTripFilter = useCallback(
    (next: MotionTripFilter) => {
      setTripFilterState(next);
      setPage(1);
      loadTrips(1, next);
    },
    [loadTrips]
  );

  const goToPage = useCallback(
    (nextPage: number) => {
      const clamped = Math.max(1, Math.min(nextPage, totalPages));
      setPage(clamped);
      loadTrips(clamped, tripFilter);
    },
    [totalPages, tripFilter, loadTrips]
  );

  // Screen focus lifecycle: refresh permissions, trips, and keep-awake
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      checkLocationPermissions();
      loadTrips();
      return () => {
        setIsFocused(false);
      };
    }, [checkLocationPermissions, loadTrips])
  );

  // Manage keep-awake when focused or HUD active
  useEffect(() => {
    if (Platform.OS === "web") return;
    const shouldStayAwake = (isFocused || isHudMode) && settings.motionKeepAwake;
    if (shouldStayAwake) {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    } else {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [isFocused, isHudMode, settings.motionKeepAwake]);

  // Manage a single active GPS stream (background task OR foreground watcher)
  useEffect(() => {
    if (Platform.OS === "web" || !locationGranted || !servicesEnabled) {
      stopForegroundWatcher();
      return;
    }

    let cancelled = false;
    (async () => {
      const bgRunning = await isBackgroundTaskRunning();
      if (cancelled) return;
      if (bgRunning) {
        stopForegroundWatcher();
        return;
      }
      if (isFocused || isHudMode || snapshot.recordingState === "recording") {
        stopForegroundWatcher();
        await startForegroundWatcher();
      } else {
        stopForegroundWatcher();
      }
    })();

    return () => {
      cancelled = true;
      stopForegroundWatcher();
    };
  }, [
    isFocused,
    isHudMode,
    locationGranted,
    servicesEnabled,
    mode,
    snapshot.recordingState,
    snapshot.isBackgroundActive,
    startForegroundWatcher,
    stopForegroundWatcher,
  ]);

  // Switch activity profile
  const handleSelectMode = useCallback(
    async (nextMode: MotionMode) => {
      if (snapshot.recordingState !== "idle" && nextMode !== snapshot.mode) {
        Alert.alert("Trip In Progress", "Stop or reset the current trip before switching activity mode.");
        return;
      }
      setModeState(nextMode);
      setSessionMode(nextMode, settings.motionAutoPause);
      updateSettings({ defaultMotionMode: nextMode });
      if (settings.enableHaptics && Platform.OS !== "web") {
        Haptics.selectionAsync().catch(() => {});
      }
    },
    [snapshot.recordingState, snapshot.mode, settings.motionAutoPause, settings.enableHaptics, updateSettings]
  );

  const handleToggleAutoPause = useCallback(
    (val: boolean) => {
      updateSettings({ motionAutoPause: val });
      setSessionMode(modeRef.current, val);
    },
    [updateSettings]
  );

  const handleStartRecording = useCallback(async () => {
    if (Platform.OS === "web") {
      startSessionRecord({ mode: modeRef.current, autoPause: settings.motionAutoPause, isBackgroundActive: false });
      return;
    }
    const { fgOk, bgOk, servicesOk } = await checkLocationPermissions();
    let hasFg = fgOk;
    if (!hasFg) {
      hasFg = await requestForegroundLocation();
      if (!hasFg) return;
    }
    if (!servicesOk) {
      const enabledNow = await Location.hasServicesEnabledAsync();
      setServicesEnabled(enabledNow);
      if (!enabledNow) {
        Alert.alert("GPS Disabled", "Please turn on device Location Services to record a trip.");
        return;
      }
    }

    let bgStarted = false;
    if (settings.motionBackgroundTracking && bgOk) {
      stopForegroundWatcher();
      bgStarted = await startBackgroundLocationUpdates(modeRef.current);
    }

    startSessionRecord({
      mode: modeRef.current,
      autoPause: settings.motionAutoPause,
      isBackgroundActive: bgStarted,
    });

    if (!bgStarted) {
      await startForegroundWatcher();
    }

    if (settings.enableHaptics) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  }, [
    checkLocationPermissions,
    requestForegroundLocation,
    settings.motionAutoPause,
    settings.motionBackgroundTracking,
    settings.enableHaptics,
    startForegroundWatcher,
    stopForegroundWatcher,
  ]);

  const handlePauseRecording = useCallback(async () => {
    pauseSessionRecord();
    if (settings.enableHaptics && Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [settings.enableHaptics]);

  const handleResumeRecording = useCallback(async () => {
    let bgActive = snapshot.isBackgroundActive;
    if (Platform.OS !== "web" && settings.motionBackgroundTracking && bgLocationGranted && !bgActive) {
      stopForegroundWatcher();
      bgActive = await startBackgroundLocationUpdates(modeRef.current);
    }
    resumeSessionRecord(bgActive);
    if (settings.enableHaptics && Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  }, [
    snapshot.isBackgroundActive,
    settings.motionBackgroundTracking,
    bgLocationGranted,
    settings.enableHaptics,
    stopForegroundWatcher,
  ]);

  const finalizeAndSaveTrip = useCallback(async () => {
    const current = getSessionSnapshot();
    const totalDurationMs = getElapsedDurationMs(current);
    const shouldSave = current.distanceM >= 20 || totalDurationMs >= 15_000;

    setIsSaving(true);
    try {
      await stopBackgroundLocationUpdates();

      if (shouldSave && current.startedAt) {
        const effectiveMovingMs = current.movingMs > 0 ? current.movingMs : totalDurationMs;
        const avgSpeedMps = effectiveMovingMs > 0 ? current.distanceM / (effectiveMovingMs / 1000) : 0;
        const compactRoute = downsampleRoute(current.routePoints, 400);

        await insertMotionTrip({
          mode: current.mode,
          startedAt: current.startedAt,
          endedAt: Date.now(),
          durationMs: totalDurationMs,
          movingMs: effectiveMovingMs,
          distanceM: current.distanceM,
          avgSpeedMps,
          maxSpeedMps: Math.max(current.maxSpeedMps, avgSpeedMps),
          elevationGainM: current.elevationGainM,
          pointsCount: compactRoute.length,
          routeJson: compactRoute.length > 0 ? JSON.stringify(compactRoute) : null,
        });
        await loadTrips(1, tripFilter);
        if (settings.enableHaptics && Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      }
      resetSessionRecord(modeRef.current, settings.motionAutoPause);
      setElapsedMs(0);
    } catch (err) {
      console.error("Failed to save motion trip:", err);
      Alert.alert("Save Failed", "Could not save this trip to local storage.");
    } finally {
      setIsSaving(false);
    }
  }, [loadTrips, tripFilter, settings.enableHaptics, settings.motionAutoPause]);

  const handleStopAndSave = useCallback(() => {
    const current = getSessionSnapshot();
    const totalDurationMs = getElapsedDurationMs(current);
    if (current.distanceM < 20 && totalDurationMs < 15_000) {
      Alert.alert("Discard Short Trip?", "This trip is very short. Stop and discard it?", [
        { text: "Keep Recording", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: async () => {
            await stopBackgroundLocationUpdates();
            resetSessionRecord(modeRef.current, settings.motionAutoPause);
            setElapsedMs(0);
          },
        },
      ]);
      return;
    }
    Alert.alert("Finish & Save Trip", "Stop recording and save this trip to your local history?", [
      { text: "Cancel", style: "cancel" },
      { text: "Save Trip", onPress: finalizeAndSaveTrip },
    ]);
  }, [finalizeAndSaveTrip, settings.motionAutoPause]);

  const handleDiscardTrip = useCallback(() => {
    Alert.alert("Discard Trip", "Clear current live trip data without saving?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await stopBackgroundLocationUpdates();
          resetSessionRecord(modeRef.current, settings.motionAutoPause);
          setElapsedMs(0);
        },
      },
    ]);
  }, [settings.motionAutoPause]);

  const handleDeleteTrip = useCallback(
    async (id: number) => {
      await deleteMotionTripById(id);
      const nextPage = trips.length === 1 && page > 1 ? page - 1 : page;
      await loadTrips(nextPage, tripFilter);
    },
    [trips.length, page, loadTrips, tripFilter]
  );

  const handleClearTrips = useCallback(() => {
    Alert.alert("Clear Trip History", "Delete all saved GPS trips?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          await clearMotionTrips();
          setTrips([]);
          setPage(1);
          setTotalPages(1);
          setTotalFilteredCount(0);
          setTotalTripsCount(0);
        },
      },
    ]);
  }, []);

  const handleShareTripGpx = useCallback(async (trip: MotionTripSelect) => {
    try {
      const gpx = tripToGpx(trip);
      await Share.share({
        title: `NetPilot ${trip.mode.toUpperCase()} Trip (GPX)`,
        message: gpx,
      });
    } catch {
      Alert.alert("Export Failed", "Could not share GPX track.");
    }
  }, []);

  const handleExportTripsCsv = useCallback(async () => {
    try {
      const rows = await fetchMotionTrips(1000, "all");
      if (rows.length === 0) {
        Alert.alert("Nothing to Export", "Record at least one trip first.");
        return;
      }
      await Share.share({
        title: "NetPilot Motion Trips (CSV)",
        message: tripsToCsv(rows),
      });
    } catch {
      Alert.alert("Export Failed", "Could not share trips CSV.");
    }
  }, []);

  const effectiveMovingMs = snapshot.movingMs > 0 ? snapshot.movingMs : elapsedMs;
  const avgSpeedMps =
    snapshot.recordingState !== "idle" && effectiveMovingMs > 1000
      ? snapshot.distanceM / (effectiveMovingMs / 1000)
      : 0;

  return {
    settings,
    snapshot: snapshot ?? createEmptySnapshot(mode, settings.motionAutoPause),
    mode,
    profile: getMotionProfile(mode),
    elapsedMs,
    avgSpeedMps,
    isHudMode,
    setIsHudMode,
    locationGranted,
    bgLocationGranted,
    servicesEnabled,
    isSaving,
    trips,
    tripFilter,
    setTripFilter,
    page,
    totalPages,
    goToPage,
    totalFilteredCount,
    totalTripsCount,
    requestForegroundLocation,
    requestBackgroundLocation,
    handleSelectMode,
    handleToggleAutoPause,
    handleStartRecording,
    handlePauseRecording,
    handleResumeRecording,
    handleStopAndSave,
    handleDiscardTrip,
    handleDeleteTrip,
    handleClearTrips,
    handleShareTripGpx,
    handleExportTripsCsv,
  };
}
