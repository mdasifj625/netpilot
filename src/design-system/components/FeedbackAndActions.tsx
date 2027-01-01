import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { AlertCircle, ChevronRight, Copy, Inbox, ShieldAlert } from "lucide-react-native";
import { useTheme } from "../theme";
import { StatusBadge, type BadgeTone } from "./Primitives";

export interface PermissionCardProps {
  title: string;
  permissionName: string;
  rationale: string;
  actionLabel?: string;
  onGrant: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function PermissionCard({
  title,
  permissionName,
  rationale,
  actionLabel = "Grant permission",
  onGrant,
  secondaryLabel,
  onSecondary,
}: PermissionCardProps) {
  const { colors, radius, spacing, type, icon, layout } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: `${colors.statusWarning}66`,
        borderRadius: radius.card,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
        <ShieldAlert size={icon.row} color={colors.statusWarning} strokeWidth={icon.strokeWidth} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[type("captionMono"), { color: colors.textMuted }]}>{permissionName}</Text>
        </View>
      </View>

      <Text style={[type("body"), { color: colors.textSecondary }]}>{rationale}</Text>

      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <TouchableOpacity
          onPress={onGrant}
          accessibilityRole="button"
          style={{
            flex: 1,
            minHeight: layout.touchTargetMin,
            backgroundColor: colors.accentPrimary,
            borderRadius: radius.control,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: spacing.md,
          }}
        >
          <Text style={[type("bodyMedium"), { color: colors.textOnAccent }]}>{actionLabel}</Text>
        </TouchableOpacity>

        {secondaryLabel && onSecondary ? (
          <TouchableOpacity
            onPress={onSecondary}
            accessibilityRole="button"
            style={{
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.bgElevated,
              borderWidth: 1,
              borderColor: colors.borderStrong,
              borderRadius: radius.control,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: spacing.md,
            }}
          >
            <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{secondaryLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  iconNode?: React.ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, iconNode }: EmptyStateProps) {
  const { colors, radius, spacing, type, icon, layout } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.xxl,
        alignItems: "center",
        gap: spacing.sm,
      }}
    >
      {iconNode ?? <Inbox size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
      <Text style={[type("sectionTitle"), { color: colors.textPrimary, textAlign: "center" }]}>{title}</Text>
      <Text style={[type("body"), { color: colors.textSecondary, textAlign: "center", maxWidth: 320 }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          accessibilityRole="button"
          style={{
            marginTop: spacing.sm,
            minHeight: layout.touchTargetMin,
            backgroundColor: colors.bgElevated,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            borderRadius: radius.control,
            paddingHorizontal: spacing.xl,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  technicalDetail?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to read data",
  message,
  technicalDetail,
  retryLabel = "Retry",
  onRetry,
}: ErrorStateProps) {
  const { colors, radius, spacing, type, icon, layout } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: `${colors.statusDanger}66`,
        borderRadius: radius.card,
        padding: spacing.lg,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <AlertCircle size={icon.row} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
        <Text style={[type("sectionTitle"), { color: colors.textPrimary, flex: 1 }]}>{title}</Text>
      </View>

      <Text style={[type("body"), { color: colors.textSecondary }]}>{message}</Text>

      {technicalDetail ? (
        <View>
          <TouchableOpacity
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityRole="button"
            style={{ minHeight: 36, justifyContent: "center" }}
          >
            <Text style={[type("caption"), { color: colors.accentPrimary }]}>
              {expanded ? "Hide technical detail" : "Show technical detail"}
            </Text>
          </TouchableOpacity>
          {expanded ? (
            <Text
              style={[
                type("captionMono"),
                {
                  color: colors.textMuted,
                  backgroundColor: colors.bgSubtle,
                  borderRadius: radius.control,
                  padding: spacing.sm,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                },
              ]}
            >
              {technicalDetail}
            </Text>
          ) : null}
        </View>
      ) : null}

      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          accessibilityRole="button"
          style={{
            alignSelf: "flex-start",
            marginTop: spacing.xs,
            minHeight: layout.touchTargetMin,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            backgroundColor: colors.bgElevated,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{retryLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export interface LoadingStateProps {
  rows?: number;
  label?: string;
}

export function LoadingState({ rows = 3, label = "Loading diagnostics" }: LoadingStateProps) {
  const { colors, radius, spacing, type } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <Text style={[type("caption"), { color: colors.textMuted }]}>{label}</Text>
      {Array.from({ length: rows }).map((_, idx) => (
        <View
          key={idx}
          style={{
            height: idx === 0 ? 28 : 16,
            width: idx % 2 === 0 ? "72%" : "54%",
            borderRadius: radius.bar,
            backgroundColor: colors.bgElevated,
          }}
        />
      ))}
    </View>
  );
}

export interface SettingsShortcutCardProps {
  title: string;
  description: string;
  statusLabel?: string;
  statusTone?: BadgeTone;
  tierLabel?: string;
  disabled?: boolean;
  leadingIcon?: React.ReactNode;
  onPress: () => void;
}

export function SettingsShortcutCard({
  title,
  description,
  statusLabel,
  statusTone = "neutral",
  tierLabel,
  disabled = false,
  leadingIcon,
  onPress,
}: SettingsShortcutCardProps) {
  const { colors, radius, spacing, type, icon, layout } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={`${title}. ${description}${statusLabel ? `. ${statusLabel}` : ""}`}
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.lg,
        minHeight: layout.touchTargetMin + 12,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {leadingIcon ? <View style={{ alignItems: "center", justifyContent: "center" }}>{leadingIcon}</View> : null}
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" }}>
          <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{title}</Text>
          {statusLabel ? <StatusBadge label={statusLabel} tone={statusTone} /> : null}
        </View>
        <Text style={[type("caption"), { color: colors.textSecondary }]}>{description}</Text>
        {tierLabel ? <Text style={[type("captionMono"), { color: colors.textMuted }]}>{tierLabel}</Text> : null}
      </View>
      <ChevronRight size={icon.row} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
    </TouchableOpacity>
  );
}

export interface CodeBlockProps {
  code: string;
  label?: string;
  onCopy?: (code: string) => void;
}

export function CodeBlock({ code, label, onCopy }: CodeBlockProps) {
  const { colors, radius, spacing, type, icon } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.bgSubtle,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.control,
        overflow: "hidden",
      }}
    >
      {label || onCopy ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderHairline,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]}>{label ?? "Command"}</Text>
          {onCopy ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Copy ${label ?? "command"}`}
              onPress={() => onCopy(code)}
              style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, paddingHorizontal: 4 }}
            >
              <Copy size={13} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.accentPrimary, fontWeight: "600" }]}>Copy</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <Text selectable style={[type("captionMono"), { color: colors.textPrimary, padding: spacing.md }]}>
        {code}
      </Text>
    </View>
  );
}
