import { openDatabaseSync } from "expo-sqlite";
import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";
import { Platform } from "react-native";

export const DATABASE_NAME = "netpilot.db";

export type DatabaseInstance = ExpoSQLiteDatabase<typeof schema>;

let dbInstance: DatabaseInstance | null = null;

function ensureMigrations(expoDb: ReturnType<typeof openDatabaseSync>) {
  expoDb.execSync(`
    CREATE TABLE IF NOT EXISTS network_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      signal INTEGER,
      carrier TEXT,
      network_type TEXT NOT NULL,
      download REAL,
      upload REAL,
      ping REAL,
      jitter REAL,
      loaded_down_ping REAL,
      loaded_up_ping REAL,
      server TEXT,
      isp TEXT,
      band TEXT,
      is_multi INTEGER,
      latitude REAL,
      longitude REAL
    );
  `);

  const existing = expoDb.getAllSync<{ name: string }>("PRAGMA table_info(network_history);");
  const columnNames = new Set(existing.map((c) => c.name));

  const newColumns: [string, string][] = [
    ["jitter", "REAL"],
    ["loaded_down_ping", "REAL"],
    ["loaded_up_ping", "REAL"],
    ["server", "TEXT"],
    ["isp", "TEXT"],
    ["band", "TEXT"],
    ["is_multi", "INTEGER"],
  ];

  for (const [col, sqlType] of newColumns) {
    if (!columnNames.has(col)) {
      expoDb.execSync(`ALTER TABLE network_history ADD COLUMN ${col} ${sqlType};`);
    }
  }

  expoDb.execSync(`
    CREATE TABLE IF NOT EXISTS motion_trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mode TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER NOT NULL,
      duration_ms INTEGER NOT NULL,
      moving_ms INTEGER NOT NULL,
      distance_m REAL NOT NULL,
      avg_speed_mps REAL NOT NULL,
      max_speed_mps REAL NOT NULL,
      elevation_gain_m REAL NOT NULL,
      points_count INTEGER NOT NULL,
      route_json TEXT
    );
  `);
}

if (Platform.OS !== "web") {
  try {
    const expoDb = openDatabaseSync(DATABASE_NAME);
    ensureMigrations(expoDb);
    dbInstance = drizzle(expoDb, { schema });
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
}

export const db = dbInstance;
