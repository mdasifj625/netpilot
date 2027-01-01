import { z } from "zod";

export const MAX_RESTORE_BYTES = 10 * 1024 * 1024; // 10 MB hard cap

const speedRowSchema = z.object({
  timestamp: z.number().int().positive(),
  transport: z.string().min(1).max(32),
  carrier: z.string().max(120).nullable().optional(),
  band: z.string().max(64).nullable().optional(),
  server_name: z.string().min(1).max(120),
  methodology: z.string().min(1).max(120),
  download_mbps: z.number().nonnegative().nullable().optional(),
  upload_mbps: z.number().nonnegative().nullable().optional(),
  idle_ping_ms: z.number().nonnegative().nullable().optional(),
  jitter_ms: z.number().nonnegative().nullable().optional(),
});

const reportRowSchema = z.object({
  created_at: z.number().int().positive(),
  title: z.string().min(1).max(160),
  format: z.enum(["json", "csv", "pdf"]),
  redacted: z.number().int().min(0).max(1),
  sections_json: z.string().min(2).max(2000),
  payload: z.string().max(2 * 1024 * 1024),
  byte_size: z.number().int().nonnegative(),
});

const settingRowSchema = z.object({
  key: z.string().min(1).max(80),
  value_json: z.string().max(8000),
  updated_at: z.number().int().positive(),
});

export const backupPayloadSchema = z.object({
  format: z.literal("netpilot-backup"),
  schemaVersion: z.number().int().min(1).max(10),
  exportedAt: z.number().int().positive(),
  tables: z.object({
    speed_test_results: z.array(speedRowSchema).max(10_000).default([]),
    diagnostic_reports: z.array(reportRowSchema).max(500).default([]),
    app_settings: z.array(settingRowSchema).max(200).default([]),
  }),
});

export type ValidatedBackupPayload = z.infer<typeof backupPayloadSchema>;

export type RestoreValidationResult = { ok: true; payload: ValidatedBackupPayload } | { ok: false; error: string };

export function validateBackupJson(rawJson: string): RestoreValidationResult {
  if (rawJson.length > MAX_RESTORE_BYTES) {
    return { ok: false, error: `Backup exceeds maximum allowed size (${MAX_RESTORE_BYTES / (1024 * 1024)} MB).` };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "Invalid JSON syntax." };
  }

  const check = backupPayloadSchema.safeParse(parsed);
  if (!check.success) {
    const firstIssue = check.error.issues[0];
    const path = firstIssue?.path.join(".") || "root";
    return { ok: false, error: `Invalid backup schema at "${path}": ${firstIssue?.message ?? "unknown error"}` };
  }

  return { ok: true, payload: check.data };
}
