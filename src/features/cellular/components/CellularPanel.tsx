import React from "react";
import { Text, View } from "react-native";
import { Radio } from "lucide-react-native";
import { EmptyState, SectionHeader, useTheme } from "../../../design-system";
import type { CellularDiagnosticsData, NeighborCellData } from "../../../../modules/cellular-diagnostics";
import { isNativeCellularSupported } from "../../../../modules/cellular-diagnostics";
import { CompactSimCard } from "./CompactSimCard";
import { NeighborCellsPanel } from "./NeighborCellsPanel";

interface CellularPanelProps {
  sims: CellularDiagnosticsData[];
  neighborCells: NeighborCellData[];
  nowTick: number;
}

export function CellularPanel({ sims, neighborCells, nowTick }: CellularPanelProps) {
  const { colors, icon, spacing, type } = useTheme();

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

          <NeighborCellsPanel cells={neighborCells} />

          <Text style={[type("caption"), { color: colors.textMuted }]}>
            Readings come from Android TelephonyManager and SubscriptionManager. Some OEMs throttle cell cache updates
            (especially on the standby SIM), omit LTE CQI/Timing Advance, or hide 5G NR CSI metrics without carrier
            privileges.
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
