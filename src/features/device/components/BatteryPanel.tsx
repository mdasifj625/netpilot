import React from "react";
import { Text, View } from "react-native";
import { DeviceInfoCard, StatusBadge, useTheme } from "../../../design-system";
import type { NativeBatterySnapshot } from "../../../infrastructure/native/deviceDiagnostics";
import { formatRelativeAge } from "../../../shared/result";
import {
  deriveBatteryPowerWatts,
  formatChargeMah,
  formatCurrentMa,
  formatEpochDate,
  getBatteryTone,
  getHealthTone,
} from "../deviceFormatters";

interface BatteryPanelProps {
  snapshot: NativeBatterySnapshot;
}

interface ReadingCellProps {
  label: string;
  value: string | null;
  unit?: string;
  meta: string;
  metaColor?: string;
  borderRight?: boolean;
  borderBottom?: boolean;
}

function ReadingCell({
  label,
  value,
  unit,
  meta,
  metaColor,
  borderRight = false,
  borderBottom = false,
}: ReadingCellProps) {
  const { colors, spacing, type } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: spacing.lg,
        gap: 4,
        borderRightWidth: borderRight ? 1 : 0,
        borderBottomWidth: borderBottom ? 1 : 0,
        borderColor: colors.borderHairline,
      }}
    >
      <Text style={[type("label"), { color: colors.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
        <Text
          style={[type("metricCard"), { color: value !== null ? colors.textPrimary : colors.textMuted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value ?? "—"}
        </Text>
        {value !== null && unit ? <Text style={[type("caption"), { color: colors.textSecondary }]}>{unit}</Text> : null}
      </View>
      <Text style={[type("caption"), { color: metaColor ?? colors.textMuted }]} numberOfLines={1}>
        {meta}
      </Text>
    </View>
  );
}

export function BatteryPanel({ snapshot }: BatteryPanelProps) {
  const { colors, radius, spacing, type } = useTheme();
  const powerW = deriveBatteryPowerWatts(snapshot.voltageMv, snapshot.currentNowUa);
  const currentNowMa = formatCurrentMa(snapshot.currentNowUa);
  const currentAvgMa = formatCurrentMa(snapshot.currentAvgUa);
  const chargeCounterMah = formatChargeMah(snapshot.chargeCounterUah);

  const pct = snapshot.levelPct !== null ? Math.max(0, Math.min(100, snapshot.levelPct)) : 0;
  const barColor =
    snapshot.status === "Charging" || snapshot.status === "Full"
      ? colors.statusSuccess
      : pct <= 15
        ? colors.statusDanger
        : pct <= 30
          ? colors.statusWarning
          : colors.accentPrimary;

  const tempMeta =
    snapshot.temperatureC === null
      ? "Unavailable"
      : snapshot.temperatureC >= 42
        ? "Hot"
        : snapshot.temperatureC >= 37
          ? "Warm"
          : "Normal";
  const tempMetaColor =
    snapshot.temperatureC === null
      ? colors.textMuted
      : snapshot.temperatureC >= 42
        ? colors.statusDanger
        : snapshot.temperatureC >= 37
          ? colors.statusWarning
          : colors.statusSuccess;

  return (
    <View style={{ gap: spacing.lg }}>
      {/* Compact Hero Summary Card */}
      <View
        accessible
        accessibilityLabel={`Battery ${snapshot.levelPct ?? "unavailable"} percent, ${snapshot.status}, ${snapshot.plugged}, health ${snapshot.health}`}
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          padding: spacing.lg,
          gap: spacing.md,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
          <View style={{ gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <Text
                style={[
                  type("metricHero"),
                  { color: snapshot.levelPct !== null ? colors.textPrimary : colors.textMuted },
                ]}
              >
                {snapshot.levelPct ?? "—"}
              </Text>
              {snapshot.levelPct !== null ? (
                <Text style={[type("sectionTitle"), { color: colors.textSecondary }]}>%</Text>
              ) : null}
            </View>
            <Text style={[type("label"), { color: colors.textSecondary }]}>
              {snapshot.status} · {snapshot.plugged}
            </Text>
          </View>

          <View style={{ alignItems: "flex-end", gap: spacing.xs }}>
            <StatusBadge label={`Health: ${snapshot.health}`} tone={getHealthTone(snapshot.health)} />
            <StatusBadge
              label={
                snapshot.powerSaveMode === null
                  ? snapshot.status
                  : snapshot.powerSaveMode
                    ? "Power saver on"
                    : "Power saver off"
              }
              tone={
                snapshot.powerSaveMode
                  ? "warning"
                  : getBatteryTone(snapshot.levelPct, snapshot.status) === "danger"
                    ? "danger"
                    : "neutral"
              }
            />
          </View>
        </View>

        <View
          style={{
            height: 6,
            borderRadius: radius.bar,
            backgroundColor: colors.bgElevated,
            overflow: "hidden",
          }}
        >
          {snapshot.levelPct !== null ? (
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

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={[type("caption"), { color: colors.textMuted }]}>{formatRelativeAge(snapshot.timestamp)}</Text>
          <Text style={[type("captionMono"), { color: colors.textMuted }]}>Reported</Text>
        </View>
      </View>

      {/* Symmetric 2x2 Hairline Readings Console */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          <ReadingCell
            label="Temperature"
            value={snapshot.temperatureC !== null ? snapshot.temperatureC.toFixed(1) : null}
            unit="°C"
            meta={tempMeta}
            metaColor={tempMetaColor}
            borderRight
            borderBottom
          />
          <ReadingCell
            label="Voltage"
            value={snapshot.voltageMv !== null ? String(snapshot.voltageMv) : null}
            unit="mV"
            meta={snapshot.voltageMv !== null ? "Reported" : "Unavailable"}
            borderBottom
          />
        </View>
        <View style={{ flexDirection: "row" }}>
          <ReadingCell
            label="Current now"
            value={
              snapshot.currentNowUa !== null && currentNowMa !== null ? (snapshot.currentNowUa / 1000).toFixed(0) : null
            }
            unit="mA"
            meta={currentNowMa !== null ? "Instantaneous" : "OEM unsupported"}
            borderRight
          />
          <ReadingCell
            label="Power"
            value={powerW !== null ? powerW.toFixed(2) : null}
            unit="W"
            meta={powerW !== null ? "Derived (V × mA)" : "Needs V and mA"}
          />
        </View>
      </View>

      <DeviceInfoCard
        title="Battery details"
        sourceNote="BatteryManager"
        timestamp={snapshot.timestamp}
        rows={[
          { label: "Technology", value: snapshot.technology, unavailableReason: "Not reported" },
          { label: "Battery present", value: snapshot.present === null ? null : snapshot.present ? "Yes" : "No" },
          { label: "Average current", value: currentAvgMa, unavailableReason: "OEM unsupported" },
          {
            label: "Charge counter (estimate)",
            value: chargeCounterMah,
            source: "Estimate — not factory-verified",
            unavailableReason: "OEM unsupported",
          },
          {
            label: "Energy counter",
            value: snapshot.energyCounterNwh !== null ? `${snapshot.energyCounterNwh} nWh` : null,
            unavailableReason: "OEM unsupported",
          },
          {
            label: "Cycle count",
            value: snapshot.cycleCount,
            source: "Android 14+ (API 34+) OEM-dependent",
            unavailableReason: "Not exposed on this OS/OEM",
          },
          {
            label: "Battery manufacture date",
            value: formatEpochDate(snapshot.manufacturingDateMs),
            source: "Battery only (API 34+ OEM-dependent)",
            unavailableReason: "Not exposed by OEM",
          },
          {
            label: "Battery first usage date",
            value: formatEpochDate(snapshot.firstUsageDateMs),
            source: "Battery only (API 34+ OEM-dependent)",
            unavailableReason: "Not exposed by OEM",
          },
        ]}
      />

      <View
        style={{
          backgroundColor: colors.bgSubtle,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.control,
          padding: spacing.md,
          gap: 4,
        }}
      >
        <Text style={[type("label"), { color: colors.textSecondary }]}>Measurement note</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]}>
          Charge counter and capacity values are system estimates, not factory-verified readings. NetPilot never claims
          true battery degradation from voltage alone.
        </Text>
      </View>
    </View>
  );
}
