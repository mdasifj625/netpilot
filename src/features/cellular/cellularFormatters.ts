import type { BadgeTone } from "../../design-system";
import type { CellularDiagnosticsData } from "../../../modules/cellular-diagnostics";
import { cleanMetric } from "../../utils/networkMath";

export interface SignalQuality {
  label: string;
  tone: BadgeTone;
}

/**
 * 3GPP-aligned signal quality grading separated by radio technology.
 * Prevents indoor LTE/5G NR RSRP (-95 to -108 dBm) from being mislabeled as "Poor"
 * under Wi-Fi RSSI thresholds.
 */
export function evaluateCellularSignalQuality(
  signal: number | null,
  radioTech: string | null | undefined
): SignalQuality {
  if (signal === null || !Number.isFinite(signal)) {
    return { label: "Unavailable", tone: "neutral" };
  }
  const isLegacy = radioTech === "WCDMA" || radioTech === "GSM" || radioTech === "CDMA";
  if (isLegacy) {
    if (signal >= -75) return { label: "Good", tone: "success" };
    if (signal >= -89) return { label: "Fair", tone: "warning" };
    return { label: "Poor", tone: "danger" };
  }
  if (signal >= -85) return { label: "Excellent", tone: "success" };
  if (signal >= -95) return { label: "Good", tone: "success" };
  if (signal >= -108) return { label: "Fair", tone: "warning" };
  return { label: "Poor", tone: "danger" };
}

export function getPrimaryCellularSignal(sim: CellularDiagnosticsData): {
  value: number | null;
  metricLabel: "RSRP" | "RSSI" | "SS-RSRP";
} {
  const isLegacy = sim.radioTech === "WCDMA" || sim.radioTech === "GSM" || sim.radioTech === "CDMA";
  if (isLegacy) {
    return { value: cleanMetric(sim.rssi ?? sim.rsrp), metricLabel: "RSSI" };
  }
  if (sim.radioTech === "NR") {
    const ss = cleanMetric(sim.ssRsrp);
    if (ss !== null) return { value: ss, metricLabel: "SS-RSRP" };
    return { value: cleanMetric(sim.rsrp ?? sim.csiRsrp ?? sim.rssi), metricLabel: "RSRP" };
  }
  return { value: cleanMetric(sim.rsrp ?? sim.rssi), metricLabel: "RSRP" };
}

export function formatBandLabel(sim: { band: number | null; radioTech?: string | null }): string | null {
  const band = cleanMetric(sim.band);
  if (band === null) return null;
  return `${sim.radioTech === "NR" ? "n" : "B"}${band}`;
}

export function formatBandwidth(khz: number | null | undefined): string | null {
  const clean = cleanMetric(khz);
  if (clean === null || clean <= 0) return null;
  return clean >= 1000 ? `${(clean / 1000).toFixed(clean % 1000 === 0 ? 0 : 1)} MHz` : `${clean} kHz`;
}

export function formatDbm(value: number | null | undefined): string | null {
  const clean = cleanMetric(value);
  return clean !== null ? `${clean} dBm` : null;
}

export function formatDb(value: number | null | undefined): string | null {
  const clean = cleanMetric(value);
  return clean !== null ? `${clean} dB` : null;
}

export const CELLULAR_METRIC_DESCRIPTIONS: Record<string, string> = {
  RSRP: "Reference Signal Received Power (dBm). Primary LTE/5G coverage metric; closer to 0 is stronger.",
  RSRQ: "Reference Signal Received Quality (dB). Reflects signal-to-interference ratio; typical range -3 to -20 dB.",
  SINR: "Signal-to-Interference-plus-Noise Ratio (dB). Higher values support faster modulation and throughput.",
  PCI: "Physical Cell ID used to distinguish neighboring cells on the same carrier frequency.",
  CQI: "Channel Quality Indicator (0–15) reported to the base station to select LTE modulation/coding.",
  TA: "Timing Advance: round-trip propagation delay indicator proportional to tower distance.",
  CGI: "Cell Global Identity (MCC-MNC-TAC-CI/NCI) uniquely identifying the serving sector.",
};
