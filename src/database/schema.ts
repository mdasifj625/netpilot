import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";

export const networkHistory = sqliteTable("network_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  timestamp: integer("timestamp").notNull(),
  signal: integer("signal"),
  carrier: text("carrier"),
  networkType: text("network_type").notNull(),
  download: real("download"),
  upload: real("upload"),
  ping: real("ping"),
  jitter: real("jitter"),
  loadedDownPing: real("loaded_down_ping"),
  loadedUpPing: real("loaded_up_ping"),
  server: text("server"),
  isp: text("isp"),
  band: text("band"),
  isMulti: integer("is_multi"),
  latitude: real("latitude"),
  longitude: real("longitude"),
});

export type NetworkHistoryInsert = typeof networkHistory.$inferInsert;
export type NetworkHistorySelect = typeof networkHistory.$inferSelect;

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

export type MotionTripInsert = typeof motionTrips.$inferInsert;
export type MotionTripSelect = typeof motionTrips.$inferSelect;
