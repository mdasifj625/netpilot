import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const schemaMigrations = sqliteTable("schema_migrations", {
  version: integer("version").primaryKey(),
  appliedAt: integer("applied_at").notNull(),
  description: text("description").notNull(),
});

export const deviceProfile = sqliteTable("device_profile", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  capturedAt: integer("captured_at").notNull(),
  manufacturer: text("manufacturer"),
  model: text("model"),
  codename: text("codename"),
  androidVersion: text("android_version"),
  apiLevel: integer("api_level"),
  profileJson: text("profile_json").notNull(),
});

export const monitoringSessions = sqliteTable("monitoring_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startedAt: integer("started_at").notNull(),
  endedAt: integer("ended_at"),
  mode: text("mode").notNull(),
  batterySaver: integer("battery_saver").notNull().default(0),
  status: text("status").notNull(),
  eventCount: integer("event_count").notNull().default(0),
  notes: text("notes"),
});

export const networkSnapshots = sqliteTable("network_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "set null" }),
  timestamp: integer("timestamp").notNull(),
  transport: text("transport").notNull(),
  isValidated: integer("is_validated"),
  isMetered: integer("is_metered"),
  vpnActive: integer("vpn_active"),
  ipv4: text("ipv4"),
  ipv6: text("ipv6"),
  gateway: text("gateway"),
  dns: text("dns"),
  interfaceName: text("interface_name"),
  source: text("source").notNull().default("native_api"),
});

export const cellSnapshots = sqliteTable("cell_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "set null" }),
  timestamp: integer("timestamp").notNull(),
  simSlot: integer("sim_slot"),
  subscriptionId: integer("subscription_id"),
  carrier: text("carrier"),
  radioTech: text("radio_tech").notNull(),
  networkType: text("network_type").notNull(),
  band: integer("band"),
  earfcn: integer("earfcn"),
  pci: integer("pci"),
  tac: integer("tac"),
  cid: integer("cid"),
  rsrp: integer("rsrp"),
  rsrq: integer("rsrq"),
  rssi: integer("rssi"),
  sinr: integer("sinr"),
  cqi: integer("cqi"),
  isRoaming: integer("is_roaming"),
  isStale: integer("is_stale").notNull().default(0),
  sampleAgeMs: integer("sample_age_ms"),
  source: text("source").notNull().default("native_api"),
});

export const wifiSnapshots = sqliteTable("wifi_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "set null" }),
  timestamp: integer("timestamp").notNull(),
  ssid: text("ssid"),
  bssid: text("bssid"),
  rssiDbm: integer("rssi_dbm"),
  freqMhz: integer("freq_mhz"),
  channel: integer("channel"),
  widthMhz: integer("width_mhz"),
  standard: text("standard"),
  security: text("security"),
  rxLinkMbps: integer("rx_link_mbps"),
  txLinkMbps: integer("tx_link_mbps"),
  nearbyCount: integer("nearby_count"),
  source: text("source").notNull().default("native_api"),
});

export const speedTestResults = sqliteTable("speed_test_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  timestamp: integer("timestamp").notNull(),
  transport: text("transport").notNull(),
  carrier: text("carrier"),
  band: text("band"),
  serverName: text("server_name").notNull(),
  serverUrl: text("server_url"),
  methodology: text("methodology").notNull(),
  durationMs: integer("duration_ms"),
  isMulti: integer("is_multi").notNull().default(1),
  downloadMbps: real("download_mbps"),
  uploadMbps: real("upload_mbps"),
  idlePingMs: real("idle_ping_ms"),
  jitterMs: real("jitter_ms"),
  loadedDownMs: real("loaded_down_ms"),
  loadedUpMs: real("loaded_up_ms"),
  tcpConnectMs: real("tcp_connect_ms"),
  httpsLatencyMs: real("https_latency_ms"),
  dataUsedMb: real("data_used_mb"),
  publicIpRedacted: text("public_ip_redacted"),
  status: text("status").notNull().default("completed"),
});

export const networkEvents = sqliteTable("network_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "set null" }),
  timestamp: integer("timestamp").notNull(),
  eventType: text("event_type").notNull(),
  severity: text("severity").notNull(),
  transport: text("transport"),
  simSlot: integer("sim_slot"),
  previousSummary: text("previous_summary"),
  newSummary: text("new_summary"),
  metadataJson: text("metadata_json"),
});

export const sensorReadings = sqliteTable("sensor_readings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "cascade" }),
  timestamp: integer("timestamp").notNull(),
  sensorType: text("sensor_type").notNull(),
  sensorName: text("sensor_name").notNull(),
  valueX: real("value_x"),
  valueY: real("value_y"),
  valueZ: real("value_z"),
  accuracy: integer("accuracy"),
});

export const batterySamples = sqliteTable("battery_samples", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").references(() => monitoringSessions.id, { onDelete: "set null" }),
  timestamp: integer("timestamp").notNull(),
  levelPct: integer("level_pct"),
  voltageMv: integer("voltage_mv"),
  currentUa: integer("current_ua"),
  powerMw: integer("power_mw"),
  tempTenthC: integer("temp_tenth_c"),
  status: text("status"),
  plugged: text("plugged"),
  health: text("health"),
  chargeCounterUah: integer("charge_counter_uah"),
});

export const appSettingsTable = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  valueJson: text("value_json").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const diagnosticReports = sqliteTable("diagnostic_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  createdAt: integer("created_at").notNull(),
  title: text("title").notNull(),
  format: text("format").notNull(),
  redacted: integer("redacted").notNull().default(1),
  sectionsJson: text("sections_json").notNull(),
  payload: text("payload").notNull(),
  byteSize: integer("byte_size").notNull(),
});

export const adbImports = sqliteTable("adb_imports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  importedAt: integer("imported_at").notNull(),
  sourceType: text("source_type").notNull(),
  parserVersion: text("parser_version").notNull(),
  parsedJson: text("parsed_json").notNull(),
  warningsJson: text("warnings_json"),
});

export const motionTrips = sqliteTable("motion_trips", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  mode: text("mode").notNull(),
  startedAt: integer("started_at").notNull(),
  endedAt: integer("ended_at").notNull(),
  durationMs: integer("duration_ms").notNull(),
  movingMs: integer("moving_ms").notNull(),
  distanceM: real("distance_m").notNull(),
  avgSpeedMps: real("avg_speed_mps").notNull(),
  maxSpeedMps: real("max_speed_mps").notNull(),
  elevationGainM: real("elevation_gain_m").notNull(),
  pointsCount: integer("points_count").notNull(),
  routeJson: text("route_json"),
});

export type SpeedTestResultSelect = typeof speedTestResults.$inferSelect;
export type SpeedTestResultInsert = typeof speedTestResults.$inferInsert;
export type NetworkEventSelect = typeof networkEvents.$inferSelect;
export type MonitoringSessionSelect = typeof monitoringSessions.$inferSelect;
export type DiagnosticReportSelect = typeof diagnosticReports.$inferSelect;
export type MotionTripSelect = typeof motionTrips.$inferSelect;
