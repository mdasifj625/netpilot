import { LATEST_SCHEMA_VERSION, runIntegrityCheck, runVersionedMigrations, type SqliteExecutor } from "../migrations";
import { applyRetentionPolicy, DEFAULT_RETENTION_DAYS } from "../retention";
import { validateBackupJson } from "../restoreValidator";

function createFakeExecutor(): SqliteExecutor & {
  executedSql: string[];
  deletedParams: { sql: string; params: (string | number | null)[] }[];
  userVersion: number;
} {
  const executedSql: string[] = [];
  const deletedParams: { sql: string; params: (string | number | null)[] }[] = [];
  const state = { userVersion: 0 };

  return {
    executedSql,
    deletedParams,
    get userVersion() {
      return state.userVersion;
    },
    set userVersion(v: number) {
      state.userVersion = v;
    },
    execSync(sql: string) {
      executedSql.push(sql);
      const match = /PRAGMA user_version = (\d+);/.exec(sql);
      if (match) {
        state.userVersion = Number(match[1]);
      }
    },
    getFirstSync<T>(sql: string): T | null {
      if (sql.includes("PRAGMA user_version")) {
        return { user_version: state.userVersion } as T;
      }
      return null;
    },
    getAllSync<T>(sql: string): T[] {
      if (sql.includes("PRAGMA integrity_check")) {
        return [{ integrity_check: "ok" }] as T[];
      }
      return [];
    },
    runSync(sql: string, ...params: (string | number | null)[]) {
      executedSql.push(sql);
      if (sql.startsWith("DELETE FROM")) {
        deletedParams.push({ sql, params });
        return { changes: 2 };
      }
      return { changes: 1 };
    },
  };
}

describe("netpilot.db migrations, integrity, retention & restore validation", () => {
  test("runs versioned migration creating all 14 required tables idempotently", () => {
    const exec = createFakeExecutor();
    const first = runVersionedMigrations(exec, 1_700_000_000_000);
    expect(first).toBe(LATEST_SCHEMA_VERSION);
    expect(exec.userVersion).toBe(LATEST_SCHEMA_VERSION);

    const joined = exec.executedSql.join("\n");
    const requiredTables = [
      "schema_migrations",
      "device_profile",
      "monitoring_sessions",
      "network_snapshots",
      "cell_snapshots",
      "wifi_snapshots",
      "speed_test_results",
      "network_events",
      "sensor_readings",
      "battery_samples",
      "app_settings",
      "diagnostic_reports",
      "adb_imports",
      "motion_trips",
    ];
    for (const table of requiredTables) {
      expect(joined).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }

    const beforeCount = exec.executedSql.length;
    const second = runVersionedMigrations(exec, 1_700_000_005_000);
    expect(second).toBe(LATEST_SCHEMA_VERSION);
    // Only PRAGMA foreign_keys + PRAGMA user_version run on second call
    expect(exec.executedSql.length).toBe(beforeCount + 1);
  });

  test("default retention is 30 days and never prunes diagnostic_reports or app_settings", () => {
    expect(DEFAULT_RETENTION_DAYS).toBe(30);
    const exec = createFakeExecutor();
    const now = 1_700_000_000_000;
    const res = applyRetentionPolicy(exec, 30, now);

    expect(res.skipped).toBe(false);
    expect(res.cutoffTimestamp).toBe(now - 30 * 24 * 60 * 60 * 1000);
    expect(res.totalDeleted).toBeGreaterThan(0);
    const deleteSql = exec.deletedParams.map((d) => d.sql).join("\n");
    expect(deleteSql).not.toContain("diagnostic_reports");
    expect(deleteSql).not.toContain("app_settings");
    expect(deleteSql).not.toContain("device_profile");
    expect(deleteSql).toContain("AND ended_at IS NOT NULL");
  });

  test("indefinite retention skips deletion", () => {
    const exec = createFakeExecutor();
    const res = applyRetentionPolicy(exec, null);
    expect(res.skipped).toBe(true);
    expect(res.totalDeleted).toBe(0);
    expect(exec.deletedParams).toHaveLength(0);
  });

  test("integrity check parses ok response", () => {
    const exec = createFakeExecutor();
    expect(runIntegrityCheck(exec)).toEqual({ ok: true, messages: ["ok"] });
  });

  test("restore validator accepts valid backups and rejects bad or invalid JSON", () => {
    const valid = JSON.stringify({
      format: "netpilot-backup",
      schemaVersion: 1,
      exportedAt: 1_700_000_000_000,
      tables: {
        speed_test_results: [
          {
            timestamp: 1_700_000_000_000,
            transport: "wifi",
            server_name: "Custom HTTPS",
            methodology: "okHttp-multi-stream",
            download_mbps: 120.5,
          },
        ],
        diagnostic_reports: [],
        app_settings: [],
      },
    });

    expect(validateBackupJson(valid).ok).toBe(true);
    expect(validateBackupJson("{bad-json").ok).toBe(false);
    expect(validateBackupJson(JSON.stringify({ format: "wrong" })).ok).toBe(false);
  });
});
