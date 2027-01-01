import { buildReportCsv, buildReportHtml, buildReportJson, type DiagnosticReportInput } from "../reportBuilder";

const sample: DiagnosticReportInput = {
  generatedAtIso: "2027-01-01T12:00:00Z",
  appVersion: "2.0.0",
  deviceModel: "Pixel Test",
  androidVersion: "15",
  ssid: "MySecretWifi",
  bssid: "AA:BB:CC:DD:EE:FF",
  publicIp: "203.0.113.42",
  cellId: 1234567,
  cgi: "405-872-4021-1234567",
  gpsCoordinates: "28.6139,77.2090",
  networkType: "5G SA",
  signalDbm: -92,
  downloadMbps: 142.5,
  uploadMbps: 48.2,
  pingMs: 24,
  batteryLevelPct: 81,
};

describe("Diagnostic Report Builder", () => {
  test("redacts sensitive identifiers by default in JSON, CSV, and HTML", () => {
    const json = buildReportJson(sample);
    expect(json).toContain('"redacted": true');
    expect(json).not.toContain("MySecretWifi");
    expect(json).not.toContain("AA:BB:CC:DD:EE:FF");
    expect(json).not.toContain("203.0.113.42");
    expect(json).not.toContain("405-872-4021-1234567");
    expect(json).not.toContain("28.6139,77.2090");
    expect(json).toContain("[REDACTED]");

    const csv = buildReportCsv(sample);
    expect(csv).not.toContain("MySecretWifi");
    expect(csv).toContain("redacted,true");

    const html = buildReportHtml(sample);
    expect(html).not.toContain("MySecretWifi");
    expect(html).toContain("Enabled (sensitive identifiers removed)");
  });

  test("includes identifiers only when redaction is explicitly disabled", () => {
    const json = buildReportJson(sample, { redact: false });
    expect(json).toContain('"redacted": false');
    expect(json).toContain("MySecretWifi");
    expect(json).toContain("203.0.113.42");
  });
});
