export interface MigrationDefinition {
  version: number;
  description: string;
  sql: string;
}

export interface SqliteExecutor {
  execSync(source: string): void;
  getFirstSync<T>(source: string, ...params: (string | number | null)[]): T | null;
  getAllSync<T>(source: string, ...params: (string | number | null)[]): T[];
  runSync(source: string, ...params: (string | number | null)[]): { changes: number };
}

export const NETPILOT_MIGRATIONS: MigrationDefinition[] = [
  {
    version: 1,
    description: "Initial NetPilot 14-table schema with foreign keys and indexes",
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at INTEGER NOT NULL,
        description TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS device_profile (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        captured_at INTEGER NOT NULL,
        manufacturer TEXT,
        model TEXT,
        codename TEXT,
        android_version TEXT,
        api_level INTEGER,
        profile_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS monitoring_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        mode TEXT NOT NULL,
        battery_saver INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL,
        event_count INTEGER NOT NULL DEFAULT 0,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS network_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE SET NULL,
        timestamp INTEGER NOT NULL,
        transport TEXT NOT NULL,
        is_validated INTEGER,
        is_metered INTEGER,
        vpn_active INTEGER,
        ipv4 TEXT,
        ipv6 TEXT,
        gateway TEXT,
        dns TEXT,
        interface_name TEXT,
        source TEXT NOT NULL DEFAULT 'native_api'
      );

      CREATE TABLE IF NOT EXISTS cell_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE SET NULL,
        timestamp INTEGER NOT NULL,
        sim_slot INTEGER,
        subscription_id INTEGER,
        carrier TEXT,
        radio_tech TEXT NOT NULL,
        network_type TEXT NOT NULL,
        band INTEGER,
        earfcn INTEGER,
        pci INTEGER,
        tac INTEGER,
        cid INTEGER,
        rsrp INTEGER,
        rsrq INTEGER,
        rssi INTEGER,
        sinr INTEGER,
        cqi INTEGER,
        is_roaming INTEGER,
        is_stale INTEGER NOT NULL DEFAULT 0,
        sample_age_ms INTEGER,
        source TEXT NOT NULL DEFAULT 'native_api'
      );

      CREATE TABLE IF NOT EXISTS wifi_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE SET NULL,
        timestamp INTEGER NOT NULL,
        ssid TEXT,
        bssid TEXT,
        rssi_dbm INTEGER,
        freq_mhz INTEGER,
        channel INTEGER,
        width_mhz INTEGER,
        standard TEXT,
        security TEXT,
        rx_link_mbps INTEGER,
        tx_link_mbps INTEGER,
        nearby_count INTEGER,
        source TEXT NOT NULL DEFAULT 'native_api'
      );

      CREATE TABLE IF NOT EXISTS speed_test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        transport TEXT NOT NULL,
        carrier TEXT,
        band TEXT,
        server_name TEXT NOT NULL,
        server_url TEXT,
        methodology TEXT NOT NULL,
        duration_ms INTEGER,
        is_multi INTEGER NOT NULL DEFAULT 1,
        download_mbps REAL,
        upload_mbps REAL,
        idle_ping_ms REAL,
        jitter_ms REAL,
        loaded_down_ms REAL,
        loaded_up_ms REAL,
        tcp_connect_ms REAL,
        https_latency_ms REAL,
        data_used_mb REAL,
        public_ip_redacted TEXT,
        status TEXT NOT NULL DEFAULT 'completed'
      );

      CREATE TABLE IF NOT EXISTS network_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE SET NULL,
        timestamp INTEGER NOT NULL,
        event_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        transport TEXT,
        sim_slot INTEGER,
        previous_summary TEXT,
        new_summary TEXT,
        metadata_json TEXT
      );

      CREATE TABLE IF NOT EXISTS sensor_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE CASCADE,
        timestamp INTEGER NOT NULL,
        sensor_type TEXT NOT NULL,
        sensor_name TEXT NOT NULL,
        value_x REAL,
        value_y REAL,
        value_z REAL,
        accuracy INTEGER
      );

      CREATE TABLE IF NOT EXISTS battery_samples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER REFERENCES monitoring_sessions(id) ON DELETE SET NULL,
        timestamp INTEGER NOT NULL,
        level_pct INTEGER,
        voltage_mv INTEGER,
        current_ua INTEGER,
        power_mw INTEGER,
        temp_tenth_c INTEGER,
        status TEXT,
        plugged TEXT,
        health TEXT,
        charge_counter_uah INTEGER
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS diagnostic_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at INTEGER NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL,
        redacted INTEGER NOT NULL DEFAULT 1,
        sections_json TEXT NOT NULL,
        payload TEXT NOT NULL,
        byte_size INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS adb_imports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        imported_at INTEGER NOT NULL,
        source_type TEXT NOT NULL,
        parser_version TEXT NOT NULL,
        parsed_json TEXT NOT NULL,
        warnings_json TEXT
      );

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

      CREATE INDEX IF NOT EXISTS idx_network_snapshots_ts ON network_snapshots(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_cell_snapshots_ts ON cell_snapshots(timestamp DESC, sim_slot);
      CREATE INDEX IF NOT EXISTS idx_wifi_snapshots_ts ON wifi_snapshots(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_speed_results_ts ON speed_test_results(timestamp DESC, transport);
      CREATE INDEX IF NOT EXISTS idx_network_events_ts ON network_events(timestamp DESC, event_type);
      CREATE INDEX IF NOT EXISTS idx_network_events_session ON network_events(session_id);
      CREATE INDEX IF NOT EXISTS idx_sensor_readings_ts ON sensor_readings(timestamp DESC, sensor_type);
      CREATE INDEX IF NOT EXISTS idx_battery_samples_ts ON battery_samples(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_motion_trips_started ON motion_trips(started_at DESC, mode);
    `,
  },
];

export const LATEST_SCHEMA_VERSION = NETPILOT_MIGRATIONS[NETPILOT_MIGRATIONS.length - 1].version;

export function runVersionedMigrations(executor: SqliteExecutor, now: number = Date.now()): number {
  executor.execSync("PRAGMA foreign_keys = ON;");
  const row = executor.getFirstSync<{ user_version: number }>("PRAGMA user_version;");
  let currentVersion = row?.user_version ?? 0;

  for (const migration of NETPILOT_MIGRATIONS) {
    if (migration.version <= currentVersion) continue;
    executor.execSync("BEGIN IMMEDIATE TRANSACTION;");
    try {
      executor.execSync(migration.sql);
      executor.runSync(
        "INSERT OR REPLACE INTO schema_migrations (version, applied_at, description) VALUES (?, ?, ?);",
        migration.version,
        now,
        migration.description
      );
      executor.execSync(`PRAGMA user_version = ${migration.version};`);
      executor.execSync("COMMIT;");
      currentVersion = migration.version;
    } catch (error) {
      executor.execSync("ROLLBACK;");
      throw error;
    }
  }

  return currentVersion;
}

export function runIntegrityCheck(executor: SqliteExecutor): { ok: boolean; messages: string[] } {
  const rows = executor.getAllSync<{ integrity_check: string }>("PRAGMA integrity_check;");
  const messages = rows.map((r) => r.integrity_check);
  const ok = messages.length === 1 && messages[0] === "ok";
  return { ok, messages };
}
