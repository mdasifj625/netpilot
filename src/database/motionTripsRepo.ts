import { count, desc, eq } from "drizzle-orm";
import { Platform } from "react-native";
import { db } from "./db";
import { motionTrips, type MotionTripInsert, type MotionTripSelect } from "./schema";
import { type MotionMode, type RoutePoint } from "../utils/motionMath";

export type MotionTripFilter = "all" | MotionMode;

export interface MotionTripsPage {
  items: MotionTripSelect[];
  totalCount: number;
  page: number;
  totalPages: number;
}

let webMockTrips: MotionTripSelect[] = [
  {
    id: 1,
    mode: "cycle",
    startedAt: Date.now() - 7_200_000,
    endedAt: Date.now() - 5_400_000,
    durationMs: 1_800_000,
    movingMs: 1_650_000,
    distanceM: 9420,
    avgSpeedMps: 5.71,
    maxSpeedMps: 9.85,
    elevationGainM: 64,
    pointsCount: 120,
    routeJson: null,
  },
];

export async function insertMotionTrip(trip: MotionTripInsert): Promise<number> {
  if (Platform.OS === "web" || !db) {
    const id = Date.now();
    webMockTrips = [
      ...webMockTrips,
      {
        id,
        mode: trip.mode,
        startedAt: trip.startedAt,
        endedAt: trip.endedAt,
        durationMs: trip.durationMs,
        movingMs: trip.movingMs,
        distanceM: trip.distanceM,
        avgSpeedMps: trip.avgSpeedMps,
        maxSpeedMps: trip.maxSpeedMps,
        elevationGainM: trip.elevationGainM,
        pointsCount: trip.pointsCount,
        routeJson: trip.routeJson ?? null,
      },
    ];
    return id;
  }
  const res = await db.insert(motionTrips).values(trip).returning({ id: motionTrips.id });
  return res[0]?.id ?? 0;
}

export async function fetchMotionTrips(limit = 500, filter: MotionTripFilter = "all"): Promise<MotionTripSelect[]> {
  if (Platform.OS === "web" || !db) {
    const filtered = webMockTrips.filter((t) => filter === "all" || t.mode === filter);
    return filtered.slice(-limit).reverse();
  }
  const query = db.select().from(motionTrips);
  const rows =
    filter === "all"
      ? await query.orderBy(desc(motionTrips.startedAt)).limit(limit)
      : await query.where(eq(motionTrips.mode, filter)).orderBy(desc(motionTrips.startedAt)).limit(limit);
  return rows;
}

export async function fetchMotionTripsPage(params: {
  page: number;
  pageSize: number;
  filter: MotionTripFilter;
}): Promise<MotionTripsPage> {
  const { pageSize, filter } = params;
  const safeSize = Math.max(1, pageSize);

  if (Platform.OS === "web" || !db) {
    const filtered = [...webMockTrips].filter((t) => filter === "all" || t.mode === filter).reverse();
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
    const safePage = Math.max(1, Math.min(params.page, totalPages));
    const start = (safePage - 1) * safeSize;
    return {
      items: filtered.slice(start, start + safeSize),
      totalCount,
      page: safePage,
      totalPages,
    };
  }

  const [{ value: totalCount }] =
    filter === "all"
      ? await db.select({ value: count() }).from(motionTrips)
      : await db.select({ value: count() }).from(motionTrips).where(eq(motionTrips.mode, filter));

  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const safePage = Math.max(1, Math.min(params.page, totalPages));
  const offset = (safePage - 1) * safeSize;

  const baseQuery = db.select().from(motionTrips);
  const items =
    filter === "all"
      ? await baseQuery.orderBy(desc(motionTrips.startedAt)).limit(safeSize).offset(offset)
      : await baseQuery
          .where(eq(motionTrips.mode, filter))
          .orderBy(desc(motionTrips.startedAt))
          .limit(safeSize)
          .offset(offset);

  return {
    items,
    totalCount,
    page: safePage,
    totalPages,
  };
}

export async function deleteMotionTripById(id: number): Promise<void> {
  if (Platform.OS === "web" || !db) {
    webMockTrips = webMockTrips.filter((t) => t.id !== id);
    return;
  }
  await db.delete(motionTrips).where(eq(motionTrips.id, id));
}

export async function clearMotionTrips(): Promise<void> {
  if (Platform.OS === "web" || !db) {
    webMockTrips = [];
    return;
  }
  await db.delete(motionTrips);
}

export function parseRouteJson(routeJson: string | null): RoutePoint[] {
  if (!routeJson) return [];
  try {
    const parsed = JSON.parse(routeJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is RoutePoint =>
        typeof p === "object" &&
        p !== null &&
        typeof (p as RoutePoint).lat === "number" &&
        typeof (p as RoutePoint).lon === "number" &&
        typeof (p as RoutePoint).spd === "number" &&
        typeof (p as RoutePoint).ts === "number"
    );
  } catch {
    return [];
  }
}

export function tripsToCsv(rows: MotionTripSelect[]): string {
  const header =
    "id,mode,started_at,started_iso,duration_s,moving_s,distance_m,avg_kmh,max_kmh,elevation_gain_m,points_count";
  const lines = rows.map((r) =>
    [
      r.id,
      r.mode,
      r.startedAt,
      new Date(r.startedAt).toISOString(),
      Math.round(r.durationMs / 1000),
      Math.round(r.movingMs / 1000),
      r.distanceM.toFixed(1),
      (r.avgSpeedMps * 3.6).toFixed(2),
      (r.maxSpeedMps * 3.6).toFixed(2),
      r.elevationGainM.toFixed(1),
      r.pointsCount,
    ].join(",")
  );
  return [header, ...lines].join("\n");
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function tripToGpx(trip: MotionTripSelect): string {
  const points = parseRouteJson(trip.routeJson);
  const name = `NetPilot ${trip.mode.toUpperCase()} - ${new Date(trip.startedAt).toISOString()}`;
  const trkpts = points
    .map((p) => {
      const ele = p.alt !== null && Number.isFinite(p.alt) ? `<ele>${p.alt.toFixed(1)}</ele>` : "";
      return `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${ele}<time>${new Date(p.ts).toISOString()}</time></trkpt>`;
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="NetPilot" xmlns="http://www.topografix.com/GPX/1/1">',
    "  <trk>",
    `    <name>${escapeXml(name)}</name>`,
    `    <type>${escapeXml(trip.mode)}</type>`,
    "    <trkseg>",
    trkpts,
    "    </trkseg>",
    "  </trk>",
    "</gpx>",
  ].join("\n");
}
