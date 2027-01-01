import React, { useState } from "react";
import { View } from "react-native";
import * as Device from "expo-device";
import { DeviceInfoCard, EmptyState, ScreenShell, SectionHeader, SegmentedControl } from "../../design-system";

type DeviceSegment = "hardware" | "battery" | "system" | "sensors";

export default function DeviceScreen() {
  const [segment, setSegment] = useState<DeviceSegment>("hardware");
  const [capturedAt] = useState<number>(() => Date.now());
  const totalRamGb = Device.totalMemory ? `${(Device.totalMemory / 1024 / 1024 / 1024).toFixed(2)} GB` : null;

  return (
    <ScreenShell>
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
        <View style={{ gap: spacingSafe() }}>
          <SectionHeader
            title="Hardware inventory"
            meta="Full SoC, display, Camera2 & codec module arrives in Stage 2"
          />
          <DeviceInfoCard
            title="Device summary"
            sourceNote="Reported"
            timestamp={capturedAt}
            rows={[
              { label: "Manufacturer", value: Device.manufacturer },
              { label: "Brand", value: Device.brand },
              { label: "Model", value: Device.modelName },
              { label: "Design / codename", value: Device.designName },
              { label: "Total RAM", value: totalRamGb },
              { label: "Device class", value: Device.isDevice ? "Physical hardware" : "Emulator / virtual" },
              { label: "Available RAM / storage", value: null, unavailableReason: "Stage 2 TurboModule" },
              { label: "CPU clusters / GPU", value: null, unavailableReason: "Stage 2 TurboModule" },
            ]}
          />
        </View>
      ) : null}

      {segment === "battery" ? (
        <EmptyState
          title="Battery diagnostics scheduled for Stage 2"
          description="Will read real BatteryManager and ACTION_BATTERY_CHANGED values (level, current, voltage, power, temperature, technology, health). Capacity estimates will be clearly marked as estimates."
        />
      ) : null}

      {segment === "system" ? (
        <DeviceInfoCard
          title="Android OS summary"
          sourceNote="Reported"
          timestamp={capturedAt}
          rows={[
            { label: "OS name", value: Device.osName },
            { label: "OS version", value: Device.osVersion },
            { label: "API level", value: Device.platformApiLevel },
            { label: "Build ID", value: Device.osBuildId },
            { label: "Internal build ID", value: Device.osInternalBuildId },
            { label: "Security patch / kernel", value: null, unavailableReason: "Stage 2 TurboModule" },
          ]}
        />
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

function spacingSafe(): number {
  return 16;
}
