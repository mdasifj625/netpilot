import { desc, eq, isNotNull } from "drizzle-orm";
import { Platform } from "react-native";
import { db } from "./db";
import { networkHistory, type NetworkHistoryInsert, type NetworkHistorySelect } from "./schema";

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

export async function fetchSpeedTestHistory(limit = 50): Promise<NetworkHistorySelect[]> {
  if (Platform.OS === "web" || !db) {
    return [...webMockRecords].slice(-limit);
  }
  const rows = await db
    .select()
    .from(networkHistory)
    .where(isNotNull(networkHistory.download))
    .orderBy(desc(networkHistory.timestamp))
    .limit(limit);
  return rows.reverse();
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
