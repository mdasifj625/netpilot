import React, { useState } from "react";
import { Text, View } from "react-native";
import { Radio } from "lucide-react-native";
import { EmptyState, SectionHeader, SignalGraph, useTheme } from "../../../design-system";
import type { CellularDiagnosticsData, NeighborCellData } from "../../../../modules/cellular-diagnostics";
import { isNativeCellularSupported } from "../../../../modules/cellular-diagnostics";
import { getPrimaryCellularSignal } from "../cellularFormatters";
import { CompactSimCard } from "./CompactSimCard";
import { NeighborCellsPanel } from "./NeighborCellsPanel";

interface CellularPanelProps {
  sims: CellularDiagnosticsData[];
  neighborCells: NeighborCellData[];
  lastUpdatedAt: number | null;
  nowTick: number;
}

const MAX_GRAPH_SAMPLES = 24;

export function CellularPanel({ sims, neighborCells, lastUpdatedAt, nowTick }: CellularPanelProps) {
  const { colors, icon, spacing, type } = useTheme();
  const [tracked, setTracked] = useState<{ lastTs: number | null; samples: number[] }>({
    lastTs: null,
    samples: [],
  });

  const defaultSim = sims.find((s) => s.isDefaultDataSim) ?? sims[0] ?? null;
  const primarySignal = defaultSim ? getPrimaryCellularSignal(defaultSim).value : null;

  if (primarySignal !== null && lastUpdatedAt !== null && lastUpdatedAt !== tracked.lastTs) {
    const next = [...tracked.samples, primarySignal];
    setTracked({
      lastTs: lastUpdatedAt,
      samples: next.length > MAX_GRAPH_SAMPLES ? next.slice(next.length - MAX_GRAPH_SAMPLES) : next,
    });
  }

  return (
    <View style={{ gap: spacing.md }}>
      <SectionHeader
        title={`Cellular diagnostics (${sims.length} SIM${sims.length === 1 ? "" : "s"})`}
        meta="Tap a SIM for full RF & NR details"
      />

      {!isNativeCellularSupported ? (
        <EmptyState
          title="Cellular API unavailable"
          description="Android TelephonyManager APIs are unavailable on this platform. No simulated readings are shown."
          iconNode={<Radio size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
        />
      ) : sims.length > 0 ? (
        <>
          {sims.map((sim, idx) => (
            <CompactSimCard
              key={`net-sim-${sim.subscriptionId ?? sim.simId ?? idx}`}
              sim={sim}
              index={idx}
              nowTick={nowTick}
            />
          ))}

          {tracked.samples.length >= 2 ? (
            <View style={{ gap: spacing.xs }}>
              <SectionHeader
                title="Live signal trend"
                meta={`${defaultSim?.carrier ?? "SIM"} · ${primarySignal ?? "—"} dBm`}
              />
              <SignalGraph
                primary={tracked.samples}
                primaryLabel={defaultSim ? getPrimaryCellularSignal(defaultSim).metricLabel : "RSRP"}
                unit="dBm"
                min={-125}
                max={-55}
              />
            </View>
          ) : null}

          <NeighborCellsPanel cells={neighborCells} />

          <Text style={[type("caption"), { color: colors.textMuted }]}>
            Readings come from Android TelephonyManager and SubscriptionManager. Some OEMs throttle cell cache updates,
            omit LTE CQI/Timing Advance, or hide 5G NR CSI metrics without carrier privileges.
          </Text>
        </>
      ) : (
        <EmptyState
          title="No registered cell returned"
          description="Grant Phone State and Precise Location permissions or confirm a SIM is active."
        />
      )}
    </View>
  );
}
