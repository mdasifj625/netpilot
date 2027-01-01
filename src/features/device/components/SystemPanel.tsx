import React, { useMemo, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { SectionHeader, StatusBadge, useTheme } from "../../../design-system";
import type { NativeDeviceSnapshot } from "../../../infrastructure/native/deviceDiagnostics";
import { formatRelativeAge } from "../../../shared/result";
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

  const buildDate = formatEpochDate(snapshot.buildTimeMs);
  const uptime = formatUptime(snapshot.uptimeMs);

  const cellStyle = (borderRight: boolean) => ({
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 1,
    borderRightWidth: borderRight ? 1 : 0,
    borderColor: colors.borderHairline,
  });

  return (
    <View style={{ gap: spacing.lg }}>
      {/* Compact Android OS & build card */}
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
          <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Android OS & build</Text>
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            {`Reported · ${formatRelativeAge(snapshot.timestamp)}`}
          </Text>
        </View>

        {/* Row 1: 3-col strip (Android | API | Security patch) */}
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          {[
            { label: "Android", value: snapshot.androidVersion },
            { label: "API level", value: String(snapshot.apiLevel) },
            { label: "Security patch", value: snapshot.securityPatch ?? "Not exposed" },
          ].map((item, idx) => (
            <View key={item.label} style={{ ...cellStyle(idx < 2), flex: idx === 2 ? 1.25 : 0.85 }}>
              <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                {item.label}
              </Text>
              <Text
                style={[
                  type("monoValue"),
                  { color: item.value === "Not exposed" ? colors.textMuted : colors.textPrimary },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {item.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Row 2: Build ID | Type / tags */}
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          <TouchableOpacity onPress={() => onCopy("Build ID", snapshot.buildId)} style={cellStyle(true)}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Build ID
            </Text>
            <Text style={[type("captionMono"), { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="middle">
              {snapshot.buildId}
            </Text>
          </TouchableOpacity>
          <View style={cellStyle(false)}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Type / tags
            </Text>
            <Text style={[type("captionMono"), { color: colors.textPrimary }]} numberOfLines={1}>
              {`${snapshot.buildType} / ${snapshot.buildTags}`}
            </Text>
          </View>
        </View>

        {/* Row 3: Firmware build date | Device uptime */}
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          <View style={cellStyle(true)}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Firmware build date
            </Text>
            <Text
              style={[type("monoValue"), { color: buildDate ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
            >
              {buildDate ?? "Not exposed"}
            </Text>
          </View>
          <View style={cellStyle(false)}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Device uptime
            </Text>
            <Text
              style={[type("monoValue"), { color: uptime ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
            >
              {uptime ?? "Not exposed"}
            </Text>
          </View>
        </View>

        {/* Row 4: Bootloader | Baseband / radio */}
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          <TouchableOpacity onPress={() => onCopy("Bootloader", snapshot.bootloader)} style={cellStyle(true)}>
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Bootloader
            </Text>
            <Text style={[type("captionMono"), { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="middle">
              {snapshot.bootloader}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={!snapshot.baseband}
            onPress={() => snapshot.baseband && onCopy("Baseband", snapshot.baseband)}
            style={cellStyle(false)}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              Baseband / radio
            </Text>
            <Text
              style={[type("captionMono"), { color: snapshot.baseband ? colors.textPrimary : colors.textMuted }]}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {snapshot.baseband ?? "Not exposed"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Row 5: Build display */}
        <TouchableOpacity
          onPress={() => onCopy("Build display", snapshot.buildDisplay)}
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderHairline,
            gap: 1,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]}>Build display</Text>
          <Text style={[type("captionMono"), { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="middle">
            {snapshot.buildDisplay}
          </Text>
        </TouchableOpacity>

        {/* Row 6: Kernel version */}
        <TouchableOpacity
          disabled={!snapshot.kernelVersion}
          onPress={() => snapshot.kernelVersion && onCopy("Kernel version", snapshot.kernelVersion)}
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderHairline,
            gap: 1,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]}>Kernel version</Text>
          <Text
            style={[type("captionMono"), { color: snapshot.kernelVersion ? colors.textPrimary : colors.textMuted }]}
            numberOfLines={2}
          >
            {snapshot.kernelVersion ?? "Not exposed"}
          </Text>
        </TouchableOpacity>

        {/* Row 7: Fingerprint */}
        <TouchableOpacity
          onPress={() => onCopy("Fingerprint", snapshot.fingerprint)}
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderHairline,
            gap: 1,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]}>Fingerprint</Text>
          <Text style={[type("captionMono"), { color: colors.textSecondary }]} numberOfLines={2}>
            {snapshot.fingerprint}
          </Text>
        </TouchableOpacity>

        {/* Row 8: Honest disclaimer */}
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
          <Text style={[type("caption"), { color: colors.textMuted }]}>Manufacture / activation date</Text>
          <Text style={[type("caption"), { color: colors.textSecondary, flexShrink: 1 }]} numberOfLines={1}>
            Requires OEM / carrier lookup
          </Text>
        </View>
      </View>

      {/* Compact Capability Indicator Strip */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          flexDirection: "row",
          overflow: "hidden",
        }}
      >
        <View style={cellStyle(true)}>
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Root binary heuristic
          </Text>
          <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
            {snapshot.rootBinaryDetected ? "Binary path detected" : "Not detected"}
          </Text>
        </View>
        <View style={cellStyle(false)}>
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            Declared features
          </Text>
          <Text style={[type("monoValue"), { color: colors.textPrimary }]} numberOfLines={1}>
            {`${snapshot.hardwareFeatures.length} system features`}
          </Text>
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <SectionHeader title="Hardware & system features" meta="PackageManager.systemAvailableFeatures" />
          <View style={{ flexShrink: 0 }}>
            <StatusBadge label={`${snapshot.hardwareFeatures.length}`} tone="neutral" />
          </View>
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
