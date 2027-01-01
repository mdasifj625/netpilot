import { openDatabaseSync } from "expo-sqlite";
import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { Platform } from "react-native";
import { LATEST_SCHEMA_VERSION, runIntegrityCheck, runVersionedMigrations, type SqliteExecutor } from "./migrations";
import { applyRetentionPolicy, DEFAULT_RETENTION_DAYS, type RetentionDays, type RetentionResult } from "./retention";
import * as schema from "./schema";

export const NETPILOT_DATABASE_NAME = "netpilot.db";

export type NetPilotDatabase = ExpoSQLiteDatabase<typeof schema>;

let drizzleInstance: NetPilotDatabase | null = null;
let rawExecutor: SqliteExecutor | null = null;
let initErrorMessage: string | null = null;
let schemaVersion = 0;

function ensureInitialized(): void {
  if (Platform.OS === "web" || rawExecutor !== null) return;
  try {
    const expoDb = openDatabaseSync(NETPILOT_DATABASE_NAME);
    expoDb.execSync("PRAGMA journal_mode = WAL;");
    const executor: SqliteExecutor = {
      execSync: (sql) => expoDb.execSync(sql),
      getFirstSync: <T>(sql: string, ...params: (string | number | null)[]) => expoDb.getFirstSync<T>(sql, ...params),
      getAllSync: <T>(sql: string, ...params: (string | number | null)[]) => expoDb.getAllSync<T>(sql, ...params),
      runSync: (sql: string, ...params: (string | number | null)[]) => {
        const res = expoDb.runSync(sql, ...params);
        return { changes: res.changes };
      },
    };
    schemaVersion = runVersionedMigrations(executor);
    rawExecutor = executor;
    drizzleInstance = drizzle(expoDb, { schema });
    initErrorMessage = null;
  } catch (error) {
    initErrorMessage = error instanceof Error ? error.message : "Database initialization failed.";
    drizzleInstance = null;
    rawExecutor = null;
  }
}

export function getNetPilotDb(): NetPilotDatabase | null {
  ensureInitialized();
  return drizzleInstance;
}

export function getDatabaseStatus(): {
  available: boolean;
  name: string;
  schemaVersion: number;
  expectedVersion: number;
  encryptedAppLayer: false;
  error: string | null;
} {
  ensureInitialized();
  return {
    available: rawExecutor !== null,
    name: NETPILOT_DATABASE_NAME,
    schemaVersion,
    expectedVersion: LATEST_SCHEMA_VERSION,
    encryptedAppLayer: false,
    error: initErrorMessage,
  };
}

export function checkDatabaseIntegrity(): { ok: boolean; messages: string[] } {
  ensureInitialized();
  if (!rawExecutor) {
    return { ok: false, messages: [initErrorMessage ?? "Database unavailable on this platform."] };
  }
  return runIntegrityCheck(rawExecutor);
}

export function runDatabaseRetention(days: RetentionDays = DEFAULT_RETENTION_DAYS): RetentionResult {
  ensureInitialized();
  if (!rawExecutor) {
    return { skipped: true, cutoffTimestamp: null, deletedByTable: {}, totalDeleted: 0 };
  }
  return applyRetentionPolicy(rawExecutor, days);
}

export * from "./schema";
export { DEFAULT_RETENTION_DAYS, RETENTION_OPTIONS, type RetentionDays } from "./retention";
export { validateBackupJson, type ValidatedBackupPayload, type RestoreValidationResult } from "./restoreValidator";
