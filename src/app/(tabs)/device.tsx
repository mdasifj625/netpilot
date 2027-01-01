import React, { useState } from "react";
import { RefreshControl } from "react-native";
import { EmptyState, ErrorState, LoadingState, ScreenShell, SegmentedControl, useTheme } from "../../design-system";
import { BatteryPanel } from "../../features/device/components/BatteryPanel";
import { HardwarePanel } from "../../features/device/components/HardwarePanel";
import { SystemPanel } from "../../features/device/components/SystemPanel";
import { useDeviceViewModel } from "../../features/device/useDeviceViewModel";

type DeviceSegment = "hardware" | "battery" | "system" | "sensors";

export default function DeviceScreen() {
  const { colors } = useTheme();
  const [segment, setSegment] = useState<DeviceSegment>("hardware");
  const { deviceResult, batteryResult, isRefreshing, handleRefresh, handleCopy } = useDeviceViewModel();

  return (
    <ScreenShell
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colors.accentPrimary}
          colors={[colors.accentPrimary]}
          progressBackgroundColor={colors.bgSurface}
        />
      }
    >
      <SegmentedControl<DeviceSegment>
        accessibilityLabel="Device diagnostic sections"
        value={segment}
        onChange={setSegment}
        options={[
          { id: "hardware", label: "Hardware" },
          { id: "battery", label: "Battery" },
          { id: "system", label: "System" },
          { id: "sensors", label: "Sensors" },
        ]}
      />

      {segment === "hardware" ? (
        deviceResult === null ? (
          <LoadingState label="Reading device hardware" rows={4} />
        ) : deviceResult.status === "ok" ? (
          <HardwarePanel snapshot={deviceResult.data} onCopy={handleCopy} />
        ) : deviceResult.reason === "error" ? (
          <ErrorState message={deviceResult.message} onRetry={handleRefresh} />
        ) : (
          <EmptyState
            title="Hardware diagnostics unavailable"
            description={deviceResult.message}
            actionLabel="Retry"
            onAction={handleRefresh}
          />
        )
      ) : null}

      {segment === "battery" ? (
        batteryResult === null ? (
          <LoadingState label="Reading battery state" rows={3} />
        ) : batteryResult.status === "ok" ? (
          <BatteryPanel snapshot={batteryResult.data} />
        ) : batteryResult.reason === "error" ? (
          <ErrorState message={batteryResult.message} onRetry={handleRefresh} />
        ) : (
          <EmptyState
            title="Battery diagnostics unavailable"
            description={batteryResult.message}
            actionLabel="Retry"
            onAction={handleRefresh}
          />
        )
      ) : null}

      {segment === "system" ? (
        deviceResult === null ? (
          <LoadingState label="Reading Android system info" rows={4} />
        ) : deviceResult.status === "ok" ? (
          <SystemPanel snapshot={deviceResult.data} onCopy={handleCopy} />
        ) : deviceResult.reason === "error" ? (
          <ErrorState message={deviceResult.message} onRetry={handleRefresh} />
        ) : (
          <EmptyState
            title="System information unavailable"
            description={deviceResult.message}
            actionLabel="Retry"
            onAction={handleRefresh}
          />
        )
      ) : null}

      {segment === "sensors" ? (
        <EmptyState
          title="Sensor laboratory scheduled for Stage 5"
          description="Will enumerate all SensorManager sensors with 11 featured live sensors, sampling frequency, pause/resume/reset, waveform graph, and opt-in CSV recording."
        />
      ) : null}
    </ScreenShell>
  );
}
