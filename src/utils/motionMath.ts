export type MotionMode = "run" | "cycle" | "bike" | "car" | "train";
export type SpeedUnit = "kmh" | "mph" | "ms";

export interface GpsFix {
  latitude: number;
  longitude: number;
  altitude: number | null;
  speed: number | null;
  accuracy: number | null;
  heading: number | null;
  timestamp: number;
}

export interface RoutePoint {
  lat: number;
  lon: number;
  alt: number | null;
  spd: number;
  ts: number;
}

export interface MotionProfile {
  id: MotionMode;
  label: string;
  subtitle: string;
  accentColor: string;
  needleColor: string;
  gradientStops: [string, string, string];
  maxAccuracyM: number;
  minMovingSpeedMps: number;
  maxPlausibleSpeedMps: number;
  emaAlpha: number;
  milestoneDistanceM: number;
  timeIntervalMs: number;
  ticksByUnit: Record<SpeedUnit, readonly number[]>;
}

export const MOTION_PROFILES: Record<MotionMode, MotionProfile> = {
  run: {
    id: "run",
    label: "Run",
    subtitle: "Running & jogging",
    accentColor: "#10b981",
    needleColor: "#34d399",
    gradientStops: ["#10b981", "#2dd4bf", "#22d3ee"],
    maxAccuracyM: 25,
    minMovingSpeedMps: 0.55,
    maxPlausibleSpeedMps: 14,
    emaAlpha: 0.35,
    milestoneDistanceM: 1000,
    timeIntervalMs: 800,
    ticksByUnit: {
      kmh: [0, 3, 6, 9, 12, 15, 18, 21, 25],
      mph: [0, 2, 4, 6, 8, 10, 12, 14, 16],
      ms: [0, 1, 2, 3, 4, 5, 6, 7],
    },
  },
  cycle: {
    id: "cycle",
    label: "Cycle",
    subtitle: "Road & MTB cycling",
    accentColor: "#3b82f6",
    needleColor: "#60a5fa",
    gradientStops: ["#0ea5e9", "#6366f1", "#d946ef"],
    maxAccuracyM: 35,
    minMovingSpeedMps: 0.7,
    maxPlausibleSpeedMps: 35,
    emaAlpha: 0.4,
    milestoneDistanceM: 5000,
    timeIntervalMs: 700,
    ticksByUnit: {
      kmh: [0, 5, 10, 15, 20, 30, 40, 50, 60],
      mph: [0, 5, 10, 15, 20, 25, 30, 35, 40],
      ms: [0, 2, 4, 6, 8, 10, 12, 15, 18],
    },
  },
  bike: {
    id: "bike",
    label: "Bike",
    subtitle: "Motorbike & scooter",
    accentColor: "#f59e0b",
    needleColor: "#fb923c",
    gradientStops: ["#f59e0b", "#f97316", "#ef4444"],
    maxAccuracyM: 45,
    minMovingSpeedMps: 0.9,
    maxPlausibleSpeedMps: 90,
    emaAlpha: 0.48,
    milestoneDistanceM: 10000,
    timeIntervalMs: 500,
    ticksByUnit: {
      kmh: [0, 20, 40, 60, 80, 100, 120, 140, 160],
      mph: [0, 10, 20, 30, 40, 50, 60, 80, 100],
      ms: [0, 5, 10, 15, 20, 25, 30, 35, 45],
    },
  },
  car: {
    id: "car",
    label: "Car",
    subtitle: "Road & highway drive",
    accentColor: "#6366f1",
    needleColor: "#a5b4fc",
    gradientStops: ["#38bdf8", "#6366f1", "#f43f5e"],
    maxAccuracyM: 50,
    minMovingSpeedMps: 1.0,
    maxPlausibleSpeedMps: 100,
    emaAlpha: 0.45,
    milestoneDistanceM: 25000,
    timeIntervalMs: 500,
    ticksByUnit: {
      kmh: [0, 20, 40, 60, 80, 110, 140, 180, 220],
      mph: [0, 15, 30, 45, 60, 80, 100, 120, 140],
      ms: [0, 10, 20, 30, 40, 50, 60],
    },
  },
  train: {
    id: "train",
    label: "Train",
    subtitle: "Metro, rail & express",
    accentColor: "#c084fc",
    needleColor: "#e879f9",
    gradientStops: ["#22d3ee", "#a855f7", "#ec4899"],
    maxAccuracyM: 65,
    minMovingSpeedMps: 1.1,
    maxPlausibleSpeedMps: 130,
    emaAlpha: 0.3,
    milestoneDistanceM: 50000,
    timeIntervalMs: 1000,
    ticksByUnit: {
      kmh: [0, 40, 80, 120, 160, 200, 250, 300, 350],
      mph: [0, 25, 50, 75, 100, 130, 160, 190, 220],
      ms: [0, 15, 30, 45, 60, 75, 90, 100],
    },
  },
};

export const MOTION_MODE_LIST: MotionProfile[] = [
  MOTION_PROFILES.run,
  MOTION_PROFILES.cycle,
  MOTION_PROFILES.bike,
  MOTION_PROFILES.car,
  MOTION_PROFILES.train,
];

export function getMotionProfile(mode: MotionMode): MotionProfile {
  return MOTION_PROFILES[mode] ?? MOTION_PROFILES.cycle;
}

export function getSpeedUnitLabel(unit: SpeedUnit): string {
  if (unit === "mph") return "mph";
  if (unit === "ms") return "m/s";
  return "km/h";
}

export function convertSpeed(mps: number, unit: SpeedUnit): number {
  if (!Number.isFinite(mps) || mps <= 0) return 0;
  if (unit === "mph") return mps * 2.23693629;
  if (unit === "ms") return mps;
  return mps * 3.6;
}

export function formatSpeedValue(mps: number, unit: SpeedUnit): string {
  const value = convertSpeed(mps, unit);
  if (unit === "ms") return value.toFixed(1);
  return value >= 100 ? value.toFixed(0) : value.toFixed(1);
}

export function formatDistance(meters: number, unit: SpeedUnit): { value: string; unit: string } {
  const safe = Number.isFinite(meters) && meters > 0 ? meters : 0;
  if (unit === "mph") {
    const miles = safe / 1609.344;
    if (miles < 0.1) {
      return { value: Math.round(safe * 3.28084).toString(), unit: "ft" };
    }
    return { value: miles.toFixed(2), unit: "mi" };
  }
  if (safe < 1000) {
    return { value: Math.round(safe).toString(), unit: "m" };
  }
  return { value: (safe / 1000).toFixed(2), unit: "km" };
}

export function formatPace(mps: number, unit: SpeedUnit): { value: string; unit: string } {
  const paceUnit = unit === "mph" ? "min/mi" : "min/km";
  if (!Number.isFinite(mps) || mps < 0.5) {
    return { value: "--:--", unit: paceUnit };
  }
  const distancePerUnit = unit === "mph" ? 1609.344 : 1000;
  const totalSec = Math.round(distancePerUnit / mps);
  if (!Number.isFinite(totalSec) || totalSec > 3599) {
    return { value: "--:--", unit: paceUnit };
  }
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return { value: `${mins}:${String(secs).padStart(2, "0")}`, unit: paceUnit };
}

export function formatDuration(ms: number): string {
  const safeSec = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatElevation(meters: number | null | undefined, unit: SpeedUnit): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return "—";
  if (unit === "mph") {
    return `${Math.round(meters * 3.28084)} ft`;
  }
  return `${Math.round(meters)} m`;
}

export function formatHeading(deg: number | null | undefined): string {
  if (deg === null || deg === undefined || !Number.isFinite(deg) || deg < 0) return "—";
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(normalized / 45) % 8;
  return `${dirs[idx]} ${Math.round(normalized)}°`;
}

/**
 * Piecewise-linear mapping onto [0, 1] for any strictly increasing tick array.
 * Keeps gauge needle motion smooth across both linear and non-linear scales.
 */
export function valueToTicksRatio(value: number, ticks: readonly number[]): number {
  if (!Number.isFinite(value) || value <= 0 || ticks.length < 2) return 0;
  const maxTick = ticks[ticks.length - 1];
  if (value >= maxTick) return 1;
  const segments = ticks.length - 1;
  for (let i = 0; i < segments; i++) {
    const lo = ticks[i];
    const hi = ticks[i + 1];
    if (value >= lo && value <= hi && hi > lo) {
      return (i + (value - lo) / (hi - lo)) / segments;
    }
  }
  return 0;
}

const EARTH_RADIUS_M = 6371000;

export function haversineDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

export interface GpsQuality {
  status: "none" | "weak" | "fair" | "locked";
  label: string;
  color: string;
}

export function evaluateGpsQuality(accuracyM: number | null | undefined): GpsQuality {
  if (accuracyM === null || accuracyM === undefined || !Number.isFinite(accuracyM) || accuracyM <= 0) {
    return { status: "none", label: "Searching", color: "#64748b" };
  }
  if (accuracyM <= 10) {
    return { status: "locked", label: `GPS ±${Math.round(accuracyM)}m`, color: "#10b981" };
  }
  if (accuracyM <= 25) {
    return { status: "fair", label: `GPS ±${Math.round(accuracyM)}m`, color: "#38bdf8" };
  }
  return { status: "weak", label: `Weak ±${Math.round(accuracyM)}m`, color: "#f59e0b" };
}

/**
 * Applies exponential moving average smoothing with a stationary dead-zone clamp.
 */
export function smoothSpeed(prevMps: number, rawMps: number, alpha: number, minMovingSpeedMps: number): number {
  const safeRaw = Number.isFinite(rawMps) && rawMps > 0 ? rawMps : 0;
  const clampedRaw = safeRaw < minMovingSpeedMps ? 0 : safeRaw;
  const safePrev = Number.isFinite(prevMps) && prevMps > 0 ? prevMps : 0;
  const safeAlpha = Math.max(0.05, Math.min(1, alpha));
  const blended = safePrev + safeAlpha * (clampedRaw - safePrev);
  if (clampedRaw === 0 && blended < minMovingSpeedMps * 0.5) {
    return 0;
  }
  return blended;
}

export interface MotionFilterState {
  lastFix: GpsFix | null;
  smoothedSpeedMps: number;
  lastAltitudeM: number | null;
}

export interface ProcessedFixResult {
  nextState: MotionFilterState;
  accepted: boolean;
  rawSpeedMps: number;
  smoothedSpeedMps: number;
  distanceDeltaM: number;
  elevationDeltaM: number;
  timeDeltaMs: number;
  isMoving: boolean;
}

export function createInitialFilterState(): MotionFilterState {
  return {
    lastFix: null,
    smoothedSpeedMps: 0,
    lastAltitudeM: null,
  };
}

/**
 * Processes a raw GPS fix through accuracy gating, Doppler-first speed selection,
 * teleport spike rejection, EMA smoothing, and elevation hysteresis (1.5 m).
 */
export function processGpsFix(state: MotionFilterState, fix: GpsFix, mode: MotionMode): ProcessedFixResult {
  const profile = getMotionProfile(mode);

  if (
    !Number.isFinite(fix.latitude) ||
    !Number.isFinite(fix.longitude) ||
    !Number.isFinite(fix.timestamp) ||
    (fix.accuracy !== null && (!Number.isFinite(fix.accuracy) || fix.accuracy > profile.maxAccuracyM))
  ) {
    return {
      nextState: state,
      accepted: false,
      rawSpeedMps: 0,
      smoothedSpeedMps: state.smoothedSpeedMps,
      distanceDeltaM: 0,
      elevationDeltaM: 0,
      timeDeltaMs: 0,
      isMoving: state.smoothedSpeedMps >= profile.minMovingSpeedMps,
    };
  }

  const prev = state.lastFix;
  let timeDeltaMs = 0;
  let rawDistanceM = 0;
  let derivedSpeedMps = 0;

  if (prev && fix.timestamp > prev.timestamp) {
    timeDeltaMs = fix.timestamp - prev.timestamp;
    rawDistanceM = haversineDistanceMeters(prev.latitude, prev.longitude, fix.latitude, fix.longitude);
    derivedSpeedMps = rawDistanceM / (timeDeltaMs / 1000);
  }

  // Reject impossible GPS teleport jumps (when time delta is valid and tiny/normal)
  if (prev && timeDeltaMs > 0 && timeDeltaMs < 15000 && derivedSpeedMps > profile.maxPlausibleSpeedMps * 1.35) {
    return {
      nextState: state,
      accepted: false,
      rawSpeedMps: 0,
      smoothedSpeedMps: state.smoothedSpeedMps,
      distanceDeltaM: 0,
      elevationDeltaM: 0,
      timeDeltaMs: 0,
      isMoving: state.smoothedSpeedMps >= profile.minMovingSpeedMps,
    };
  }

  // Prefer OS Doppler speed when valid; fall back to coordinate delta speed
  const dopplerSpeedValid =
    fix.speed !== null && Number.isFinite(fix.speed) && fix.speed >= 0 && fix.speed <= profile.maxPlausibleSpeedMps;
  const rawSpeedMps = dopplerSpeedValid
    ? (fix.speed as number)
    : derivedSpeedMps <= profile.maxPlausibleSpeedMps
      ? derivedSpeedMps
      : 0;

  const smoothedSpeedMps = smoothSpeed(
    state.smoothedSpeedMps,
    rawSpeedMps,
    profile.emaAlpha,
    profile.minMovingSpeedMps
  );
  const isMoving = smoothedSpeedMps >= profile.minMovingSpeedMps || rawSpeedMps >= profile.minMovingSpeedMps;

  // Only accumulate distance when actually moving and delta exceeds tiny GPS drift
  const minStepM = Math.max(0.8, Math.min(3, (fix.accuracy ?? 5) * 0.15));
  const distanceDeltaM =
    prev && timeDeltaMs > 0 && timeDeltaMs <= 30000 && isMoving && rawDistanceM >= minStepM ? rawDistanceM : 0;

  // Elevation gain hysteresis (ignore < 1.5 m vertical GPS noise)
  let elevationDeltaM = 0;
  let nextAltitudeM = state.lastAltitudeM;
  if (fix.altitude !== null && Number.isFinite(fix.altitude)) {
    if (state.lastAltitudeM === null) {
      nextAltitudeM = fix.altitude;
    } else {
      const altDiff = fix.altitude - state.lastAltitudeM;
      if (altDiff >= 1.5 && altDiff <= 80 && isMoving) {
        elevationDeltaM = altDiff;
        nextAltitudeM = fix.altitude;
      } else if (altDiff <= -1.5 && altDiff >= -80) {
        nextAltitudeM = fix.altitude;
      }
    }
  }

  return {
    nextState: {
      lastFix: fix,
      smoothedSpeedMps,
      lastAltitudeM: nextAltitudeM,
    },
    accepted: true,
    rawSpeedMps,
    smoothedSpeedMps,
    distanceDeltaM,
    elevationDeltaM,
    timeDeltaMs,
    isMoving,
  };
}

/**
 * Evenly downsamples a route trace while always preserving start and end points.
 */
export function downsampleRoute(points: RoutePoint[], maxPoints = 400): RoutePoint[] {
  if (points.length <= maxPoints || maxPoints < 2) return points;
  const result: RoutePoint[] = [points[0]];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let i = 1; i < maxPoints - 1; i++) {
    result.push(points[Math.round(i * step)]);
  }
  result.push(points[points.length - 1]);
  return result;
}
