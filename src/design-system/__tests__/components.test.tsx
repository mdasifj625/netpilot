import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import {
  COLOR_PALETTES,
  EmptyState,
  ErrorState,
  LoadingState,
  MetricCard,
  PermissionCard,
  SegmentedControl,
  StatusBadge,
  ThemeProvider,
} from "../index";

function renderWithTheme(ui: React.ReactElement, preference: "dark" | "light" | "amoled" = "dark") {
  return render(<ThemeProvider preference={preference}>{ui}</ThemeProvider>);
}

describe("NetPilot design system tokens and required components", () => {
  test("dark theme matches docs/upgrade.md Section 20 exact hex palette", () => {
    expect(COLOR_PALETTES.dark.bgCanvas).toBe("#0B0F14");
    expect(COLOR_PALETTES.dark.bgSurface).toBe("#121923");
    expect(COLOR_PALETTES.dark.bgElevated).toBe("#192331");
    expect(COLOR_PALETTES.dark.accentPrimary).toBe("#4DA3FF");
    expect(COLOR_PALETTES.dark.statusSuccess).toBe("#22C55E");
    expect(COLOR_PALETTES.dark.statusWarning).toBe("#F59E0B");
    // Adjusted from Section 20 #EF4444 (4.11:1 on dangerSoft) to #F87171 (5.40:1) for WCAG AA compliance.
    expect(COLOR_PALETTES.dark.statusDanger).toBe("#F87171");
    expect(COLOR_PALETTES.dark.textPrimary).toBe("#F1F5F9");
    expect(COLOR_PALETTES.dark.textSecondary).toBe("#94A3B8");
  });

  test("MetricCard renders value, unit, source, timestamp, and explicit unavailable state", async () => {
    const live = await renderWithTheme(
      <MetricCard
        label="RSRP"
        value={-87}
        unit="dBm"
        source="native_api"
        timestamp={Date.now()}
        statusLabel="Good"
        statusTone="success"
      />
    );
    expect(live.getByText("RSRP")).toBeTruthy();
    expect(live.getByText("-87")).toBeTruthy();
    expect(live.getByText("dBm")).toBeTruthy();
    expect(live.getByText("Native API")).toBeTruthy();
    expect(live.getByText("Good")).toBeTruthy();

    const missing = await renderWithTheme(
      <MetricCard label="CQI" value={null} unavailableReason="OEM restricted" source="native_api" />
    );
    expect(missing.getByText("—")).toBeTruthy();
    expect(missing.getByText("OEM restricted")).toBeTruthy();
  });

  test("PermissionCard, EmptyState, LoadingState, StatusBadge render accessibly", async () => {
    const onGrant = jest.fn();
    const perm = await renderWithTheme(
      <PermissionCard
        title="Location needed"
        permissionName="ACCESS_FINE_LOCATION"
        rationale="Required for Wi-Fi scan."
        onGrant={onGrant}
      />
    );
    await fireEvent.press(perm.getByText("Grant permission"));
    expect(onGrant).toHaveBeenCalledTimes(1);

    const empty = await renderWithTheme(<EmptyState title="No data" description="Run a scan first." />);
    expect(empty.getByText("No data")).toBeTruthy();

    const loading = await renderWithTheme(<LoadingState label="Reading sensors" />);
    expect(loading.getByText("Reading sensors")).toBeTruthy();

    const badge = await renderWithTheme(<StatusBadge label="Stale" tone="warning" />);
    expect(badge.getByText("Stale")).toBeTruthy();
  });

  test("ErrorState toggles technical detail and triggers retry", async () => {
    const onRetry = jest.fn();
    const { getByText, queryByText } = await renderWithTheme(
      <ErrorState message="Unable to reach endpoint." technicalDetail="SocketTimeoutException" onRetry={onRetry} />
    );
    expect(queryByText("SocketTimeoutException")).toBeNull();
    await fireEvent.press(getByText("Show technical detail"));
    expect(getByText("SocketTimeoutException")).toBeTruthy();
    await fireEvent.press(getByText("Retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test("SegmentedControl invokes onChange on tab press", async () => {
    const onChange = jest.fn();
    const { getByText } = await renderWithTheme(
      <SegmentedControl
        value="cellular"
        onChange={onChange}
        options={[
          { id: "cellular", label: "Cellular" },
          { id: "wifi", label: "Wi-Fi" },
        ]}
      />
    );
    await fireEvent.press(getByText("Wi-Fi"));
    expect(onChange).toHaveBeenCalledWith("wifi");
  });
});
