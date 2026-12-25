export const UNAVAILABLE_INT = 2147483647;

export function cleanMetric(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (value === UNAVAILABLE_INT || value === -UNAVAILABLE_INT || !Number.isFinite(value)) return null;
  return value;
}

export const GAUGE_TICKS = [0, 5, 10, 25, 50, 100, 250, 500, 1000] as const;

/**
 * Maps Mbps smoothly onto [0, 1] across a fixed non-linear Ookla-style scale
 * so the needle never snaps backward when crossing 100/200/300 Mbps.
 */
export function speedToGaugeRatio(speedMbps: number): number {
  if (!Number.isFinite(speedMbps) || speedMbps <= 0) return 0;
  const maxTick = GAUGE_TICKS[GAUGE_TICKS.length - 1];
  if (speedMbps >= maxTick) return 1;
  const segments = GAUGE_TICKS.length - 1;
  for (let i = 0; i < segments; i++) {
    const lo = GAUGE_TICKS[i];
    const hi = GAUGE_TICKS[i + 1];
    if (speedMbps >= lo && speedMbps <= hi) {
      return (i + (speedMbps - lo) / (hi - lo)) / segments;
    }
  }
  return 0;
}

export function getTargetMax(currentSpeed: number): number {
  let max = 100;
  while (currentSpeed >= max * 0.9 && max < 1000) {
    max += 100;
  }
  if (currentSpeed >= 900 && max < 2500) {
    max = Math.ceil(currentSpeed / 500) * 500;
  }
  return max;
}

export function getSubnetMask(prefix: number | null): string {
  if (prefix === null || prefix < 0 || prefix > 32) return "—";
  if (prefix === 0) return "0.0.0.0";
  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  return [mask >>> 24, (mask >> 16) & 255, (mask >> 8) & 255, mask & 255].join(".");
}

export function formatBytes(bytes: number | null | undefined, decimals?: number): string {
  if (bytes === null || bytes === undefined || bytes < 0 || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) {
    return decimals !== undefined ? `${bytes.toFixed(decimals)} B` : `${Math.round(bytes)} B`;
  }
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  const digits = decimals !== undefined ? decimals : value >= 100 ? 0 : 2;
  return `${value.toFixed(digits)} ${units[unitIdx]}`;
}

export function formatRate(bytesPerSec: number | null | undefined): string {
  if (bytesPerSec === null || bytesPerSec === undefined || bytesPerSec < 0 || !Number.isFinite(bytesPerSec)) {
    return "0.00 B/s";
  }
  return `${formatBytes(bytesPerSec, 2)}/s`;
}

export interface WifiSecurityInfo {
  label: string;
  isOpen: boolean;
  isWeak: boolean;
}

/**
 * Accurately parses Android ScanResult.capabilities (e.g. "[WPA2-PSK-CCMP][ESS]" or "[ESS]").
 */
export function parseWifiSecurity(capabilities: string | null | undefined): WifiSecurityInfo {
  const caps = (capabilities || "").toUpperCase();
  const hasWpa3 = caps.includes("SAE") || caps.includes("WPA3");
  const hasWpa2 = caps.includes("WPA2") || (caps.includes("RSN") && (!hasWpa3 || caps.includes("PSK")));
  const hasWpa1 = /\bWPA\b/.test(caps) && !hasWpa2 && !hasWpa3;
  const hasWep = caps.includes("WEP");
  const hasOwe = caps.includes("OWE");
  const hasEap = caps.includes("EAP");

  if (hasWpa3 && hasWpa2) {
    return { label: hasEap ? "WPA2/WPA3-Ent" : "WPA2/WPA3", isOpen: false, isWeak: false };
  }
  if (hasWpa3) {
    return { label: hasEap ? "WPA3-Ent" : "WPA3", isOpen: false, isWeak: false };
  }
  if (hasWpa2) {
    return { label: hasEap ? "WPA2-Ent" : "WPA2", isOpen: false, isWeak: false };
  }
  if (hasWpa1) {
    return { label: "WPA (Legacy)", isOpen: false, isWeak: true };
  }
  if (hasWep) {
    return { label: "WEP (Insecure)", isOpen: false, isWeak: true };
  }
  if (hasOwe) {
    return { label: "OWE (Enhanced Open)", isOpen: true, isWeak: false };
  }
  return { label: "Open (Unsecured)", isOpen: true, isWeak: true };
}

export interface CellTowerIds {
  primaryLabel: string;
  primaryId: string;
  secondaryLabel: string;
  secondaryId: string;
}

export function calculateCellTowerIds(cid: number | null | undefined, radioTech?: string): CellTowerIds {
  const valid = cleanMetric(cid);
  const isNr = radioTech === "NR";
  if (valid === null || valid <= 0) {
    return {
      primaryLabel: isNr ? "gNodeB ID" : "eNodeB ID",
      primaryId: "—",
      secondaryLabel: isNr ? "Cell Sector" : "Sector",
      secondaryId: "—",
    };
  }
  if (isNr) {
    // 36-bit NR Cell Identity: typically 24-bit gNodeB ID + 12-bit cell ID (varies 22–32 by operator)
    const gnb = Math.floor(valid / 4096);
    const cellSector = valid % 4096;
    return {
      primaryLabel: "gNodeB ID",
      primaryId: gnb.toString(),
      secondaryLabel: "NR Cell",
      secondaryId: cellSector.toString(),
    };
  }
  return {
    primaryLabel: "eNodeB ID",
    primaryId: Math.floor(valid / 256).toString(),
    secondaryLabel: "Sector",
    secondaryId: (valid % 256).toString(),
  };
}

export interface HealthBanner {
  label: string;
  desc: string;
  color: string;
  border: string;
  bg: string;
  glow: string;
  icon: "gaming" | "streaming" | "basic" | "alert" | "info";
}

export function evaluateLinkHealth(params: {
  activeTransport: "wifi" | "cellular" | "other";
  wifiRssi: number | null;
  cellularRsrp: number | null;
  latencyMs: number | null;
}): HealthBanner {
  const { activeTransport, wifiRssi, cellularRsrp, latencyMs } = params;
  const rssi = cleanMetric(wifiRssi);
  const rsrp = cleanMetric(cellularRsrp);
  const latency = latencyMs !== null && latencyMs >= 0 ? latencyMs : null;

  if (activeTransport === "wifi") {
    if (rssi === null && latency === null) {
      return {
        label: "Gathering Telemetry",
        desc: "Measuring Wi-Fi & ping...",
        color: "text-slate-400",
        border: "border-slate-800",
        bg: "bg-slate-900/50",
        glow: "bg-slate-500/10",
        icon: "info",
      };
    }
    const rssiScore =
      rssi === null ? 75 : rssi >= -58 ? 100 : rssi >= -68 ? 84 : rssi >= -78 ? 64 : rssi >= -86 ? 40 : 18;
    const latScore =
      latency === null ? 75 : latency < 50 ? 100 : latency < 100 ? 84 : latency < 170 ? 64 : latency < 280 ? 40 : 18;
    const combined = Math.round(rssiScore * 0.55 + latScore * 0.45);
    const reason =
      latency !== null && rssi !== null
        ? `${latency.toFixed(0)} ms • ${rssi} dBm`
        : latency !== null
          ? `${latency.toFixed(0)} ms ping`
          : `${rssi} dBm signal`;

    if (combined >= 82) {
      return {
        label: "Optimal",
        desc: reason,
        color: "text-emerald-400",
        border: "border-emerald-500/30",
        bg: "bg-emerald-500/10",
        glow: "bg-emerald-500/20",
        icon: "gaming",
      };
    }
    if (combined >= 62) {
      return {
        label: "Good / Stable",
        desc: reason,
        color: "text-sky-400",
        border: "border-sky-500/30",
        bg: "bg-sky-500/10",
        glow: "bg-sky-500/20",
        icon: "streaming",
      };
    }
    if (combined >= 40) {
      return {
        label: "Fair",
        desc: reason,
        color: "text-amber-400",
        border: "border-amber-500/30",
        bg: "bg-amber-500/10",
        glow: "bg-amber-500/20",
        icon: "basic",
      };
    }
    return {
      label: "Weak / High Delay",
      desc: reason,
      color: "text-rose-400",
      border: "border-rose-500/30",
      bg: "bg-rose-500/10",
      glow: "bg-rose-500/20",
      icon: "alert",
    };
  }

  if (rsrp === null && latency === null) {
    return {
      label: "Gathering Telemetry",
      desc: "Monitoring radio & ping...",
      color: "text-slate-400",
      border: "border-slate-800",
      bg: "bg-slate-900/50",
      glow: "bg-slate-500/10",
      icon: "info",
    };
  }
  const rsrpScore =
    rsrp === null ? 75 : rsrp >= -85 ? 100 : rsrp >= -98 ? 84 : rsrp >= -110 ? 64 : rsrp >= -118 ? 40 : 18;
  const cellLatScore =
    latency === null ? 75 : latency < 75 ? 100 : latency < 140 ? 84 : latency < 230 ? 64 : latency < 350 ? 40 : 18;
  const cellCombined = Math.round(rsrpScore * 0.55 + cellLatScore * 0.45);
  const cellReason =
    latency !== null && rsrp !== null
      ? `${latency.toFixed(0)} ms • ${rsrp} dBm`
      : latency !== null
        ? `${latency.toFixed(0)} ms ping`
        : `${rsrp} dBm RSRP`;

  if (cellCombined >= 82) {
    return {
      label: "Optimal",
      desc: cellReason,
      color: "text-emerald-400",
      border: "border-emerald-500/30",
      bg: "bg-emerald-500/10",
      glow: "bg-emerald-500/20",
      icon: "gaming",
    };
  }
  if (cellCombined >= 62) {
    return {
      label: "Good / Stable",
      desc: cellReason,
      color: "text-sky-400",
      border: "border-sky-500/30",
      bg: "bg-sky-500/10",
      glow: "bg-sky-500/20",
      icon: "streaming",
    };
  }
  if (cellCombined >= 40) {
    return {
      label: "Fair",
      desc: cellReason,
      color: "text-amber-400",
      border: "border-amber-500/30",
      bg: "bg-amber-500/10",
      glow: "bg-amber-500/20",
      icon: "basic",
    };
  }
  return {
    label: "Poor Signal / High Delay",
    desc: cellReason,
    color: "text-rose-400",
    border: "border-rose-500/30",
    bg: "bg-rose-500/10",
    glow: "bg-rose-500/20",
    icon: "alert",
  };
}

export interface SpeedRating {
  label: string;
  color: string;
  summary: string;
  score: number;
}

export function evaluateSpeedRating(params: {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number | null;
  jitterMs: number | null;
}): SpeedRating {
  const { downloadMbps, uploadMbps, pingMs, jitterMs } = params;
  const dlScore = Math.min(100, (downloadMbps / 150) * 100);
  const ulScore = Math.min(100, (uploadMbps / 40) * 100);
  const pingScore = pingMs === null || pingMs < 0 ? 50 : Math.max(0, Math.min(100, 100 - ((pingMs - 15) / 185) * 100));
  const jitterScore =
    jitterMs === null || jitterMs < 0 ? 50 : Math.max(0, Math.min(100, 100 - ((jitterMs - 2) / 48) * 100));

  const score = Math.round(dlScore * 0.45 + ulScore * 0.25 + pingScore * 0.2 + jitterScore * 0.1);

  if (score >= 82) {
    return {
      label: "Excellent Connection",
      color: "text-emerald-400",
      summary: "Strong download, upload, and low latency. Ideal for 4K streaming, video calls, and competitive gaming.",
      score,
    };
  }
  if (score >= 62) {
    return {
      label: "Good Connection",
      color: "text-sky-400",
      summary: "Balanced bandwidth and responsive latency. Great for HD streaming, remote work, and cloud backups.",
      score,
    };
  }
  if (score >= 40) {
    return {
      label: "Standard Connection",
      color: "text-indigo-400",
      summary: "Adequate for everyday browsing and single-device streaming, but uploads or latency may lag under load.",
      score,
    };
  }
  return {
    label: "Constrained Connection",
    color: "text-amber-400",
    summary: "Low throughput or elevated latency detected. Expect buffering or choppy calls on heavy workloads.",
    score,
  };
}

export interface BufferbloatResult {
  grade: "A+" | "A" | "B" | "C" | "D" | "F";
  deltaMs: number;
  color: string;
  desc: string;
}

export function evaluateBufferbloatGrade(
  idlePingMs: number | null,
  loadedDownMs: number | null,
  loadedUpMs: number | null
): BufferbloatResult | null {
  if (idlePingMs === null || idlePingMs < 0) return null;
  const loadedValues = [loadedDownMs, loadedUpMs].filter((v): v is number => v !== null && v >= 0);
  if (loadedValues.length === 0) return null;
  const worstLoaded = Math.max(...loadedValues);
  const delta = Math.max(0, worstLoaded - idlePingMs);

  if (delta < 5) return { grade: "A+", deltaMs: delta, color: "text-emerald-400", desc: "Zero perceptible bloat." };
  if (delta < 30)
    return { grade: "A", deltaMs: delta, color: "text-emerald-400", desc: "Low latency under heavy load." };
  if (delta < 60) return { grade: "B", deltaMs: delta, color: "text-sky-400", desc: "Minor latency spike under load." };
  if (delta < 120)
    return { grade: "C", deltaMs: delta, color: "text-amber-400", desc: "Moderate bufferbloat; calls may jitter." };
  if (delta < 250)
    return { grade: "D", deltaMs: delta, color: "text-orange-400", desc: "Noticeable lag during downloads/uploads." };
  return { grade: "F", deltaMs: delta, color: "text-rose-400", desc: "Severe bufferbloat; consider router SQM/QoS." };
}

export interface MinimalScanAp {
  frequency: number;
  channel: number;
  level: number;
}

export interface ChannelRecommendation {
  band: "2.4 GHz" | "5 GHz" | "6 GHz";
  recommended: number;
  channels: number[];
  counts: Record<number, number>;
  weights: Record<number, number>;
}

/**
 * Computes RSSI-weighted channel congestion across 2.4 GHz, 5 GHz (UNII-1/2/3), and 6 GHz.
 */
export function recommendWifiChannels(
  scanResults: MinimalScanAp[],
  connectedFrequency: number | null | undefined
): ChannelRecommendation {
  const signalWeight = (rssi: number) => Math.max(1, Math.round((rssi + 100) / 5));

  if (connectedFrequency && connectedFrequency >= 5925) {
    const channels6G = [1, 5, 9, 13, 17, 21, 37, 53, 69, 85, 101];
    const counts: Record<number, number> = {};
    const weights: Record<number, number> = {};
    channels6G.forEach((ch) => {
      counts[ch] = 0;
      weights[ch] = 0;
    });
    scanResults.forEach((ap) => {
      if (ap.frequency >= 5925 && ap.channel in weights) {
        counts[ap.channel]++;
        weights[ap.channel] += signalWeight(ap.level);
      }
    });
    const ranked = [...channels6G].sort((a, b) => weights[a] - weights[b]);
    return { band: "6 GHz", recommended: ranked[0], channels: channels6G, counts, weights };
  }

  if (connectedFrequency && connectedFrequency >= 5000) {
    const channels5G = [36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112, 149, 153, 157, 161];
    const counts: Record<number, number> = {};
    const weights: Record<number, number> = {};
    channels5G.forEach((ch) => {
      counts[ch] = 0;
      weights[ch] = 0;
    });
    scanResults.forEach((ap) => {
      if (ap.frequency >= 5000 && ap.frequency < 5925 && ap.channel in weights) {
        counts[ap.channel]++;
        weights[ap.channel] += signalWeight(ap.level);
      }
    });
    const ranked = [...channels5G].sort((a, b) => weights[a] - weights[b]);
    return { band: "5 GHz", recommended: ranked[0], channels: channels5G, counts, weights };
  }

  // 2.4 GHz: non-overlapping channels 1, 6, 11 with overlap distance decay
  const channels2G = [1, 6, 11];
  const counts: Record<number, number> = { 1: 0, 6: 0, 11: 0 };
  const weights: Record<number, number> = { 1: 0, 6: 0, 11: 0 };

  scanResults.forEach((ap) => {
    if (ap.frequency >= 2400 && ap.frequency <= 2500) {
      const w = signalWeight(ap.level);
      channels2G.forEach((target) => {
        const dist = Math.abs(ap.channel - target);
        if (dist <= 4) {
          if (dist <= 2) counts[target]++;
          const overlapFactor = Math.max(0.1, 1 - dist * 0.2);
          weights[target] += Math.round(w * overlapFactor);
        }
      });
    }
  });

  const ranked = [...channels2G].sort((a, b) => weights[a] - weights[b]);
  return { band: "2.4 GHz", recommended: ranked[0], channels: channels2G, counts, weights };
}
