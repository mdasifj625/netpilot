import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  convertSpeed,
  createInitialFilterState,
  downsampleRoute,
  evaluateGpsQuality,
  formatDistance,
  formatDuration,
  formatElevation,
  formatHeading,
  formatPace,
  formatSpeedValue,
  getMotionProfile,
  haversineDistanceMeters,
  processGpsFix,
  smoothSpeed,
  valueToTicksRatio,
} from "../motionMath.ts";

describe("motion unit conversions & formatting", () => {
  it("converts m/s accurately to km/h, mph, and m/s", () => {
    assert.ok(Math.abs(convertSpeed(10, "kmh") - 36) < 0.01);
    assert.ok(Math.abs(convertSpeed(10, "mph") - 22.369) < 0.01);
    assert.equal(convertSpeed(10, "ms"), 10);
    assert.equal(convertSpeed(-3, "kmh"), 0);
  });

  it("formats speeds, distances, paces, durations, elevation, and heading", () => {
    assert.equal(formatSpeedValue(10, "kmh"), "36.0");
    assert.equal(formatSpeedValue(35, "kmh"), "126");
    assert.deepEqual(formatDistance(450, "kmh"), { value: "450", unit: "m" });
    assert.deepEqual(formatDistance(2450, "kmh"), { value: "2.45", unit: "km" });
    assert.deepEqual(formatDistance(1609.344, "mph"), { value: "1.00", unit: "mi" });
    assert.deepEqual(formatPace(0.2, "kmh"), { value: "--:--", unit: "min/km" });
    assert.deepEqual(formatPace(1000 / 300, "kmh"), { value: "5:00", unit: "min/km" });
    assert.equal(formatDuration(65_000), "01:05");
    assert.equal(formatDuration(3_725_000), "1:02:05");
    assert.equal(formatElevation(100, "kmh"), "100 m");
    assert.equal(formatElevation(100, "mph"), "328 ft");
    assert.equal(formatHeading(0), "N 0°");
    assert.equal(formatHeading(90), "E 90°");
    assert.equal(formatHeading(225), "SW 225°");
    assert.equal(formatHeading(-1), "—");
  });
});

describe("valueToTicksRatio", () => {
  it("maps piecewise linear ticks monotonically", () => {
    const ticks = getMotionProfile("cycle").ticksByUnit.kmh;
    assert.equal(valueToTicksRatio(0, ticks), 0);
    assert.equal(valueToTicksRatio(60, ticks), 1);
    assert.equal(valueToTicksRatio(100, ticks), 1);
    assert.ok(valueToTicksRatio(20, ticks) > valueToTicksRatio(10, ticks));
    assert.ok(valueToTicksRatio(40, ticks) > valueToTicksRatio(30, ticks));
    assert.equal(valueToTicksRatio(20, ticks), 0.5);
  });

  it("supports car and high-speed train profiles", () => {
    const car = getMotionProfile("car");
    const train = getMotionProfile("train");
    assert.equal(car.ticksByUnit.kmh[car.ticksByUnit.kmh.length - 1], 220);
    assert.equal(train.ticksByUnit.kmh[train.ticksByUnit.kmh.length - 1], 350);
    assert.ok(train.maxAccuracyM >= car.maxAccuracyM);
    assert.ok(valueToTicksRatio(175, train.ticksByUnit.kmh) > 0.4);
  });
});

describe("haversineDistanceMeters & evaluateGpsQuality", () => {
  it("computes short GPS distances accurately", () => {
    // ~111.2m per 0.001 degree latitude
    const d = haversineDistanceMeters(28.6139, 77.209, 28.6149, 77.209);
    assert.ok(d > 109 && d < 113);
  });

  it("classifies GPS accuracy locks", () => {
    assert.equal(evaluateGpsQuality(null).status, "none");
    assert.equal(evaluateGpsQuality(5).status, "locked");
    assert.equal(evaluateGpsQuality(18).status, "fair");
    assert.equal(evaluateGpsQuality(50).status, "weak");
  });
});

describe("smoothSpeed & processGpsFix", () => {
  it("clamps stationary drift below dead-zone", () => {
    assert.equal(smoothSpeed(0.2, 0.3, 0.4, 0.55), 0);
    const smoothed = smoothSpeed(0, 5, 0.4, 0.55);
    assert.ok(Math.abs(smoothed - 2) < 0.001);
  });

  it("gates inaccurate fixes and rejects impossible teleport spikes", () => {
    const state0 = createInitialFilterState();
    const badAcc = processGpsFix(
      state0,
      { latitude: 0, longitude: 0, altitude: 10, speed: 3, accuracy: 80, heading: 0, timestamp: 1000 },
      "run"
    );
    assert.equal(badAcc.accepted, false);

    const good1 = processGpsFix(
      state0,
      { latitude: 28.6139, longitude: 77.209, altitude: 200, speed: 3, accuracy: 5, heading: 0, timestamp: 1000 },
      "run"
    );
    assert.equal(good1.accepted, true);
    assert.equal(good1.distanceDeltaM, 0);

    // 10km jump in 1 second -> rejected
    const spike = processGpsFix(
      good1.nextState,
      { latitude: 28.7139, longitude: 77.209, altitude: 200, speed: 3, accuracy: 5, heading: 0, timestamp: 2000 },
      "run"
    );
    assert.equal(spike.accepted, false);
  });

  it("accumulates realistic distance, Doppler speed, and elevation gain hysteresis", () => {
    let state = createInitialFilterState();
    const r1 = processGpsFix(
      state,
      { latitude: 28.6139, longitude: 77.209, altitude: 100, speed: 5, accuracy: 5, heading: 0, timestamp: 1000 },
      "cycle"
    );
    state = r1.nextState;

    // Tiny altitude noise (0.6m) ignored, ~11.1m moved in 2s
    const r2 = processGpsFix(
      state,
      { latitude: 28.614, longitude: 77.209, altitude: 100.6, speed: 5.5, accuracy: 5, heading: 0, timestamp: 3000 },
      "cycle"
    );
    assert.equal(r2.accepted, true);
    assert.ok(r2.distanceDeltaM > 10 && r2.distanceDeltaM < 13);
    assert.equal(r2.elevationDeltaM, 0);
    assert.equal(r2.isMoving, true);

    // Real climb (+3.5m) counted
    const r3 = processGpsFix(
      r2.nextState,
      { latitude: 28.6141, longitude: 77.209, altitude: 103.5, speed: 5.5, accuracy: 5, heading: 0, timestamp: 5000 },
      "cycle"
    );
    assert.ok(r3.elevationDeltaM > 3 && r3.elevationDeltaM < 4);
  });
});

describe("downsampleRoute", () => {
  it("preserves endpoints and caps total points", () => {
    const pts = Array.from({ length: 1000 }, (_, i) => ({
      lat: i,
      lon: i,
      alt: i,
      spd: 5,
      ts: i * 1000,
    }));
    const out = downsampleRoute(pts, 200);
    assert.equal(out.length, 200);
    assert.equal(out[0].ts, 0);
    assert.equal(out[out.length - 1].ts, 999_000);
  });
});
