import React from "react";
import { Text, View } from "react-native";
import {
  DataTable,
  DeviceInfoCard,
  EmptyState,
  MetricCard,
  SectionHeader,
  StatusBadge,
  useTheme,
} from "../../../design-system";
import type { NativeDeviceSnapshot } from "../../../infrastructure/native/deviceDiagnostics";
import { computeUsageRatio, formatCpuFreq, formatStorageGb, getThermalTone } from "../deviceFormatters";

interface HardwarePanelProps {
  snapshot: NativeDeviceSnapshot;
  onCopy: (label: string, value: string) => void;
}

export function HardwarePanel({ snapshot, onCopy }: HardwarePanelProps) {
  const { colors, spacing, type } = useTheme();
  const ramUsage = computeUsageRatio(snapshot.totalRamBytes, snapshot.availRamBytes);
  const storageUsage = computeUsageRatio(snapshot.storageTotalBytes, snapshot.storageAvailBytes);

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Available RAM"
            value={snapshot.availRamBytes !== null ? (snapshot.availRamBytes / 1024 / 1024 / 1024).toFixed(2) : null}
            unit="GB"
            source="reported"
            timestamp={snapshot.timestamp}
            available={snapshot.availRamBytes !== null}
            statusLabel={ramUsage ? `${ramUsage.usedPercent}% used` : undefined}
            statusTone={ramUsage && ramUsage.usedPercent >= 90 ? "warning" : "neutral"}
          />
        </View>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Free storage"
            value={
              snapshot.storageAvailBytes !== null ? (snapshot.storageAvailBytes / 1024 / 1024 / 1024).toFixed(1) : null
            }
            unit="GB"
            source="reported"
            timestamp={snapshot.timestamp}
            available={snapshot.storageAvailBytes !== null}
            statusLabel={storageUsage ? `${storageUsage.usedPercent}% used` : undefined}
            statusTone={storageUsage && storageUsage.usedPercent >= 90 ? "warning" : "neutral"}
          />
        </View>
      </View>

      <DeviceInfoCard
        title="Platform & SoC"
        sourceNote="Reported"
        timestamp={snapshot.timestamp}
        onCopy={onCopy}
        rows={[
          { label: "Manufacturer", value: snapshot.manufacturer },
          { label: "Brand", value: snapshot.brand },
          { label: "Model", value: snapshot.model },
          { label: "Device codename", value: snapshot.device },
          { label: "Product", value: snapshot.product },
          { label: "SoC manufacturer", value: snapshot.socManufacturer, unavailableReason: "Requires API 31+ / OEM" },
          { label: "SoC model", value: snapshot.socModel, unavailableReason: "Requires API 31+ / OEM" },
          { label: "Hardware / Board", value: `${snapshot.hardware} / ${snapshot.board}` },
        ]}
      />

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <SectionHeader title="CPU & thermal status" meta={`${snapshot.cpuCores} logical cores`} />
          <StatusBadge label={snapshot.thermalStatus ?? "API 29+ only"} tone={getThermalTone(snapshot.thermalStatus)} />
        </View>

        <DeviceInfoCard
          title="Processor summary"
          sourceNote="Reported"
          timestamp={snapshot.timestamp}
          onCopy={onCopy}
          rows={[
            { label: "Architecture", value: snapshot.cpuArch, unavailableReason: "Not exposed" },
            { label: "Supported ABIs", value: snapshot.supportedAbis.join(", ") },
            { label: "Total RAM", value: formatStorageGb(snapshot.totalRamBytes, 2) },
            { label: "Low-memory flag", value: snapshot.lowMemory === null ? null : snapshot.lowMemory ? "Yes" : "No" },
            { label: "Internal storage", value: formatStorageGb(snapshot.storageTotalBytes, 1) },
            {
              label: "Real-time CPU %",
              value: null,
              unavailableReason: "Restricted by Android SELinux",
            },
          ]}
        />

        {snapshot.cpuFrequencies.length > 0 ? (
          <DataTable
            rows={snapshot.cpuFrequencies}
            keyExtractor={(row) => `core-${row.core}`}
            columns={[
              { key: "core", title: "Core", flex: 0.6, mono: true, render: (r) => `#${r.core}` },
              {
                key: "cur",
                title: "Current freq",
                flex: 1,
                mono: true,
                align: "right",
                render: (r) => formatCpuFreq(r.currentKhz),
              },
              {
                key: "max",
                title: "Max freq",
                flex: 1,
                mono: true,
                align: "right",
                render: (r) => formatCpuFreq(r.maxKhz),
              },
            ]}
          />
        ) : null}

        <Text style={[type("caption"), { color: colors.textMuted }]}>
          Real-time CPU utilization is not promised because modern Android restricts /proc/stat access to privileged
          processes.
        </Text>
      </View>

      <DeviceInfoCard
        title="Display"
        sourceNote="Reported"
        timestamp={snapshot.timestamp}
        rows={[
          { label: "Resolution", value: `${snapshot.displayWidthPx} × ${snapshot.displayHeightPx} px` },
          { label: "Density", value: `${snapshot.displayDensityDpi} dpi (${snapshot.displayDensity.toFixed(2)}×)` },
          { label: "Active refresh rate", value: `${snapshot.refreshRateHz.toFixed(1)} Hz` },
          {
            label: "Supported refresh rates",
            value:
              snapshot.supportedRefreshRatesHz.length > 0
                ? snapshot.supportedRefreshRatesHz.map((r) => `${r.toFixed(0)} Hz`).join(", ")
                : null,
          },
          {
            label: "HDR capabilities",
            value: snapshot.hdrTypes.length > 0 ? snapshot.hdrTypes.join(", ") : null,
            unavailableReason: "None reported",
          },
          {
            label: "Widevine DRM level",
            value: snapshot.widevineLevel,
            unavailableReason: "Unavailable",
          },
        ]}
      />

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Camera2 lenses" meta="Characteristics only — no camera permission required" />
        {snapshot.cameras.length > 0 ? (
          <DataTable
            rows={snapshot.cameras}
            keyExtractor={(c) => `cam-${c.id}`}
            columns={[
              { key: "id", title: "ID", flex: 0.45, mono: true, render: (c) => c.id },
              { key: "facing", title: "Facing", flex: 0.7, render: (c) => c.facing },
              { key: "level", title: "API level", flex: 0.9, render: (c) => c.hardwareLevel },
              {
                key: "focal",
                title: "Focal (mm)",
                flex: 1,
                mono: true,
                align: "right",
                render: (c) =>
                  c.focalLengthsMm.length > 0 ? c.focalLengthsMm.map((f) => f.toFixed(1)).join("/") : "—",
              },
            ]}
          />
        ) : (
          <EmptyState title="No cameras reported" description="CameraManager returned no camera IDs on this device." />
        )}
      </View>
    </View>
  );
}
