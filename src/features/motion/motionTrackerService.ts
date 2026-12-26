import { Platform } from "react-native";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { appStorage } from "../../store/useAppStore";
import {
  createInitialFilterState,
  downsampleRoute,
  getMotionProfile,
  processGpsFix,
  type GpsFix,
  type MotionFilterState,
  type MotionMode,
  type RoutePoint,
} from "../../utils/motionMath";

export const MOTION_BG_TASK = "NETPILOT_MOTION_GPS_TASK";
const SESSION_STORAGE_KEY = "netpilot-motion-session-v1";
const MAX_STORED_ROUTE_POINTS = 400;
const MAX_SPARKLINE_POINTS = 36;
const MIN_ROUTE_SAMPLE_INTERVAL_MS = 2000;

export type RecordingState = "idle" | "recording" | "paused";

export interface MotionSessionSnapshot {
  recordingState: RecordingState;
  mode: MotionMode;
  autoPause: boolean;
  isAutoPaused: boolean;
  isBackgroundActive: boolean;
  startedAt: number | null;
  lastResumeAt: number | null;
  accumulatedDurationMs: number;
  movingMs: number;
  distanceM: number;
  maxSpeedMps: number;
  currentSpeedMps: number;
  rawSpeedMps: number;
  elevationGainM: number;
  currentAltitudeM: number | null;
  accuracyM: number | null;
  headingDeg: number | null;
  lastFixAt: number | null;
  speedSamplesMps: number[];
  routePoints: RoutePoint[];
  lastMilestoneIndex: number;
  filterState: MotionFilterState;
}

type SessionListener = (snapshot: MotionSessionSnapshot) => void;

export function createEmptySnapshot(mode: MotionMode = "cycle", autoPause = true): MotionSessionSnapshot {
  return {
    recordingState: "idle",
    mode,
    autoPause,
    isAutoPaused: false,
    isBackgroundActive: false,
    startedAt: null,
    lastResumeAt: null,
    accumulatedDurationMs: 0,
    movingMs: 0,
    distanceM: 0,
    maxSpeedMps: 0,
    currentSpeedMps: 0,
    rawSpeedMps: 0,
    elevationGainM: 0,
    currentAltitudeM: null,
    accuracyM: null,
    headingDeg: null,
    lastFixAt: null,
    speedSamplesMps: [],
    routePoints: [],
    lastMilestoneIndex: 0,
    filterState: createInitialFilterState(),
  };
}

let activeSnapshot: MotionSessionSnapshot | null = null;
const listeners = new Set<SessionListener>();
const milestoneListeners = new Set<(milestoneKm: number, mode: MotionMode) => void>();

function loadPersistedSnapshot(): MotionSessionSnapshot {
  if (activeSnapshot) return activeSnapshot;
  try {
    const raw = appStorage.getString(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MotionSessionSnapshot>;
      if (parsed && parsed.recordingState && parsed.mode) {
        activeSnapshot = {
          ...createEmptySnapshot(parsed.mode, parsed.autoPause ?? true),
          ...parsed,
          filterState: parsed.filterState ?? createInitialFilterState(),
          speedSamplesMps: Array.isArray(parsed.speedSamplesMps) ? parsed.speedSamplesMps : [],
          routePoints: Array.isArray(parsed.routePoints) ? parsed.routePoints : [],
        };
        return activeSnapshot;
      }
    }
  } catch {
    // Ignore malformed persisted session
  }
  activeSnapshot = createEmptySnapshot();
  return activeSnapshot;
}

function persistSnapshot(snapshot: MotionSessionSnapshot): void {
  activeSnapshot = snapshot;
  try {
    if (snapshot.recordingState === "idle") {
      appStorage.remove(SESSION_STORAGE_KEY);
    } else {
      appStorage.set(SESSION_STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // Non-fatal storage failure
  }
  listeners.forEach((cb) => cb(snapshot));
}

export function getSessionSnapshot(): MotionSessionSnapshot {
  return loadPersistedSnapshot();
}

export function subscribeToSession(listener: SessionListener): () => void {
  listeners.add(listener);
  listener(loadPersistedSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeToMilestones(listener: (milestoneMeters: number, mode: MotionMode) => void): () => void {
  milestoneListeners.add(listener);
  return () => {
    milestoneListeners.delete(listener);
  };
}

export function getElapsedDurationMs(snapshot: MotionSessionSnapshot, now = Date.now()): number {
  if (snapshot.recordingState === "recording" && snapshot.lastResumeAt !== null) {
    return snapshot.accumulatedDurationMs + Math.max(0, now - snapshot.lastResumeAt);
  }
  return snapshot.accumulatedDurationMs;
}

export function locationObjectToFix(loc: Location.LocationObject): GpsFix {
  return {
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    altitude: loc.coords.altitude ?? null,
    speed: loc.coords.speed ?? null,
    accuracy: loc.coords.accuracy ?? null,
    heading: loc.coords.heading ?? null,
    timestamp: loc.timestamp || Date.now(),
  };
}

export function applyFixToSession(fix: GpsFix, options?: { mode?: MotionMode; autoPause?: boolean }): void {
  const current = loadPersistedSnapshot();
  const mode = options?.mode ?? current.mode;
  const autoPause = options?.autoPause ?? current.autoPause;
  const profile = getMotionProfile(mode);

  const processed = processGpsFix(current.filterState, fix, mode);

  if (!processed.accepted) {
    // Still surface raw accuracy so the GPS lock badge reflects real-world signal
    persistSnapshot({
      ...current,
      accuracyM: fix.accuracy,
      lastFixAt: Date.now(),
    });
    return;
  }

  const isRecording = current.recordingState === "recording";
  const nextDistance = isRecording ? current.distanceM + processed.distanceDeltaM : current.distanceM;
  const nextElevationGain = isRecording ? current.elevationGainM + processed.elevationDeltaM : current.elevationGainM;
  const nextMaxSpeed = isRecording ? Math.max(current.maxSpeedMps, processed.smoothedSpeedMps) : current.maxSpeedMps;
  const isAutoPaused = isRecording && autoPause && !processed.isMoving;
  const validDeltaMs = processed.timeDeltaMs > 0 && processed.timeDeltaMs <= 30000 ? processed.timeDeltaMs : 0;
  const nextMovingMs =
    isRecording && (!autoPause || processed.isMoving) ? current.movingMs + validDeltaMs : current.movingMs;

  const nextSparkline = [...current.speedSamplesMps.slice(-(MAX_SPARKLINE_POINTS - 1)), processed.smoothedSpeedMps];

  let nextRoutePoints = current.routePoints;
  if (isRecording) {
    const lastPt = current.routePoints[current.routePoints.length - 1];
    const shouldAppend =
      !lastPt || fix.timestamp - lastPt.ts >= MIN_ROUTE_SAMPLE_INTERVAL_MS || processed.distanceDeltaM >= 15;
    if (shouldAppend) {
      const appended: RoutePoint[] = [
        ...current.routePoints,
        {
          lat: fix.latitude,
          lon: fix.longitude,
          alt: fix.altitude,
          spd: processed.smoothedSpeedMps,
          ts: fix.timestamp,
        },
      ];
      nextRoutePoints =
        appended.length > MAX_STORED_ROUTE_POINTS * 1.25
          ? downsampleRoute(appended, MAX_STORED_ROUTE_POINTS)
          : appended;
    }
  }

  let nextMilestoneIndex = current.lastMilestoneIndex;
  if (isRecording && profile.milestoneDistanceM > 0) {
    const reached = Math.floor(nextDistance / profile.milestoneDistanceM);
    if (reached > current.lastMilestoneIndex) {
      nextMilestoneIndex = reached;
      milestoneListeners.forEach((cb) => cb(reached * profile.milestoneDistanceM, mode));
    }
  }

  persistSnapshot({
    ...current,
    mode,
    autoPause,
    isAutoPaused,
    filterState: processed.nextState,
    currentSpeedMps: processed.smoothedSpeedMps,
    rawSpeedMps: processed.rawSpeedMps,
    accuracyM: fix.accuracy,
    headingDeg: fix.heading !== null && fix.heading >= 0 ? fix.heading : current.headingDeg,
    currentAltitudeM: fix.altitude ?? current.currentAltitudeM,
    lastFixAt: Date.now(),
    distanceM: nextDistance,
    elevationGainM: nextElevationGain,
    maxSpeedMps: nextMaxSpeed,
    movingMs: nextMovingMs,
    speedSamplesMps: nextSparkline,
    routePoints: nextRoutePoints,
    lastMilestoneIndex: nextMilestoneIndex,
  });
}

export function startSessionRecord(params: {
  mode: MotionMode;
  autoPause: boolean;
  isBackgroundActive: boolean;
}): MotionSessionSnapshot {
  const prev = loadPersistedSnapshot();
  const now = Date.now();
  const next: MotionSessionSnapshot = {
    ...createEmptySnapshot(params.mode, params.autoPause),
    recordingState: "recording",
    isBackgroundActive: params.isBackgroundActive,
    startedAt: now,
    lastResumeAt: now,
    accuracyM: prev.accuracyM,
    currentAltitudeM: prev.currentAltitudeM,
    headingDeg: prev.headingDeg,
    currentSpeedMps: prev.currentSpeedMps,
    rawSpeedMps: prev.rawSpeedMps,
    filterState: prev.filterState,
  };
  persistSnapshot(next);
  return next;
}

export function pauseSessionRecord(): MotionSessionSnapshot {
  const current = loadPersistedSnapshot();
  if (current.recordingState !== "recording") return current;
  const now = Date.now();
  const next: MotionSessionSnapshot = {
    ...current,
    recordingState: "paused",
    isAutoPaused: false,
    accumulatedDurationMs: getElapsedDurationMs(current, now),
    lastResumeAt: null,
  };
  persistSnapshot(next);
  return next;
}

export function resumeSessionRecord(isBackgroundActive?: boolean): MotionSessionSnapshot {
  const current = loadPersistedSnapshot();
  if (current.recordingState !== "paused") return current;
  const next: MotionSessionSnapshot = {
    ...current,
    recordingState: "recording",
    isBackgroundActive: isBackgroundActive ?? current.isBackgroundActive,
    lastResumeAt: Date.now(),
  };
  persistSnapshot(next);
  return next;
}

export function resetSessionRecord(mode?: MotionMode, autoPause?: boolean): MotionSessionSnapshot {
  const current = loadPersistedSnapshot();
  const next = createEmptySnapshot(mode ?? current.mode, autoPause ?? current.autoPause);
  next.accuracyM = current.accuracyM;
  next.currentAltitudeM = current.currentAltitudeM;
  next.headingDeg = current.headingDeg;
  persistSnapshot(next);
  return next;
}

export function setSessionMode(mode: MotionMode, autoPause: boolean): void {
  const current = loadPersistedSnapshot();
  if (current.mode === mode && current.autoPause === autoPause) return;
  persistSnapshot({
    ...current,
    mode,
    autoPause,
  });
}

export function setSessionBackgroundActive(active: boolean): void {
  const current = loadPersistedSnapshot();
  if (current.isBackgroundActive === active) return;
  persistSnapshot({
    ...current,
    isBackgroundActive: active,
  });
}

export async function isBackgroundTaskRunning(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    return await Location.hasStartedLocationUpdatesAsync(MOTION_BG_TASK);
  } catch {
    return false;
  }
}

export async function startBackgroundLocationUpdates(mode: MotionMode): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const profile = getMotionProfile(mode);
    const alreadyRunning = await isBackgroundTaskRunning();
    if (alreadyRunning) {
      await Location.stopLocationUpdatesAsync(MOTION_BG_TASK).catch(() => {});
    }
    await Location.startLocationUpdatesAsync(MOTION_BG_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: profile.timeIntervalMs,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: `NetPilot ${profile.label} Speedometer`,
        notificationBody: "Recording live GPS speed and trip distance.",
        notificationColor: profile.accentColor,
      },
    });
    setSessionBackgroundActive(true);
    return true;
  } catch (err) {
    console.warn("Could not start background location updates:", err);
    setSessionBackgroundActive(false);
    return false;
  }
}

export async function stopBackgroundLocationUpdates(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const running = await isBackgroundTaskRunning();
    if (running) {
      await Location.stopLocationUpdatesAsync(MOTION_BG_TASK);
    }
  } catch (err) {
    console.warn("Could not stop background location updates:", err);
  } finally {
    setSessionBackgroundActive(false);
  }
}

// Register background task once at module scope (required by expo-task-manager)
if (Platform.OS !== "web" && !TaskManager.isTaskDefined(MOTION_BG_TASK)) {
  TaskManager.defineTask(MOTION_BG_TASK, async ({ data, error }) => {
    if (error) {
      console.warn("Background GPS task error:", error);
      return;
    }
    const payload = data as { locations?: Location.LocationObject[] } | undefined;
    const locations = payload?.locations;
    if (!Array.isArray(locations) || locations.length === 0) return;

    for (const loc of locations) {
      applyFixToSession(locationObjectToFix(loc));
    }
  });
}
