import type { BadgeTone } from "../../design-system";

export function formatStorageGb(bytes: number | null | undefined, decimals = 1): string | null {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return null;
  const gb = bytes / (1024 * 1024 * 1024);
  return `${gb.toFixed(decimals)} GB`;
}

export function computeUsageRatio(
  totalBytes: number | null,
  availBytes: number | null
): {
  usedBytes: number;
  usedPercent: number;
} | null {
  if (
    totalBytes === null ||
    availBytes === null ||
    !Number.isFinite(totalBytes) ||
    !Number.isFinite(availBytes) ||
    totalBytes <= 0
  ) {
    return null;
  }
  const usedBytes = Math.max(0, totalBytes - Math.max(0, availBytes));
  const usedPercent = Math.min(100, Math.round((usedBytes / totalBytes) * 100));
  return { usedBytes, usedPercent };
}

export function formatCpuFreq(khz: number | null | undefined): string {
  if (khz === null || khz === undefined || !Number.isFinite(khz) || khz <= 0) {
    return "Restricted";
  }
  if (khz >= 1_000_000) {
    return `${(khz / 1_000_000).toFixed(2)} GHz`;
  }
  return `${Math.round(khz / 1000)} MHz`;
}

export function deriveBatteryPowerWatts(
  voltageMv: number | null | undefined,
  currentUa: number | null | undefined
): number | null {
  if (
    voltageMv === null ||
    voltageMv === undefined ||
    currentUa === null ||
    currentUa === undefined ||
    !Number.isFinite(voltageMv) ||
    !Number.isFinite(currentUa) ||
    voltageMv <= 0 ||
    currentUa === 0
  ) {
    return null;
  }
  // mV * uA / 1e9 = Watts (unsigned magnitude; OEMs differ on charging/discharging sign convention).
  return Math.abs((voltageMv * currentUa) / 1_000_000_000);
}

export function formatCurrentMa(currentUa: number | null | undefined): string | null {
  if (currentUa === null || currentUa === undefined || !Number.isFinite(currentUa) || currentUa === 0) {
    return null;
  }
  return `${(currentUa / 1000).toFixed(0)} mA`;
}

export function formatChargeMah(chargeCounterUah: number | null | undefined): string | null {
  if (
    chargeCounterUah === null ||
    chargeCounterUah === undefined ||
    !Number.isFinite(chargeCounterUah) ||
    chargeCounterUah <= 0
  ) {
    return null;
  }
  return `${Math.round(chargeCounterUah / 1000)} mAh`;
}

export function getBatteryTone(levelPct: number | null, status: string): BadgeTone {
  if (status === "Charging" || status === "Full") return "success";
  if (levelPct === null) return "neutral";
  if (levelPct <= 15) return "danger";
  if (levelPct <= 30) return "warning";
  return "success";
}

export function getThermalTone(thermalStatus: string | null): BadgeTone {
  if (!thermalStatus) return "neutral";
  const lower = thermalStatus.toLowerCase();
  if (lower.includes("none") || lower.includes("light")) return "success";
  if (lower.includes("moderate")) return "warning";
  if (
    lower.includes("severe") ||
    lower.includes("critical") ||
    lower.includes("emergency") ||
    lower.includes("shutdown")
  ) {
    return "danger";
  }
  return "neutral";
}

export function getHealthTone(health: string): BadgeTone {
  if (health === "Good") return "success";
  if (health === "Cold" || health === "Unknown") return "neutral";
  return "danger";
}

export function formatEpochDate(ms: number | null | undefined): string | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) return null;
  try {
    return new Date(ms).toISOString().slice(0, 10);
  } catch {
    return null;
  }
}

export function formatUptime(ms: number | null | undefined): string | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return null;
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
