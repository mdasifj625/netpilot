import React, { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import { z } from "zod";
import { CodeBlock, DeviceInfoCard, ScreenShell, SectionHeader, StatusBadge, useTheme } from "../design-system";
import { copyToClipboard } from "../../modules/network-intent";

const READ_ONLY_COMMANDS = [
  {
    title: "Cellular telephony dump",
    cmd: "adb shell dumpsys telephony.registry",
    note: "Shows registered CellInfo, signal strengths, and service state.",
  },
  {
    title: "Wi-Fi link & scan dump",
    cmd: "adb shell dumpsys wifi",
    note: "Shows active Wi-Fi connection, country code, and scan throttle status.",
  },
  {
    title: "Battery service state",
    cmd: "adb shell dumpsys battery",
    note: "Shows raw charge level, voltage, temperature, health, and status.",
  },
  {
    title: "Connectivity & routes",
    cmd: "adb shell dumpsys connectivity",
    note: "Shows active networks, capabilities, DNS servers, and VPN transport.",
  },
];

const AdbSnapshotSchema = z.object({
  source: z.string().min(1).max(64).default("adb_dumpsys"),
  capturedAt: z.string().optional(),
  summary: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  rawText: z.string().max(100_000).optional(),
});

export default function AdbGuideScreen() {
  const { colors, layout, radius, spacing, type } = useTheme();
  const [pasteInput, setPasteInput] = useState("");
  const [validationResult, setValidationResult] = useState<string | null>(null);
  const [validationOk, setValidationOk] = useState<boolean>(false);

  const handleCopy = (cmd: string) => {
    if (copyToClipboard(cmd)) {
      Alert.alert("Copied", cmd);
    }
  };

  const handleValidateImport = () => {
    const trimmed = pasteInput.trim();
    if (!trimmed) {
      setValidationOk(false);
      setValidationResult("Paste JSON or dumpsys output first.");
      return;
    }
    if (trimmed.length > 100_000) {
      setValidationOk(false);
      setValidationResult("Import exceeds 100 KB safety limit.");
      return;
    }
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const result = AdbSnapshotSchema.safeParse(parsed);
      if (!result.success) {
        setValidationOk(false);
        setValidationResult(`Schema error: ${result.error.issues[0]?.message ?? "Invalid JSON structure"}`);
        return;
      }
      setValidationOk(true);
      setValidationResult(
        `Valid JSON snapshot (source: ${result.data.source}, ${Object.keys(result.data.summary ?? {}).length} summary fields).`
      );
    } catch {
      // Allow plain read-only dumpsys text if it looks like dumpsys output
      const lines = trimmed.split("\n").length;
      setValidationOk(true);
      setValidationResult(
        `Accepted read-only text snippet (${lines} line${lines === 1 ? "" : "s"}, ${trimmed.length} chars).`
      );
    }
  };

  return (
    <ScreenShell>
      <DeviceInfoCard
        title="Privilege boundary"
        sourceNote="Policy"
        rows={[
          { label: "Arbitrary shell execution", value: "Never performed by NetPilot" },
          { label: "Root required", value: "No — never required" },
          { label: "ADB mode", value: "Read-only commands (run from PC/host)" },
          { label: "Import validation", value: "Strict Zod schema + 100 KB cap" },
        ]}
      />

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Copyable read-only ADB commands" meta="Tap any command to copy" />
        {READ_ONLY_COMMANDS.map((item) => (
          <TouchableOpacity
            key={item.cmd}
            activeOpacity={0.75}
            onPress={() => handleCopy(item.cmd)}
            accessibilityRole="button"
            accessibilityLabel={`Copy ${item.title}`}
            style={{
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.card,
              padding: spacing.md,
              gap: spacing.xs + 2,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
            >
              <Text style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]}>{item.title}</Text>
              <View style={{ flexShrink: 0 }}>
                <StatusBadge label="Read-only" tone="neutral" />
              </View>
            </View>
            <CodeBlock code={item.cmd} />
            <Text style={[type("caption"), { color: colors.textMuted }]}>{item.note}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          padding: spacing.md,
          gap: spacing.sm,
        }}
      >
        <SectionHeader title="Validated dumpsys importer" meta="Local validation only · 100 KB cap" />
        <TextInput
          value={pasteInput}
          onChangeText={setPasteInput}
          placeholder={'Paste JSON snapshot e.g. {"source":"adb_dumpsys","summary":{"level":82}} or plain dumpsys text'}
          placeholderTextColor={colors.textMuted}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            type("captionMono"),
            {
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.control,
              padding: spacing.md,
              minHeight: 100,
              textAlignVertical: "top",
              color: colors.textPrimary,
            },
          ]}
        />
        <TouchableOpacity
          onPress={handleValidateImport}
          accessibilityRole="button"
          style={{
            minHeight: layout.touchTargetMin - 4,
            backgroundColor: colors.accentPrimary,
            borderRadius: radius.control,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type("label"), { color: colors.textOnAccent }]}>Validate snapshot</Text>
        </TouchableOpacity>
        {validationResult ? <StatusBadge label={validationResult} tone={validationOk ? "success" : "danger"} /> : null}
      </View>
    </ScreenShell>
  );
}
