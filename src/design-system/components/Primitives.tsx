import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../theme";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
}

export function StatusBadge({ label, tone = "neutral", icon, accessibilityLabel }: StatusBadgeProps) {
  const { colors, radius, spacing, type } = useTheme();

  const palette =
    tone === "success"
      ? { fg: colors.statusSuccess, bg: colors.statusSuccessSoft, border: colors.statusSuccess }
      : tone === "warning"
        ? { fg: colors.statusWarning, bg: colors.statusWarningSoft, border: colors.statusWarning }
        : tone === "danger"
          ? { fg: colors.statusDanger, bg: colors.statusDangerSoft, border: colors.statusDanger }
          : tone === "accent"
            ? { fg: colors.accentPrimary, bg: colors.accentSoft, border: colors.accentPrimary }
            : { fg: colors.textSecondary, bg: colors.bgElevated, border: colors.borderHairline };

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.control,
        borderWidth: 1,
        borderColor: tone === "neutral" ? palette.border : `${palette.border}55`,
        backgroundColor: palette.bg,
      }}
    >
      {icon ?? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: palette.fg,
          }}
        />
      )}
      <Text style={[type("caption"), { color: palette.fg, fontWeight: "600" }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export interface NetworkTechnologyBadgeProps {
  tech: string;
  band?: string | null;
  active?: boolean;
}

export function NetworkTechnologyBadge({ tech, band, active = false }: NetworkTechnologyBadgeProps) {
  const { colors, radius, spacing, type } = useTheme();
  const label = band ? `${tech} · ${band}` : tech;

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Network technology ${label}`}
      style={{
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.control,
        borderWidth: 1,
        borderColor: active ? colors.accentPrimary : colors.borderStrong,
        backgroundColor: active ? colors.accentSoft : colors.bgElevated,
      }}
    >
      <Text style={[type("captionMono"), { color: active ? colors.accentPrimary : colors.textPrimary }]}>{label}</Text>
    </View>
  );
}

export interface SectionHeaderProps {
  title: string;
  meta?: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({ title, meta, actionLabel, onActionPress }: SectionHeaderProps) {
  const { colors, spacing, type, layout } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 1,
        minWidth: 0,
        minHeight: actionLabel ? layout.touchTargetMin - 12 : undefined,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexShrink: 1, minWidth: 0 }}>
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]} accessibilityRole="header">
          {title}
        </Text>
        {meta ? <Text style={[type("caption"), { color: colors.textMuted, marginTop: 2 }]}>{meta}</Text> : null}
      </View>
      {actionLabel && onActionPress ? (
        <TouchableOpacity
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{ minHeight: 36, justifyContent: "center", paddingHorizontal: spacing.xs }}
        >
          <Text style={[type("label"), { color: colors.accentPrimary }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  accessibilityLabel?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { colors, radius, spacing, type, layout } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: "row",
        backgroundColor: colors.bgSubtle,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.control,
        padding: 3,
        gap: 3,
      }}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <TouchableOpacity
            key={opt.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.id)}
            style={{
              flex: 1,
              minHeight: Math.max(40, layout.touchTargetMin - 8),
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: spacing.sm,
              borderRadius: radius.control - 2,
              backgroundColor: active ? colors.bgElevated : "transparent",
              borderWidth: active ? 1 : 0,
              borderColor: active ? colors.borderStrong : "transparent",
            }}
          >
            <Text
              style={[type("label"), { color: active ? colors.textPrimary : colors.textSecondary }]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
