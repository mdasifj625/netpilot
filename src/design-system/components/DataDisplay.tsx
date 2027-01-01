import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Copy } from "lucide-react-native";
import { formatRelativeAge, type MetricSource } from "../../shared/result";
import { useTheme } from "../theme";
import { type BadgeTone, StatusBadge } from "./Primitives";

const SOURCE_LABELS: Record<MetricSource, string> = {
  native_api: "Native API",
  reported: "Reported",
  derived: "Derived",
  estimated: "Estimate",
  imported: "Imported",
  cached: "Cached",
};

export interface MetricCardProps {
  label: string;
  value: string | number | null | undefined;
  unit?: string;
  source?: MetricSource;
  timestamp?: number | null;
  available?: boolean;
  stale?: boolean;
  unavailableReason?: string;
  statusLabel?: string;
  statusTone?: BadgeTone;
  onPress?: () => void;
  hero?: boolean;
}

export function MetricCard({
  label,
  value,
  unit,
  source = "native_api",
  timestamp,
  available = value !== null && value !== undefined && value !== "",
  stale = false,
  unavailableReason,
  statusLabel,
  statusTone = "neutral",
  onPress,
  hero = false,
}: MetricCardProps) {
  const { colors, radius, spacing, type } = useTheme();
  const displayValue = available && value !== null && value !== undefined ? String(value) : "—";
  const ageText = timestamp ? formatRelativeAge(timestamp) : "No sample";
  const availabilityLabel = !available ? unavailableReason || "Unavailable" : stale ? `Stale · ${ageText}` : ageText;

  const content = (
    <View
      accessible
      accessibilityLabel={`${label}, ${available ? `${displayValue} ${unit ?? ""}` : "unavailable"}, ${availabilityLabel}, source ${SOURCE_LABELS[source]}`}
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: stale ? `${colors.statusWarning}66` : colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.lg,
        gap: spacing.xs,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: spacing.sm,
          rowGap: spacing.xs,
        }}
      >
        <Text style={[type("label"), { color: colors.textSecondary, flexShrink: 1, minWidth: 72 }]} numberOfLines={1}>
          {label}
        </Text>
        {statusLabel ? (
          <View style={{ flexShrink: 0 }}>
            <StatusBadge label={statusLabel} tone={statusTone} />
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: 2 }}>
        <Text
          style={[
            type(hero ? "metricHero" : "metricCard"),
            { color: available ? colors.textPrimary : colors.textMuted },
          ]}
          numberOfLines={1}
        >
          {displayValue}
        </Text>
        {available && unit ? (
          <Text style={[type("label"), { color: colors.textSecondary }]} numberOfLines={1}>
            {unit}
          </Text>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
          marginTop: spacing.xs,
          paddingTop: spacing.xs,
          borderTopWidth: 1,
          borderTopColor: colors.borderHairline,
        }}
      >
        <Text style={[type("caption"), { color: stale ? colors.statusWarning : colors.textMuted }]} numberOfLines={1}>
          {availabilityLabel}
        </Text>
        <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
          {SOURCE_LABELS[source]}
        </Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.75} onPress={onPress} accessibilityRole="button">
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

export interface KeyValueRowProps {
  label: string;
  value: string | number | null | undefined;
  mono?: boolean;
  source?: string;
  unavailableReason?: string;
  onCopy?: (label: string, value: string) => void;
  isLast?: boolean;
}

export function KeyValueRow({
  label,
  value,
  mono = true,
  source,
  unavailableReason,
  onCopy,
  isLast = false,
}: KeyValueRowProps) {
  const { colors, spacing, type, icon } = useTheme();
  const hasValue = value !== null && value !== undefined && String(value).trim().length > 0;
  const display = hasValue ? String(value) : (unavailableReason ?? "Unavailable");

  const row = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 44,
        paddingVertical: spacing.sm,
        gap: spacing.md,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.borderHairline,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <Text style={[type("label"), { color: colors.textSecondary }]}>{label}</Text>
        {source ? <Text style={[type("caption"), { color: colors.textMuted, marginTop: 1 }]}>{source}</Text> : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs, maxWidth: "62%" }}>
        <Text
          style={[
            type(mono ? "monoValue" : "body"),
            { color: hasValue ? colors.textPrimary : colors.textMuted, textAlign: "right" },
          ]}
          numberOfLines={2}
        >
          {display}
        </Text>
        {hasValue && onCopy ? (
          <Copy size={icon.inline - 3} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
        ) : null}
      </View>
    </View>
  );

  if (hasValue && onCopy) {
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Copy ${label}: ${display}`}
        onPress={() => onCopy(label, display)}
        activeOpacity={0.7}
      >
        {row}
      </TouchableOpacity>
    );
  }
  return row;
}

export interface DeviceInfoCardProps {
  title: string;
  rows: KeyValueRowProps[];
  sourceNote?: string;
  timestamp?: number | null;
  onCopy?: (label: string, value: string) => void;
}

export function DeviceInfoCard({ title, rows, sourceNote, timestamp, onCopy }: DeviceInfoCardProps) {
  const { colors, radius, spacing, type } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
        }}
      >
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>{title}</Text>
        {timestamp || sourceNote ? (
          <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
            {[sourceNote, timestamp ? formatRelativeAge(timestamp) : null].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
      </View>

      {rows.map((r, idx) => (
        <KeyValueRow key={`${r.label}-${idx}`} {...r} onCopy={r.onCopy ?? onCopy} isLast={idx === rows.length - 1} />
      ))}
    </View>
  );
}

export interface DataTableColumn<T> {
  key: string;
  title: string;
  flex?: number;
  align?: "left" | "right";
  mono?: boolean;
  render: (row: T) => string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  keyExtractor: (row: T, index: number) => string;
  emptyText?: string;
}

export function DataTable<T>({ columns, rows, keyExtractor, emptyText = "No records available." }: DataTableProps<T>) {
  const { colors, radius, spacing, type } = useTheme();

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
          backgroundColor: colors.bgSubtle,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
          gap: spacing.sm,
        }}
      >
        {columns.map((col) => (
          <Text
            key={col.key}
            style={[
              type("caption"),
              {
                flex: col.flex ?? 1,
                color: colors.textSecondary,
                fontWeight: "600",
                textAlign: col.align ?? "left",
              },
            ]}
            numberOfLines={1}
          >
            {col.title}
          </Text>
        ))}
      </View>

      {rows.length === 0 ? (
        <View style={{ padding: spacing.lg, alignItems: "center" }}>
          <Text style={[type("body"), { color: colors.textMuted }]}>{emptyText}</Text>
        </View>
      ) : (
        rows.map((row, rIdx) => (
          <View
            key={keyExtractor(row, rIdx)}
            style={{
              flexDirection: "row",
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.md - 2,
              borderBottomWidth: rIdx === rows.length - 1 ? 0 : 1,
              borderBottomColor: colors.borderHairline,
              gap: spacing.sm,
            }}
          >
            {columns.map((col) => (
              <Text
                key={col.key}
                style={[
                  type(col.mono ? "captionMono" : "caption"),
                  {
                    flex: col.flex ?? 1,
                    color: colors.textPrimary,
                    textAlign: col.align ?? "left",
                  },
                ]}
                numberOfLines={1}
              >
                {col.render(row)}
              </Text>
            ))}
          </View>
        ))
      )}
    </View>
  );
}
