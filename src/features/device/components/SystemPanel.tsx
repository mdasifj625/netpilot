import React, { useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { DeviceInfoCard, SectionHeader, StatusBadge, useTheme } from "../../../design-system";
import type { NativeDeviceSnapshot } from "../../../infrastructure/native/deviceDiagnostics";
import { formatEpochDate, formatUptime } from "../deviceFormatters";

interface SystemPanelProps {
  snapshot: NativeDeviceSnapshot;
  onCopy: (label: string, value: string) => void;
}

export function SystemPanel({ snapshot, onCopy }: SystemPanelProps) {
  const { colors, radius, spacing, type } = useTheme();
  const [featureQuery, setFeatureQuery] = useState("");

  const filteredFeatures = useMemo(() => {
    const q = featureQuery.trim().toLowerCase();
    if (!q) return snapshot.hardwareFeatures.slice(0, 60);
    return snapshot.hardwareFeatures.filter((f) => f.toLowerCase().includes(q)).slice(0, 60);
  }, [featureQuery, snapshot.hardwareFeatures]);

  return (
    <View style={{ gap: spacing.lg }}>
      <DeviceInfoCard
        title="Android OS & build"
        sourceNote="Reported"
        timestamp={snapshot.timestamp}
        onCopy={onCopy}
        rows={[
          { label: "Android version", value: snapshot.androidVersion },
          { label: "API level", value: snapshot.apiLevel },
          { label: "Security patch", value: snapshot.securityPatch, unavailableReason: "Not exposed" },
          { label: "Build ID", value: snapshot.buildId },
          { label: "Build display", value: snapshot.buildDisplay },
          { label: "Build type / tags", value: `${snapshot.buildType} / ${snapshot.buildTags}` },
          {
            label: "Firmware build date",
            value: formatEpochDate(snapshot.buildTimeMs),
            source: "OS build time (NOT device manufacture date)",
            unavailableReason: "Not exposed",
          },
          {
            label: "Device uptime",
            value: formatUptime(snapshot.uptimeMs),
            source: "Since last reboot",
            unavailableReason: "Not exposed",
          },
          {
            label: "Manufacture / activation date",
            value: null,
            source: "Not exposed by public Android APIs",
            unavailableReason: "Requires OEM / carrier lookup",
          },
          { label: "Bootloader", value: snapshot.bootloader },
          { label: "Baseband / radio", value: snapshot.baseband, unavailableReason: "Not exposed" },
          { label: "Kernel version", value: snapshot.kernelVersion, unavailableReason: "Not exposed" },
          { label: "Fingerprint", value: snapshot.fingerprint },
        ]}
      />

      <DeviceInfoCard
        title="Capability indicator"
        sourceNote="Read-only"
        timestamp={snapshot.timestamp}
        rows={[
          {
            label: "Root binary heuristic",
            value: snapshot.rootBinaryDetected ? "Binary path detected" : "Not detected",
            source: "Indicator only — NetPilot never requires root",
          },
          {
            label: "Declared features",
            value: `${snapshot.hardwareFeatures.length} system features`,
          },
        ]}
      />

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <SectionHeader title="Hardware & system features" meta="PackageManager.systemAvailableFeatures" />
          <StatusBadge label={`${snapshot.hardwareFeatures.length}`} tone="neutral" />
        </View>

        <TextInput
          value={featureQuery}
          onChangeText={setFeatureQuery}
          placeholder="Filter features (e.g. telephony, nfc, wifi)..."
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Filter hardware features"
          style={[
            type("monoValue"),
            {
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.control,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              minHeight: 48,
              color: colors.textPrimary,
            },
          ]}
        />

        <View
          style={{
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            borderRadius: radius.card,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 6,
          }}
        >
          {filteredFeatures.length > 0 ? (
            filteredFeatures.map((feat) => (
              <Text
                key={feat}
                style={[
                  type("captionMono"),
                  {
                    color: colors.textSecondary,
                    paddingVertical: 4,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderHairline,
                  },
                ]}
                numberOfLines={1}
              >
                {feat}
              </Text>
            ))
          ) : (
            <Text style={[type("body"), { color: colors.textMuted, paddingVertical: spacing.sm }]}>
              No matching system features.
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}
