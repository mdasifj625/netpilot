import React from "react";
import { Text, View } from "react-native";
import { DeviceInfoCard, MetricCard, StatusBadge, useTheme } from "../../../design-system";
import type { NativeBatterySnapshot } from "../../../infrastructure/native/deviceDiagnostics";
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

export function BatteryPanel({ snapshot }: BatteryPanelProps) {
  const { colors, radius, spacing, type } = useTheme();
  const powerW = deriveBatteryPowerWatts(snapshot.voltageMv, snapshot.currentNowUa);
  const currentNowMa = formatCurrentMa(snapshot.currentNowUa);
  const currentAvgMa = formatCurrentMa(snapshot.currentAvgUa);
  const chargeCounterMah = formatChargeMah(snapshot.chargeCounterUah);

  return (
    <View style={{ gap: spacing.lg }}>
      <MetricCard
        hero
        label={`Battery · ${snapshot.status}`}
        value={snapshot.levelPct}
        unit="%"
        source="reported"
        timestamp={snapshot.timestamp}
        available={snapshot.levelPct !== null}
        statusLabel={snapshot.plugged}
        statusTone={getBatteryTone(snapshot.levelPct, snapshot.status)}
      />

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Temperature"
            value={snapshot.temperatureC !== null ? snapshot.temperatureC.toFixed(1) : null}
            unit="°C"
            source="reported"
            timestamp={snapshot.timestamp}
            available={snapshot.temperatureC !== null}
            statusLabel={
              snapshot.temperatureC === null
                ? undefined
                : snapshot.temperatureC >= 42
                  ? "Hot"
                  : snapshot.temperatureC >= 37
                    ? "Warm"
                    : "Normal"
            }
            statusTone={
              snapshot.temperatureC === null
                ? "neutral"
                : snapshot.temperatureC >= 42
                  ? "danger"
                  : snapshot.temperatureC >= 37
                    ? "warning"
                    : "success"
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Voltage"
            value={snapshot.voltageMv}
            unit="mV"
            source="reported"
            timestamp={snapshot.timestamp}
            available={snapshot.voltageMv !== null}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Current now"
            value={snapshot.currentNowUa !== null ? (snapshot.currentNowUa / 1000).toFixed(0) : null}
            unit="mA"
            source="reported"
            timestamp={snapshot.timestamp}
            available={currentNowMa !== null}
            unavailableReason="OEM unsupported"
          />
        </View>
        <View style={{ flex: 1 }}>
          <MetricCard
            label="Power (magnitude)"
            value={powerW !== null ? powerW.toFixed(2) : null}
            unit="W"
            source="derived"
            timestamp={snapshot.timestamp}
            available={powerW !== null}
            unavailableReason="Needs V and mA"
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        <StatusBadge label={`Health: ${snapshot.health}`} tone={getHealthTone(snapshot.health)} />
        {snapshot.powerSaveMode !== null ? (
          <StatusBadge
            label={snapshot.powerSaveMode ? "Power saver on" : "Power saver off"}
            tone={snapshot.powerSaveMode ? "warning" : "neutral"}
          />
        ) : null}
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
