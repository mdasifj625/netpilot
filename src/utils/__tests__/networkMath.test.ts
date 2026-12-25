import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateCellTowerIds,
  cleanMetric,
  evaluateBufferbloatGrade,
  evaluateLinkHealth,
  evaluateSpeedRating,
  formatBytes,
  formatRate,
  getSubnetMask,
  getTargetMax,
  parseWifiSecurity,
  recommendWifiChannels,
  speedToGaugeRatio,
  UNAVAILABLE_INT,
} from "../networkMath.ts";

describe("cleanMetric", () => {
  it("strips Android UNAVAILABLE sentinels", () => {
    assert.equal(cleanMetric(UNAVAILABLE_INT), null);
    assert.equal(cleanMetric(-UNAVAILABLE_INT), null);
    assert.equal(cleanMetric(undefined), null);
    assert.equal(cleanMetric(-87), -87);
  });
});

describe("parseWifiSecurity", () => {
  it("identifies open [ESS] networks as Open/Unsecured", () => {
    const res = parseWifiSecurity("[ESS]");
    assert.equal(res.isOpen, true);
    assert.equal(res.isWeak, true);
    assert.equal(res.label, "Open (Unsecured)");
  });

  it("distinguishes WPA3, WPA2/WPA3, WPA2, WEP, and OWE", () => {
    assert.equal(parseWifiSecurity("[WPA2-PSK-CCMP][RSN-SAE-CCMP][ESS]").label, "WPA2/WPA3");
    assert.equal(parseWifiSecurity("[RSN-SAE-CCMP][ESS]").label, "WPA3");
    assert.equal(parseWifiSecurity("[WPA2-PSK-CCMP][ESS]").label, "WPA2");
    assert.equal(parseWifiSecurity("[WEP][ESS]").isWeak, true);
    assert.equal(parseWifiSecurity("[RSN-OWE-CCMP][ESS]").isWeak, false);
  });
});

describe("calculateCellTowerIds", () => {
  it("computes LTE eNodeB and Sector", () => {
    const res = calculateCellTowerIds(256 * 1234 + 7, "LTE");
    assert.equal(res.primaryLabel, "eNodeB ID");
    assert.equal(res.primaryId, "1234");
    assert.equal(res.secondaryId, "7");
  });

  it("computes NR gNodeB and Cell ID", () => {
    const res = calculateCellTowerIds(4096 * 99 + 12, "NR");
    assert.equal(res.primaryLabel, "gNodeB ID");
    assert.equal(res.primaryId, "99");
    assert.equal(res.secondaryId, "12");
  });
});

describe("getSubnetMask / formatBytes / getTargetMax", () => {
  it("formats common subnet masks", () => {
    assert.equal(getSubnetMask(24), "255.255.255.0");
    assert.equal(getSubnetMask(16), "255.255.0.0");
    assert.equal(getSubnetMask(null), "—");
  });

  it("formats bytes and rates with 2 decimals", () => {
    assert.equal(formatBytes(512), "512 B");
    assert.equal(formatBytes(1024 * 1024 * 2.5), "2.50 MB");
    assert.equal(formatBytes(null), "—");
    assert.equal(formatRate(0), "0.00 B/s");
    assert.equal(formatRate(1536), "1.50 KB/s");
    assert.equal(formatRate(1024 * 1024 * 12.345), "12.35 MB/s");
  });

  it("maps non-linear gauge scale monotonically without snapping", () => {
    assert.equal(speedToGaugeRatio(0), 0);
    assert.equal(speedToGaugeRatio(1000), 1);
    assert.ok(speedToGaugeRatio(100) > speedToGaugeRatio(90));
    assert.ok(speedToGaugeRatio(105) > speedToGaugeRatio(100));
    assert.ok(speedToGaugeRatio(500) > speedToGaugeRatio(250));
    assert.equal(speedToGaugeRatio(50), 0.5);
  });

  it("scales speedometer max appropriately", () => {
    assert.equal(getTargetMax(0), 100);
    assert.equal(getTargetMax(95), 200);
    assert.equal(getTargetMax(400), 500);
    assert.equal(getTargetMax(450), 600);
  });
});

describe("evaluateLinkHealth", () => {
  it("grades Wi-Fi using RSSI instead of cellular RSRP", () => {
    const health = evaluateLinkHealth({
      activeTransport: "wifi",
      wifiRssi: -50,
      cellularRsrp: -125,
      latencyMs: 20,
    });
    assert.equal(health.icon, "gaming");
  });
});

describe("evaluateSpeedRating & evaluateBufferbloatGrade", () => {
  it("penalizes high latency even with fast download", () => {
    const balanced = evaluateSpeedRating({ downloadMbps: 150, uploadMbps: 50, pingMs: 12, jitterMs: 1 });
    const badPing = evaluateSpeedRating({ downloadMbps: 150, uploadMbps: 2, pingMs: 300, jitterMs: 60 });
    assert.ok(balanced.score > badPing.score);
  });

  it("computes bufferbloat grades accurately", () => {
    assert.equal(evaluateBufferbloatGrade(15, 18, 19)?.grade, "A+");
    assert.equal(evaluateBufferbloatGrade(15, 35, 30)?.grade, "A");
    assert.equal(evaluateBufferbloatGrade(15, 300, 100)?.grade, "F");
  });
});

describe("recommendWifiChannels", () => {
  it("weights nearby strong 2.4 GHz APs higher than weak distant ones", () => {
    const res = recommendWifiChannels(
      [
        { frequency: 2412, channel: 1, level: -40 },
        { frequency: 2437, channel: 6, level: -95 },
        { frequency: 2437, channel: 6, level: -95 },
      ],
      2412
    );
    assert.equal(res.band, "2.4 GHz");
    assert.equal(res.recommended, 11);
  });

  it("supports 6 GHz channel recommendations", () => {
    const res = recommendWifiChannels([{ frequency: 5955, channel: 1, level: -50 }], 5955);
    assert.equal(res.band, "6 GHz");
    assert.notEqual(res.recommended, 1);
  });
});
