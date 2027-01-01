import React from "react";
import { render } from "@testing-library/react-native";
import { ThemeProvider } from "../../../design-system";
import { BatteryPanel } from "../components/BatteryPanel";
import { HardwarePanel } from "../components/HardwarePanel";
import { SystemPanel } from "../components/SystemPanel";
import {
  computeUsageRatio,
  deriveBatteryPowerWatts,
  formatChargeMah,
  formatCpuFreq,
  formatCurrentMa,
  formatEpochDate,
  formatStorageGb,
  formatUptime,
  getBatteryTone,
  getThermalTone,
} from "../deviceFormatters";

describe("deviceFormatters", () => {
  test("formats RAM/storage and calculates usage ratios safely", () => {
    expect(formatStorageGb(12 * 1024 * 1024 * 1024, 1)).toBe("12.0 GB");
    expect(formatStorageGb(null)).toBeNull();
    expect(computeUsageRatio(1000, 250)).toEqual({ usedBytes: 750, usedPercent: 75 });
    expect(computeUsageRatio(0, 10)).toBeNull();
  });

  test("formats CPU frequencies and battery electrical values honestly", () => {
    expect(formatCpuFreq(2_400_000)).toBe("2.40 GHz");
    expect(formatCpuFreq(850_000)).toBe("850 MHz");
    expect(formatCpuFreq(null)).toBe("Restricted");
    expect(deriveBatteryPowerWatts(4000, -1500000)).toBeCloseTo(6.0, 2);
    expect(deriveBatteryPowerWatts(4000, 0)).toBeNull();
    expect(formatCurrentMa(-500000)).toBe("-500 mA");
    expect(formatChargeMah(4200000)).toBe("4200 mAh");
    expect(getBatteryTone(12, "Discharging")).toBe("danger");
    expect(getThermalTone("Severe")).toBe("danger");
    expect(getThermalTone("None (nominal)")).toBe("success");
    expect(formatEpochDate(Date.UTC(2026, 4, 12))).toBe("2026-05-12");
    expect(formatEpochDate(null)).toBeNull();
    expect(formatUptime((2 * 24 * 60 + 3 * 60 + 15) * 60_000)).toBe("2d 3h 15m");
    expect(formatUptime(null)).toBeNull();
  });
});

describe("Device tab panels (fixtures strictly inside __tests__)", () => {
  const sampleDevice = {
    timestamp: Date.now(),
    manufacturer: "TestOEM",
    brand: "TestBrand",
    model: "FixturePhone",
    device: "codename",
    product: "prod",
    hardware: "qcom",
    board: "board",
    socManufacturer: "Qualcomm",
    socModel: "SM8650",
    androidVersion: "15",
    apiLevel: 35,
    securityPatch: "2026-12-01",
    buildId: "AP3A",
    buildDisplay: "AP3A.1",
    buildType: "user",
    buildTags: "release-keys",
    buildTimeMs: Date.UTC(2026, 10, 15),
    uptimeMs: 3 * 60 * 60 * 1000,
    fingerprint: "fp",
    bootloader: "bl",
    baseband: "bb",
    kernelVersion: "6.1.0",
    cpuArch: "aarch64",
    cpuCores: 8,
    supportedAbis: ["arm64-v8a"],
    cpuFrequencies: [{ core: 0, currentKhz: 1800000, maxKhz: 3200000 }],
    totalRamBytes: 12 * 1024 ** 3,
    availRamBytes: 5 * 1024 ** 3,
    lowMemory: false,
    ramThresholdBytes: 512 * 1024 ** 2,
    storageTotalBytes: 256 * 1024 ** 3,
    storageAvailBytes: 180 * 1024 ** 3,
    displayWidthPx: 1080,
    displayHeightPx: 2400,
    displayDensityDpi: 420,
    displayDensity: 2.625,
    refreshRateHz: 120,
    supportedRefreshRatesHz: [60, 120],
    hdrTypes: ["HDR10"],
    cameras: [{ id: "0", facing: "Rear", hardwareLevel: "Level 3", focalLengthsMm: [6.8] }],
    hardwareFeatures: ["android.hardware.telephony", "android.hardware.wifi"],
    thermalStatus: "None (nominal)",
    widevineLevel: "L1",
    rootBinaryDetected: false,
  };

  test("HardwarePanel, BatteryPanel, SystemPanel render disclaimers and values", async () => {
    const hw = await render(
      <ThemeProvider preference="dark">
        <HardwarePanel snapshot={sampleDevice} onCopy={jest.fn()} />
      </ThemeProvider>
    );
    expect(hw.getByText("FixturePhone")).toBeTruthy();
    expect(hw.getByText(/7\.00 GB used · of 12\.00 GB/)).toBeTruthy();
    expect(hw.getByText(/76\.0 GB used · of 256\.0 GB/)).toBeTruthy();
    expect(hw.getByText(/Restricted by Android SELinux/)).toBeTruthy();

    const bat = await render(
      <ThemeProvider preference="dark">
        <BatteryPanel
          snapshot={{
            timestamp: Date.now(),
            levelPct: 76,
            scale: 100,
            status: "Charging",
            plugged: "AC adapter",
            health: "Good",
            technology: "Li-ion",
            voltageMv: 4100,
            temperatureC: 31.4,
            currentNowUa: 1200000,
            currentAvgUa: 1000000,
            chargeCounterUah: 3500000,
            energyCounterNwh: null,
            cycleCount: null,
            manufacturingDateMs: null,
            firstUsageDateMs: null,
            powerSaveMode: false,
            present: true,
          }}
        />
      </ThemeProvider>
    );
    expect(bat.getByText("76")).toBeTruthy();
    expect(bat.getAllByText(/not factory-verified/).length).toBeGreaterThanOrEqual(1);

    const sys = await render(
      <ThemeProvider preference="dark">
        <SystemPanel snapshot={sampleDevice} onCopy={jest.fn()} />
      </ThemeProvider>
    );
    expect(sys.getByText("2026-12-01")).toBeTruthy();
    expect(sys.getByText("2026-11-15")).toBeTruthy();
    expect(sys.getByText("3h 0m")).toBeTruthy();
    expect(sys.getByText("android.hardware.telephony")).toBeTruthy();
  });
});
