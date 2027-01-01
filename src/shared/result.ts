export type MetricSource = "native_api" | "reported" | "derived" | "estimated" | "imported" | "cached";

export type UnavailableReason =
  | "platform_unsupported"
  | "permission_denied"
  | "api_level_unsupported"
  | "oem_restricted"
  | "not_available"
  | "service_disabled"
  | "error";

export type NativeResult<T> =
  | {
      status: "ok";
      data: T;
      source: MetricSource;
      timestamp: number;
      stale?: boolean;
      ageMs?: number;
    }
  | {
      status: "unavailable";
      reason: UnavailableReason;
      message: string;
      timestamp: number;
    };

export interface DiagnosticMetric<T> {
  label: string;
  value: T | null;
  unit?: string;
  source: MetricSource;
  timestamp: number | null;
  available: boolean;
  stale?: boolean;
  unavailableReason?: string;
}

export function okResult<T>(
  data: T,
  source: MetricSource = "native_api",
  timestamp: number = Date.now(),
  extra?: { stale?: boolean; ageMs?: number }
): NativeResult<T> {
  return { status: "ok", data, source, timestamp, ...extra };
}

export function unavailableResult<T>(
  reason: UnavailableReason,
  message: string,
  timestamp: number = Date.now()
): NativeResult<T> {
  return { status: "unavailable", reason, message, timestamp };
}

export function formatRelativeAge(timestamp: number | null | undefined, now: number = Date.now()): string {
  if (!timestamp || !Number.isFinite(timestamp) || timestamp <= 0) return "No timestamp";
  const diffSec = Math.max(0, Math.round((now - timestamp) / 1000));
  if (diffSec < 3) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function sanitizeErrorMessage(error: unknown, fallback = "Operation failed."): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.replace(/\s+/g, " ").trim().slice(0, 220);
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error.replace(/\s+/g, " ").trim().slice(0, 220);
  }
  return fallback;
}
