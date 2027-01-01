/**
 * Diagnostic Report Builder (JSON, CSV, printable HTML) with redaction ON by default.
 * Always strips sensitive identifiers (SSID, BSSID, Public IP, Cell ID/CGI, GPS coordinates) when redact=true.
 */

export interface DiagnosticReportInput {
  generatedAtIso: string;
  appVersion: string;
  deviceModel?: string | null;
  androidVersion?: string | null;
  ssid?: string | null;
  bssid?: string | null;
  publicIp?: string | null;
  cellId?: string | number | null;
  cgi?: string | null;
  gpsCoordinates?: string | null;
  networkType?: string | null;
  signalDbm?: number | null;
  downloadMbps?: number | null;
  uploadMbps?: number | null;
  pingMs?: number | null;
  batteryLevelPct?: number | null;
  notes?: string;
}

export interface ReportOptions {
  redact: boolean;
}

const REDACTED = "[REDACTED]";

export function buildSanitizedPayload(input: DiagnosticReportInput, options: ReportOptions = { redact: true }) {
  const { redact } = options;
  return {
    app: "NetPilot",
    appVersion: input.appVersion,
    generatedAt: input.generatedAtIso,
    redacted: redact,
    device: {
      model: input.deviceModel ?? null,
      androidVersion: input.androidVersion ?? null,
      batteryLevelPct: input.batteryLevelPct ?? null,
    },
    network: {
      networkType: input.networkType ?? null,
      signalDbm: input.signalDbm ?? null,
      ssid: redact ? REDACTED : (input.ssid ?? null),
      bssid: redact ? REDACTED : (input.bssid ?? null),
      publicIp: redact ? REDACTED : (input.publicIp ?? null),
      cellId: redact ? REDACTED : (input.cellId ?? null),
      cgi: redact ? REDACTED : (input.cgi ?? null),
      gpsCoordinates: redact ? REDACTED : (input.gpsCoordinates ?? null),
    },
    speed: {
      downloadMbps: input.downloadMbps ?? null,
      uploadMbps: input.uploadMbps ?? null,
      pingMs: input.pingMs ?? null,
    },
    notes: input.notes ?? null,
  };
}

export function buildReportJson(input: DiagnosticReportInput, options: ReportOptions = { redact: true }): string {
  return JSON.stringify(buildSanitizedPayload(input, options), null, 2);
}

function csvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportCsv(input: DiagnosticReportInput, options: ReportOptions = { redact: true }): string {
  const p = buildSanitizedPayload(input, options);
  const rows: [string, string | number | boolean | null][] = [
    ["app", p.app],
    ["appVersion", p.appVersion],
    ["generatedAt", p.generatedAt],
    ["redacted", p.redacted],
    ["deviceModel", p.device.model],
    ["androidVersion", p.device.androidVersion],
    ["batteryLevelPct", p.device.batteryLevelPct],
    ["networkType", p.network.networkType],
    ["signalDbm", p.network.signalDbm],
    ["ssid", p.network.ssid],
    ["bssid", p.network.bssid],
    ["publicIp", p.network.publicIp],
    ["cellId", p.network.cellId],
    ["cgi", p.network.cgi],
    ["gpsCoordinates", p.network.gpsCoordinates],
    ["downloadMbps", p.speed.downloadMbps],
    ["uploadMbps", p.speed.uploadMbps],
    ["pingMs", p.speed.pingMs],
  ];
  return ["field,value", ...rows.map(([k, v]) => `${csvCell(k)},${csvCell(v)}`)].join("\n");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildReportHtml(input: DiagnosticReportInput, options: ReportOptions = { redact: true }): string {
  const p = buildSanitizedPayload(input, options);
  const rows: [string, string][] = [
    ["Generated", p.generatedAt],
    ["App version", `${p.app} v${p.appVersion}`],
    ["Redaction", p.redacted ? "Enabled (sensitive identifiers removed)" : "Disabled (includes identifiers)"],
    ["Device", p.device.model ?? "—"],
    ["Android", p.device.androidVersion ?? "—"],
    ["Battery", p.device.batteryLevelPct != null ? `${p.device.batteryLevelPct}%` : "—"],
    ["Network type", p.network.networkType ?? "—"],
    ["Signal", p.network.signalDbm != null ? `${p.network.signalDbm} dBm` : "—"],
    ["SSID", p.network.ssid ?? "—"],
    ["BSSID", p.network.bssid ?? "—"],
    ["Public IP", p.network.publicIp ?? "—"],
    ["Cell ID", p.network.cellId != null ? String(p.network.cellId) : "—"],
    ["CGI", p.network.cgi ?? "—"],
    ["GPS", p.network.gpsCoordinates ?? "—"],
    ["Download", p.speed.downloadMbps != null ? `${p.speed.downloadMbps.toFixed(1)} Mbps` : "—"],
    ["Upload", p.speed.uploadMbps != null ? `${p.speed.uploadMbps.toFixed(1)} Mbps` : "—"],
    ["HTTP Ping", p.speed.pingMs != null ? `${Math.round(p.speed.pingMs)} ms` : "—"],
  ];
  const tr = rows
    .map(
      ([k, v]) =>
        `<tr><th style="text-align:left;padding:6px 10px;border-bottom:1px solid #d7dee8;">${escapeHtml(k)}</th><td style="padding:6px 10px;border-bottom:1px solid #d7dee8;font-family:monospace;">${escapeHtml(v)}</td></tr>`
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>NetPilot Diagnostic Report</title></head><body style="font-family:sans-serif;max-width:680px;margin:24px auto;color:#0f172a;"><h1>NetPilot Diagnostic Report</h1><table style="width:100%;border-collapse:collapse;">${tr}</table></body></html>`;
}
