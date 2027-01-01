import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { ThemeProvider } from "../../../design-system";
import type { CellularDiagnosticsData } from "../../../../modules/cellular-diagnostics";
import {
  evaluateCellularSignalQuality,
  formatBandLabel,
  formatBandwidth,
  getPrimaryCellularSignal,
} from "../cellularFormatters";
import { CompactSimCard } from "../components/CompactSimCard";

const lteSim: CellularDiagnosticsData = {
  subscriptionId: 1,
  simId: 0,
  carrier: "Jio",
  networkType: "LTE",
  voiceNetworkType: "LTE",
  dataState: "Connected",
  isRoaming: false,
  radioTech: "LTE",
  mcc: "405",
  mnc: "872",
  plmn: "405-872",
  rsrp: -99,
  rsrq: -11,
  rssi: -71,
  sinr: 14,
  cqi: 12,
  timingAdvance: 4,
  bandwidthKhz: 20000,
  band: 40,
  pci: 128,
  tac: 4021,
  cid: 55123456,
  cgi: "405-872-4021-55123456",
  earfcn: 39150,
  cellTimestampMs: 1_000_000,
  isStale: false,
  signalSource: "CellInfo",
  isRegistered: true,
  isDefaultDataSim: true,
  isNrNsa: false,
};

const nrSim: CellularDiagnosticsData = {
  subscriptionId: 2,
  simId: 1,
  carrier: "Airtel",
  networkType: "5G SA",
  voiceNetworkType: "NR",
  dataState: "Disconnected",
  isRoaming: true,
  radioTech: "NR",
  mcc: "404",
  mnc: "10",
  plmn: "404-10",
  rsrp: -104,
  rsrq: -12,
  rssi: null,
  sinr: 8,
  ssRsrp: -104,
  ssRsrq: -12,
  ssSinr: 8,
  csiRsrp: -106,
  csiRsrq: -13,
  csiSinr: 7,
  band: 78,
  pci: 256,
  tac: 1102,
  cid: 987654321,
  cgi: "404-10-1102-987654321",
  earfcn: 630000,
  cellTimestampMs: 900_000,
  isStale: true,
  signalSource: "CellInfo",
  isRegistered: true,
  isDefaultDataSim: false,
  isNrNsa: false,
};

describe("cellularFormatters", () => {
  it("grades LTE/NR RSRP with 3GPP thresholds and legacy RSSI separately", () => {
    expect(evaluateCellularSignalQuality(-82, "LTE").label).toBe("Excellent");
    expect(evaluateCellularSignalQuality(-92, "NR").label).toBe("Good");
    expect(evaluateCellularSignalQuality(-102, "LTE").label).toBe("Fair");
    expect(evaluateCellularSignalQuality(-114, "LTE").label).toBe("Poor");
    expect(evaluateCellularSignalQuality(-82, "WCDMA").label).toBe("Fair");
    expect(evaluateCellularSignalQuality(-72, "GSM").label).toBe("Good");
    expect(evaluateCellularSignalQuality(null, "LTE").label).toBe("Unavailable");
  });

  it("formats bands, bandwidth, and picks SS-RSRP for NR", () => {
    expect(formatBandLabel({ band: 40, radioTech: "LTE" })).toBe("B40");
    expect(formatBandLabel({ band: 78, radioTech: "NR" })).toBe("n78");
    expect(formatBandwidth(20000)).toBe("20 MHz");
    expect(formatBandwidth(1400)).toBe("1.4 MHz");
    expect(getPrimaryCellularSignal(nrSim)).toEqual({ value: -104, metricLabel: "SS-RSRP" });
    expect(getPrimaryCellularSignal(lteSim)).toEqual({ value: -99, metricLabel: "RSRP" });
  });
});

describe("CompactSimCard", () => {
  it("renders compact summary and expands LTE CQI/TA details on tap", async () => {
    const view = await render(
      <ThemeProvider preference="dark">
        <CompactSimCard sim={lteSim} index={0} nowTick={1_005_000} />
      </ThemeProvider>
    );

    expect(view.getByText("SIM 1 · Jio")).toBeTruthy();
    expect(view.getByText("Data")).toBeTruthy();
    expect(view.getByText("-99")).toBeTruthy();
    expect(view.getByText("Fair")).toBeTruthy();
    expect(view.getByText("405-872-4021-55123456")).toBeTruthy();
    expect(view.queryByText("LTE CQI")).toBeNull();

    await fireEvent.press(view.getByRole("button"));
    expect(view.getByText("LTE CQI")).toBeTruthy();
    expect(view.getByText("20 MHz")).toBeTruthy();
  });

  it("separates NR SS and CSI metrics and flags roaming/stale state", async () => {
    const view = await render(
      <ThemeProvider preference="dark">
        <CompactSimCard sim={nrSim} index={1} nowTick={1_005_000} />
      </ThemeProvider>
    );

    expect(view.getByText("Roaming")).toBeTruthy();
    expect(view.getByText("Stale")).toBeTruthy();

    await fireEvent.press(view.getByRole("button"));
    expect(view.getByText("NR SS-RSRP")).toBeTruthy();
    expect(view.getByText("NR CSI-RSRP")).toBeTruthy();
    expect(view.getByText("-106 dBm")).toBeTruthy();
  });
});
