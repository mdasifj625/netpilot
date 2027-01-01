import React, { useMemo, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Copy } from "lucide-react-native";
import { CodeBlock, ScreenShell, SectionHeader, StatusBadge, useTheme } from "../design-system";
import { DEV_TOOLS, type DevToolCategory, type DevToolSpec } from "../features/dev-tools/toolsEngine";
import { copyToClipboard } from "../../modules/network-intent";

const CATEGORIES: ("All" | DevToolCategory)[] = ["All", "Network", "Encoding", "Data", "Text & Time"];

export default function DevToolsScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const [category, setCategory] = useState<"All" | DevToolCategory>("All");
  const [activeTool, setActiveTool] = useState<DevToolSpec>(DEV_TOOLS[0]);
  const [input, setInput] = useState("");
  const [secondary, setSecondary] = useState("");
  const [output, setOutput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const visibleTools = useMemo(
    () => (category === "All" ? DEV_TOOLS : DEV_TOOLS.filter((t) => t.category === category)),
    [category]
  );

  const handleSelectTool = (tool: DevToolSpec) => {
    setActiveTool(tool);
    setInput("");
    setSecondary("");
    setOutput("");
    setError(null);
    setCopied(false);
  };

  const handleRun = () => {
    try {
      setError(null);
      setCopied(false);
      const res = activeTool.run(input, secondary);
      setOutput(res);
    } catch (e) {
      setOutput("");
      setError(e instanceof Error ? e.message : "Failed to run tool.");
    }
  };

  const handleCopyOutput = () => {
    if (!output) return;
    if (copyToClipboard(output)) {
      setCopied(true);
    }
  };

  const inputStyle = [
    type("captionMono"),
    {
      backgroundColor: colors.bgCanvas,
      borderWidth: 1,
      borderColor: colors.borderHairline,
      borderRadius: radius.control,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      minHeight: 72,
      textAlignVertical: "top" as const,
      color: colors.textPrimary,
    },
  ];

  return (
    <ScreenShell>
      {/* Active Tool Runner */}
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
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <Text style={[type("sectionTitle"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
            {activeTool.title}
          </Text>
          <View style={{ flexShrink: 0 }}>
            <StatusBadge label={activeTool.category} tone="accent" />
          </View>
        </View>

        {activeTool.note ? (
          <View
            style={{
              backgroundColor: colors.statusWarningSoft,
              borderWidth: 1,
              borderColor: colors.statusWarning,
              borderRadius: radius.control,
              padding: spacing.sm,
            }}
          >
            <Text style={[type("caption"), { color: colors.statusWarning }]}>{activeTool.note}</Text>
          </View>
        ) : null}

        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={activeTool.placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />

        {activeTool.secondaryPlaceholder ? (
          <TextInput
            value={secondary}
            onChangeText={setSecondary}
            placeholder={activeTool.secondaryPlaceholder}
            placeholderTextColor={colors.textMuted}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            style={inputStyle}
          />
        ) : null}

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TouchableOpacity
            onPress={handleRun}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: layout.touchTargetMin - 4,
              backgroundColor: colors.accentPrimary,
              borderRadius: radius.control,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type("label"), { color: colors.textOnAccent }]}>Run locally</Text>
          </TouchableOpacity>
          {output ? (
            <TouchableOpacity
              onPress={handleCopyOutput}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                paddingHorizontal: spacing.md,
                minHeight: layout.touchTargetMin - 4,
                backgroundColor: colors.bgCanvas,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
              }}
            >
              <Copy size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("label"), { color: colors.textPrimary }]}>{copied ? "Copied" : "Copy"}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {error ? <Text style={[type("caption"), { color: colors.statusDanger }]}>{error}</Text> : null}
        {output ? <CodeBlock code={output} /> : null}
      </View>

      {/* Category Filter */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2 }}>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              accessibilityRole="button"
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 2,
                borderRadius: radius.pill,
                borderWidth: 1,
                backgroundColor: active ? colors.accentSoft : colors.bgSurface,
                borderColor: active ? colors.accentPrimary : colors.borderHairline,
              }}
            >
              <Text style={[type("caption"), { color: active ? colors.accentPrimary : colors.textSecondary }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 20 Tools Catalog */}
      <SectionHeader title={`Developer toolbox (${visibleTools.length} of ${DEV_TOOLS.length})`} meta="100% offline" />
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        {visibleTools.map((tool, idx) => {
          const isSelected = activeTool.id === tool.id;
          return (
            <TouchableOpacity
              key={tool.id}
              onPress={() => handleSelectTool(tool)}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm + 2,
                backgroundColor: isSelected ? colors.accentSoft : "transparent",
                borderBottomWidth: idx < visibleTools.length - 1 ? 1 : 0,
                borderBottomColor: colors.borderHairline,
              }}
            >
              <Text
                style={[
                  type("bodyMedium"),
                  { color: isSelected ? colors.accentPrimary : colors.textPrimary, flexShrink: 1 },
                ]}
                numberOfLines={1}
              >
                {tool.title}
              </Text>
              <View style={{ flexShrink: 0 }}>
                <StatusBadge label={tool.category} tone={isSelected ? "accent" : "neutral"} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenShell>
  );
}
