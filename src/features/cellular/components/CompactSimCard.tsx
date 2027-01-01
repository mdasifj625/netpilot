import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { KeyValueRow, NetworkTechnologyBadge, StatusBadge, useTheme } from "../../../design-system";
import type { CellularDiagnosticsData } from "../../../../modules/cellular-diagnostics";
import { cleanMetric } from "../../../utils/networkMath";
import { formatRelativeAge } from "../../../shared/result";
import {
  CELLULAR_METRIC_DESCRIPTIONS,
  evaluateCellularSignalQuality,
  formatBandLabel,
  formatBandwidth,
  formatDb,
  formatDbm,
  getPrimaryCellularSignal,
} from "../cellularFormatters";

interface CompactSimCardProps {
  sim: CellularDiagnosticsData;
  index: number;
  nowTick: number;
}

export function CompactSimCard({ sim, index, nowTick }: CompactSimCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { colors, icon, radius, spacing, type } = useTheme();
  const { value: primarySignal, metricLabel: primaryLabel } = getPrimaryCellularSignal(sim);
  const rsrq = cleanMetric(sim.rsrq);
  const sinr = cleanMetric(sim.sinr);
  const pci = cleanMetric(sim.pci);
  const bandLabel = formatBandLabel(sim);
  const quality = evaluateCellularSignalQuality(primarySignal, sim.radioTech);

  const metrics: { label: string; value: string }[] = [
    { label: "RSRQ", value: rsrq !== null ? `${rsrq} dB` : "—" },
    { label: "SINR", value: sinr !== null ? `${sinr} dB` : "—" },
    { label: "PCI", value: pci !== null ? String(pci) : "—" },
  ];

  const isNr = sim.radioTech === "NR";
  const bandwidth = formatBandwidth(sim.bandwidthKhz);
  const cqi = cleanMetric(sim.cqi);
  const timingAdvance = cleanMetric(sim.timingAdvance);
  const earfcn = cleanMetric(sim.earfcn);
  const tac = cleanMetric(sim.tac);
  const cid = cleanMetric(sim.cid);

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
      {/* Tappable compact summary — keeps both SIMs visible without scroll */}
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={`SIM ${(sim.simId ?? index) + 1} ${sim.carrier ?? "Unknown"}, ${expanded ? "collapse" : "expand"} RF details`}
      >
        <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, gap: spacing.xs + 2 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.sm,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flexShrink: 1, minWidth: 0 }}
            >
              <Text style={[type("bodyMedium"), { color: colors.textPrimary, flexShrink: 1 }]} numberOfLines={1}>
                {`SIM ${(sim.simId ?? index) + 1} · ${sim.carrier ?? "Unknown"}`}
              </Text>
              {sim.isDefaultDataSim ? <StatusBadge label="Data" tone="accent" /> : null}
              {sim.isRoaming ? <StatusBadge label="Roaming" tone="warning" /> : null}
            </View>
            <NetworkTechnologyBadge
              tech={sim.networkType || "Cellular"}
              band={bandLabel}
              active={sim.isDefaultDataSim}
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <Text
                style={[type("metricCard"), { color: primarySignal !== null ? colors.textPrimary : colors.textMuted }]}
              >
                {primarySignal ?? "—"}
              </Text>
              {primarySignal !== null ? (
                <Text style={[type("caption"), { color: colors.textSecondary }]}>{`dBm ${primaryLabel}`}</Text>
              ) : (
                <Text style={[type("caption"), { color: colors.textMuted }]}>{primaryLabel}</Text>
              )}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
              {sim.isStale ? <StatusBadge label="Stale" tone="warning" /> : null}
              <StatusBadge label={quality.label} tone={quality.tone} />
            </View>
          </View>
        </View>

        {/* 3-column RF metrics */}
        <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.borderHairline }}>
          {metrics.map((metric, metricIdx) => (
            <View
              key={metric.label}
              style={{
                flex: 1,
                minWidth: 0,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRightWidth: metricIdx < metrics.length - 1 ? 1 : 0,
                borderColor: colors.borderHairline,
                gap: 1,
              }}
            >
              <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                {metric.label}
              </Text>
              <Text
                style={[type("monoValue"), { color: metric.value === "—" ? colors.textMuted : colors.textPrimary }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {metric.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Compact CGI footer + expand indicator */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderTopWidth: 1,
            borderTopColor: colors.borderHairline,
          }}
        >
          <Text style={[type("caption"), { color: colors.textMuted }]}>CGI</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs, flexShrink: 1 }}>
            <Text
              style={[type("captionMono"), { color: sim.cgi ? colors.textSecondary : colors.textMuted, flexShrink: 1 }]}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {sim.cgi ?? "Unavailable"}
            </Text>
            {expanded ? (
              <ChevronUp size={icon.inline - 2} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
            ) : (
              <ChevronDown size={icon.inline - 2} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
            )}
          </View>
        </View>
      </TouchableOpacity>

      {/* Expandable detailed RF, NR SS/CSI, LTE CQI/TA, and source metadata */}
      {expanded ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.borderHairline,
            backgroundColor: colors.bgElevated,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: 2,
          }}
        >
          <KeyValueRow label="Voice / Data state" value={`${sim.voiceNetworkType ?? "—"} · ${sim.dataState ?? "—"}`} />
          <KeyValueRow
            label="PLMN (MCC-MNC)"
            value={sim.plmn ?? (sim.mcc && sim.mnc ? `${sim.mcc}-${sim.mnc}` : null)}
            mono
          />
          <KeyValueRow
            label="TAC / CID"
            value={tac !== null || cid !== null ? `${tac ?? "—"} / ${cid ?? "—"}` : null}
            mono
          />
          <KeyValueRow label={isNr ? "NR-ARFCN" : "EARFCN"} value={earfcn !== null ? String(earfcn) : null} mono />
          {bandwidth ? <KeyValueRow label="Bandwidth" value={bandwidth} mono /> : null}
          {!isNr ? (
            <>
              <KeyValueRow
                label="LTE CQI"
                value={cqi !== null ? String(cqi) : null}
                unavailableReason="Not exposed"
                mono
              />
              <KeyValueRow
                label="Timing advance"
                value={timingAdvance !== null ? String(timingAdvance) : null}
                unavailableReason="Not exposed"
                mono
              />
            </>
          ) : (
            <>
              <KeyValueRow label="NR SS-RSRP" value={formatDbm(sim.ssRsrp)} unavailableReason="Not exposed" mono />
              <KeyValueRow label="NR SS-RSRQ" value={formatDb(sim.ssRsrq)} unavailableReason="Not exposed" mono />
              <KeyValueRow label="NR SS-SINR" value={formatDb(sim.ssSinr)} unavailableReason="Not exposed" mono />
              <KeyValueRow label="NR CSI-RSRP" value={formatDbm(sim.csiRsrp)} unavailableReason="Not exposed" mono />
              <KeyValueRow label="NR CSI-RSRQ" value={formatDb(sim.csiRsrq)} unavailableReason="Not exposed" mono />
              <KeyValueRow label="NR CSI-SINR" value={formatDb(sim.csiSinr)} unavailableReason="Not exposed" mono />
            </>
          )}
          <KeyValueRow label="Signal source" value={sim.signalSource ?? "Unavailable"} mono />
          <KeyValueRow
            label="Cell age"
            value={sim.cellTimestampMs ? formatRelativeAge(sim.cellTimestampMs, nowTick) : null}
            unavailableReason="Unknown"
            mono
          />
          <Text style={[type("caption"), { color: colors.textMuted, marginTop: spacing.xs }]}>
            {CELLULAR_METRIC_DESCRIPTIONS.RSRP}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
