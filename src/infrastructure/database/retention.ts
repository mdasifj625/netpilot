import type { SqliteExecutor } from "./migrations";

export type RetentionDays = 7 | 30 | 90 | 180 | null;

export const RETENTION_OPTIONS: { label: string; value: RetentionDays }[] = [
  { label: "7 days", value: 7 },
  { label: "30 days", value: 30 },
  { label: "90 days", value: 90 },
  { label: "180 days", value: 180 },
  { label: "Indefinite", value: null },
];

export const DEFAULT_RETENTION_DAYS: RetentionDays = 30;

// diagnostic_reports and app_settings are NEVER auto-deleted by retention (docs/upgrade.md §18).
export const PRUNABLE_TABLES: { table: string; column: string; extraWhere?: string }[] = [
  { table: "network_snapshots", column: "timestamp" },
  { table: "cell_snapshots", column: "timestamp" },
  { table: "wifi_snapshots", column: "timestamp" },
  { table: "speed_test_results", column: "timestamp" },
  { table: "network_events", column: "timestamp" },
  { table: "sensor_readings", column: "timestamp" },
  { table: "battery_samples", column: "timestamp" },
  { table: "adb_imports", column: "imported_at" },
  { table: "motion_trips", column: "ended_at" },
  { table: "monitoring_sessions", column: "ended_at", extraWhere: "AND ended_at IS NOT NULL" },
];

export interface RetentionResult {
  skipped: boolean;
  cutoffTimestamp: number | null;
  deletedByTable: Record<string, number>;
  totalDeleted: number;
}

export function applyRetentionPolicy(
  executor: SqliteExecutor,
  retentionDays: RetentionDays,
  now: number = Date.now()
): RetentionResult {
  if (retentionDays === null) {
    return { skipped: true, cutoffTimestamp: null, deletedByTable: {}, totalDeleted: 0 };
  }

  const cutoffTimestamp = now - retentionDays * 24 * 60 * 60 * 1000;
  const deletedByTable: Record<string, number> = {};
  let totalDeleted = 0;

  executor.execSync("BEGIN IMMEDIATE TRANSACTION;");
  try {
    for (const target of PRUNABLE_TABLES) {
      const sql = `DELETE FROM ${target.table} WHERE ${target.column} < ? ${target.extraWhere ?? ""};`;
      const result = executor.runSync(sql, cutoffTimestamp);
      deletedByTable[target.table] = result.changes;
      totalDeleted += result.changes;
    }
    executor.execSync("COMMIT;");
  } catch (error) {
    executor.execSync("ROLLBACK;");
    throw error;
  }

  return { skipped: false, cutoffTimestamp, deletedByTable, totalDeleted };
}
