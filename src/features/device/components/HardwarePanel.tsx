import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { DataTable, EmptyState, SectionHeader, StatusBadge, useTheme } from "../../../design-system";
import type { NativeDeviceSnapshot } from "../../../infrastructure/native/deviceDiagnostics";
import { formatRelativeAge } from "../../../shared/result";
import { computeUsageRatio, formatCpuFreq, formatStorageGb, getThermalTone } from "../deviceFormatters";

interface HardwarePanelProps {
  snapshot: NativeDeviceSnapshot;
  onCopy: (label: string, value: string) => void;
}

interface ResourceMeterProps {
  label: string;
  totalBytes: number | null;
  availBytes: number | null;
  decimals: number;
  timestamp: number;
}

function ResourceMeter({ label, totalBytes, availBytes, decimals, timestamp }: ResourceMeterProps) {
  const { colors, radius, spacing, type } = useTheme();
  const usage = computeUsageRatio(totalBytes, availBytes);
  const freeNum =
    availBytes !== null && Number.isFinite(availBytes) && availBytes >= 0
      ? (availBytes / (1024 * 1024 * 1024)).toFixed(decimals)
      : null;
  const freeStr = formatStorageGb(availBytes, decimals);
  const totalStr = formatStorageGb(totalBytes, decimals);
  const usedStr = usage ? formatStorageGb(usage.usedBytes, decimals) : null;

  const pct = usage?.usedPercent ?? 0;
  const barColor = pct >= 92 ? colors.statusDanger : pct >= 80 ? colors.statusWarning : colors.accentPrimary;
  const pctColor = pct >= 92 ? colors.statusDanger : pct >= 80 ? colors.statusWarning : colors.textSecondary;

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${freeStr ?? "unavailable"} free${totalStr ? ` of ${totalStr}` : ""}${usedStr ? `, ${usedStr} used (${pct}%)` : ""}`}
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.md,
        gap: spacing.xs,
      }}
    >
      <Text style={[type("label"), { color: colors.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>

      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, minWidth: 0 }}>
        <Text
          style={[type("metricCard"), { color: freeNum ? colors.textPrimary : colors.textMuted, flexShrink: 1 }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {freeNum ?? "—"}
        </Text>
        {freeNum ? (
          <Text style={[type("caption"), { color: colors.textMuted, flexShrink: 0 }]} numberOfLines={1}>
            GB free
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: 2 }}>
        <View
          style={{
            flex: 1,
            height: 4,
            borderRadius: radius.bar,
            backgroundColor: colors.bgElevated,
            overflow: "hidden",
          }}
        >
          {usage ? (
            <View
              style={{
                height: "100%",
                width: `${pct}%`,
                borderRadius: radius.bar,
                backgroundColor: barColor,
              }}
            />
          ) : null}
        </View>
        <Text style={[type("captionMono"), { color: pctColor, fontWeight: "600" }]}>{usage ? `${pct}%` : "—"}</Text>
      </View>

      <Text
        style={[type("caption"), { color: colors.textSecondary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {usedStr && totalStr ? `${usedStr} / ${totalStr} used` : "Unavailable"}
      </Text>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 2,
          paddingTop: spacing.xs,
          borderTopWidth: 1,
          borderTopColor: colors.borderHairline,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
          {formatRelativeAge(timestamp)}
        </Text>
        <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
          Reported
        </Text>
      </View>
    </View>
  );
}

function CompactPlatformCard({
  snapshot,
  onCopy,
}: {
  snapshot: NativeDeviceSnapshot;
  onCopy: (label: string, value: string) => void;
}) {
  const { colors, radius, spacing, type } = useTheme();

  const rows: {
    left: { label: string; value: string | null; unavailable?: string; mono?: boolean };
    right: { label: string; value: string | null; unavailable?: string; mono?: boolean };
  }[] = [
    {
      left: { label: "Manufacturer", value: snapshot.manufacturer },
      right: { label: "Brand", value: snapshot.brand },
    },
    {
      left: { label: "Model", value: snapshot.model, mono: true },
      right: { label: "Device codename", value: snapshot.device, mono: true },
    },
    {
      left: { label: "Product", value: snapshot.product, mono: true },
      right: { label: "Hardware / Board", value: `${snapshot.hardware} / ${snapshot.board}`, mono: true },
    },
    {
      left: { label: "SoC manufacturer", value: snapshot.socManufacturer, unavailable: "API 31+ / OEM" },
      right: { label: "SoC model", value: snapshot.socModel, unavailable: "API 31+ / OEM", mono: true },
    },
  ];

  const renderCell = (
    item: { label: string; value: string | null; unavailable?: string; mono?: boolean },
    borderRight: boolean
  ) => {
    const hasValue = Boolean(item.value);
    const display = item.value ?? item.unavailable ?? "Unavailable";
    return (
      <TouchableOpacity
        disabled={!hasValue}
        activeOpacity={0.7}
        onPress={() => item.value && onCopy(item.label, item.value)}
        accessibilityRole={hasValue ? "button" : "text"}
        accessibilityLabel={`${item.label}: ${display}`}
        style={{
          flex: 1,
          minWidth: 0,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          gap: 1,
          borderRightWidth: borderRight ? 1 : 0,
          borderColor: colors.borderHairline,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
          {item.label}
        </Text>
        <Text
          style={[
            type(item.mono && hasValue ? "monoValue" : "bodyMedium"),
            { color: hasValue ? colors.textPrimary : colors.textMuted },
          ]}
          numberOfLines={1}
          ellipsizeMode="middle"
        >
          {display}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
        }}
      >
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Platform & SoC</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
          {`Reported · ${formatRelativeAge(snapshot.timestamp)}`}
        </Text>
      </View>

      {rows.map((row, idx) => (
        <View
          key={row.left.label}
          style={{
            flexDirection: "row",
            borderBottomWidth: idx < rows.length - 1 ? 1 : 0,
            borderBottomColor: colors.borderHairline,
          }}
        >
          {renderCell(row.left, true)}
          {renderCell(row.right, false)}
        </View>
      ))}
    </View>
  );
}

function CompactProcessorCard({
  snapshot,
  onCopy,
}: {
  snapshot: NativeDeviceSnapshot;
  onCopy: (label: string, value: string) => void;
}) {
  const { colors, radius, spacing, type } = useTheme();
  const abis = snapshot.supportedAbis.join(", ");
  const lowMemLabel = snapshot.lowMemory === null ? "—" : snapshot.lowMemory ? "Yes" : "No";

  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
        }}
      >
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Processor summary</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
          {`Reported · ${formatRelativeAge(snapshot.timestamp)}`}
        </Text>
      </View>

      {/* Row 1: Architecture | ABIs */}
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
        <TouchableOpacity
          disabled={!snapshot.cpuArch}
          onPress={() => snapshot.cpuArch && onCopy("Architecture", snapshot.cpuArch)}
          style={{
            flex: 0.9,
            minWidth: 0,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 1,
            borderRightWidth: 1,
            borderColor: colors.borderHairline,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Architecture
          </Text>
          <Text
            style={[type("monoValue"), { color: snapshot.cpuArch ? colors.textPrimary : colors.textMuted }]}
            numberOfLines={1}
          >
            {snapshot.cpuArch ?? "Not exposed"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          disabled={!abis}
          onPress={() => abis && onCopy("Supported ABIs", abis)}
          style={{
            flex: 1.3,
            minWidth: 0,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 1,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Supported ABIs
          </Text>
          <Text
            style={[type("captionMono"), { color: abis ? colors.textPrimary : colors.textMuted }]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {abis || "Unavailable"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Row 2: 3-column strip (RAM | Storage | Low-mem) */}
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
        {[
          { label: "Total RAM", value: formatStorageGb(snapshot.totalRamBytes, 2) ?? "—" },
          { label: "Storage", value: formatStorageGb(snapshot.storageTotalBytes, 1) ?? "—" },
          { label: "Low-mem", value: lowMemLabel },
        ].map((item, idx) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              minWidth: 0,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: 1,
              borderRightWidth: idx < 2 ? 1 : 0,
              borderColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              {item.label}
            </Text>
            <Text
              style={[type("monoValue"), { color: item.value === "—" ? colors.textMuted : colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Row 3: Honest CPU % note */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted }]}>Real-time CPU %</Text>
        <Text style={[type("caption"), { color: colors.textSecondary, flexShrink: 1 }]} numberOfLines={1}>
          Restricted by Android SELinux
        </Text>
      </View>
    </View>
  );
}

function CompactDisplayCard({ snapshot }: { snapshot: NativeDeviceSnapshot }) {
  const { colors, radius, spacing, type } = useTheme();
  const rates =
    snapshot.supportedRefreshRatesHz.length > 0
      ? snapshot.supportedRefreshRatesHz.map((r) => `${r.toFixed(0)} Hz`).join(", ")
      : "Unavailable";
  const hdr = snapshot.hdrTypes.length > 0 ? snapshot.hdrTypes.join(", ") : "None reported";

  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
        }}
      >
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Display</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
          {`Reported · ${formatRelativeAge(snapshot.timestamp)}`}
        </Text>
      </View>

      {/* Row 1: 3-column metrics strip */}
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
        {[
          { label: "Resolution", value: `${snapshot.displayWidthPx}×${snapshot.displayHeightPx}` },
          { label: "Density", value: `${snapshot.displayDensityDpi} dpi` },
          { label: "Refresh", value: `${snapshot.refreshRateHz.toFixed(1)} Hz` },
        ].map((item, idx) => (
          <View
            key={item.label}
            style={{
              flex: idx === 0 ? 1.25 : 1,
              minWidth: 0,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: 1,
              borderRightWidth: idx < 2 ? 1 : 0,
              borderColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={[type("monoValue"), { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Row 2: Supported rates | Widevine DRM */}
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
        <View
          style={{
            flex: 1.3,
            minWidth: 0,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 1,
            borderRightWidth: 1,
            borderColor: colors.borderHairline,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Supported rates
          </Text>
          <Text style={[type("captionMono"), { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
            {rates}
          </Text>
        </View>
        <View
          style={{
            flex: 0.9,
            minWidth: 0,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 1,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Widevine DRM
          </Text>
          <Text
            style={[type("monoValue"), { color: snapshot.widevineLevel ? colors.textPrimary : colors.textMuted }]}
            numberOfLines={1}
          >
            {snapshot.widevineLevel ?? "Unavailable"}
          </Text>
        </View>
      </View>

      {/* Row 3: HDR capabilities + scale factor */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted, flexShrink: 1 }]} numberOfLines={1}>
          {`HDR: ${hdr}`}
        </Text>
        <Text style={[type("captionMono"), { color: colors.textSecondary, flexShrink: 0 }]}>
          {`${snapshot.displayDensity.toFixed(2)}× scale`}
        </Text>
      </View>
    </View>
  );
}

export function HardwarePanel({ snapshot, onCopy }: HardwarePanelProps) {
  const { colors, spacing, type } = useTheme();

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <ResourceMeter
          label="RAM"
          totalBytes={snapshot.totalRamBytes}
          availBytes={snapshot.availRamBytes}
          decimals={2}
          timestamp={snapshot.timestamp}
        />
        <ResourceMeter
          label="Storage"
          totalBytes={snapshot.storageTotalBytes}
          availBytes={snapshot.storageAvailBytes}
          decimals={1}
          timestamp={snapshot.timestamp}
        />
      </View>

      <CompactPlatformCard snapshot={snapshot} onCopy={onCopy} />

      <View style={{ gap: spacing.sm }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
          }}
        >
          <SectionHeader title="CPU & thermal status" meta={`${snapshot.cpuCores} logical cores`} />
          <View style={{ flexShrink: 0 }}>
            <StatusBadge
              label={snapshot.thermalStatus ?? "API 29+ only"}
              tone={getThermalTone(snapshot.thermalStatus)}
            />
          </View>
        </View>

        <CompactProcessorCard snapshot={snapshot} onCopy={onCopy} />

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

      <CompactDisplayCard snapshot={snapshot} />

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
