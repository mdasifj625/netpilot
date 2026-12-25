import { and, count, desc, eq, isNotNull, like, notLike } from "drizzle-orm";
import { Platform } from "react-native";
import { db } from "./db";
import { networkHistory, type NetworkHistoryInsert, type NetworkHistorySelect } from "./schema";

export type SpeedHistoryFilter = "all" | "wifi" | "cellular";

export interface SpeedHistoryPage {
  items: NetworkHistorySelect[];
  totalCount: number;
  page: number;
  totalPages: number;
}

let webMockRecords: NetworkHistorySelect[] = [
  {
    id: 1,
    timestamp: Date.now() - 3600_000,
    signal: null,
    carrier: "HomeWiFi_5G",
    networkType: "WiFi",
    download: 285.4,
    upload: 72.1,
    ping: 14,
    jitter: 2.1,
    loadedDownPing: 26,
    loadedUpPing: 31,
    server: "Cloudflare Edge",
    isp: null,
    band: "5180 MHz",
    isMulti: 1,
    latitude: null,
    longitude: null,
  },
];

export async function insertSpeedTestRecord(record: NetworkHistoryInsert): Promise<void> {
  if (Platform.OS === "web" || !db) {
    webMockRecords = [
      ...webMockRecords,
      {
        id: Date.now(),
        timestamp: record.timestamp,
        signal: record.signal ?? null,
        carrier: record.carrier ?? null,
        networkType: record.networkType,
        download: record.download ?? null,
        upload: record.upload ?? null,
        ping: record.ping ?? null,
        jitter: record.jitter ?? null,
        loadedDownPing: record.loadedDownPing ?? null,
        loadedUpPing: record.loadedUpPing ?? null,
        server: record.server ?? null,
        isp: record.isp ?? null,
        band: record.band ?? null,
        isMulti: record.isMulti ?? null,
        latitude: record.latitude ?? null,
        longitude: record.longitude ?? null,
      },
    ];
    return;
  }
  await db.insert(networkHistory).values(record);
}

export async function fetchSpeedTestHistory(
  limit = 50,
  filter: SpeedHistoryFilter = "all"
): Promise<NetworkHistorySelect[]> {
  if (Platform.OS === "web" || !db) {
    const filtered = webMockRecords.filter((r) => {
      if (filter === "all") return true;
      const isWifi = r.networkType.toLowerCase().includes("wifi");
      return filter === "wifi" ? isWifi : !isWifi;
    });
    return filtered.slice(-limit);
  }
  const whereClause =
    filter === "wifi"
      ? and(isNotNull(networkHistory.download), like(networkHistory.networkType, "%WiFi%"))
      : filter === "cellular"
        ? and(isNotNull(networkHistory.download), notLike(networkHistory.networkType, "%WiFi%"))
        : isNotNull(networkHistory.download);

  const rows = await db
    .select()
    .from(networkHistory)
    .where(whereClause)
    .orderBy(desc(networkHistory.timestamp))
    .limit(limit);
  return rows.reverse();
}

export async function fetchSpeedTestPage(params: {
  page: number;
  pageSize: number;
  filter: SpeedHistoryFilter;
}): Promise<SpeedHistoryPage> {
  const { pageSize, filter } = params;
  const safeSize = Math.max(1, pageSize);

  if (Platform.OS === "web" || !db) {
    const filtered = [...webMockRecords]
      .filter((r) => {
        if (filter === "all") return true;
        const isWifi = r.networkType.toLowerCase().includes("wifi");
        return filter === "wifi" ? isWifi : !isWifi;
      })
      .reverse();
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

  const whereClause =
    filter === "wifi"
      ? and(isNotNull(networkHistory.download), like(networkHistory.networkType, "%WiFi%"))
      : filter === "cellular"
        ? and(isNotNull(networkHistory.download), notLike(networkHistory.networkType, "%WiFi%"))
        : isNotNull(networkHistory.download);

  const [{ value: totalCount }] = await db.select({ value: count() }).from(networkHistory).where(whereClause);
  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const safePage = Math.max(1, Math.min(params.page, totalPages));
  const offset = (safePage - 1) * safeSize;

  const items = await db
    .select()
    .from(networkHistory)
    .where(whereClause)
    .orderBy(desc(networkHistory.timestamp))
    .limit(safeSize)
    .offset(offset);

  return {
    items,
    totalCount,
    page: safePage,
    totalPages,
  };
}

export async function deleteSpeedTestById(id: number): Promise<void> {
  if (Platform.OS === "web" || !db) {
    webMockRecords = webMockRecords.filter((r) => r.id !== id);
    return;
  }
  await db.delete(networkHistory).where(eq(networkHistory.id, id));
}

export async function clearSpeedTestHistory(): Promise<void> {
  if (Platform.OS === "web" || !db) {
    webMockRecords = [];
    return;
  }
  await db.delete(networkHistory).where(isNotNull(networkHistory.download));
}

export function historyToCsv(rows: NetworkHistorySelect[]): string {
  const header =
    "id,timestamp,iso_date,network_type,carrier,band,server,download_mbps,upload_mbps,ping_ms,jitter_ms,loaded_down_ping_ms,loaded_up_ping_ms,is_multi,isp";
  const escape = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = rows.map((r) =>
    [
      r.id,
      r.timestamp,
      new Date(r.timestamp).toISOString(),
      escape(r.networkType),
      escape(r.carrier),
      escape(r.band),
      escape(r.server),
      r.download?.toFixed(2) ?? "",
      r.upload?.toFixed(2) ?? "",
      r.ping?.toFixed(1) ?? "",
      r.jitter?.toFixed(1) ?? "",
      r.loadedDownPing?.toFixed(1) ?? "",
      r.loadedUpPing?.toFixed(1) ?? "",
      r.isMulti ?? "",
      escape(r.isp),
    ].join(",")
  );
  return [header, ...lines].join("\n");
}
