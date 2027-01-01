import React from "react";
import { Text, View } from "react-native";
import { DataTable, SectionHeader, useTheme } from "../../../design-system";
import type { NeighborCellData } from "../../../../modules/cellular-diagnostics";
import { cleanMetric } from "../../../utils/networkMath";

interface NeighborCellsPanelProps {
  cells: NeighborCellData[];
}

export function NeighborCellsPanel({ cells }: NeighborCellsPanelProps) {
  const { colors, radius, spacing, type } = useTheme();

  if (cells.length === 0) {
    return (
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          padding: spacing.md,
          gap: spacing.xs,
        }}
      >
        <Text style={[type("label"), { color: colors.textSecondary }]}>Neighbor cells</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]}>
          No unregistered neighbor cells reported by Android TelephonyManager. Many OEMs restrict neighbor reports to
          save battery or require active RF scans.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={`Neighbor cells (${cells.length})`} meta="Unregistered LTE/NR" />
      <DataTable<NeighborCellData>
        rows={cells}
        keyExtractor={(cell, idx) => `neighbor-${cell.radioTech}-${cleanMetric(cell.pci) ?? idx}-${cell.earfcn ?? idx}`}
        columns={[
          {
            key: "tech",
            title: "Tech",
            flex: 0.9,
            render: (cell) => `${cell.radioTech}${cell.isStale ? "*" : ""}`,
          },
          {
            key: "band",
            title: "Band",
            flex: 0.9,
            mono: true,
            render: (cell) => {
              const band = cleanMetric(cell.band);
              return band !== null ? `${cell.radioTech === "NR" ? "n" : "B"}${band}` : "—";
            },
          },
          {
            key: "pci",
            title: "PCI",
            flex: 0.8,
            mono: true,
            render: (cell) => {
              const pci = cleanMetric(cell.pci);
              return pci !== null ? String(pci) : "—";
            },
          },
          {
            key: "rsrp",
            title: "RSRP",
            flex: 1.2,
            align: "right",
            mono: true,
            render: (cell) => `${cell.rsrp} dBm`,
          },
          {
            key: "rsrq",
            title: "RSRQ",
            flex: 1,
            align: "right",
            mono: true,
            render: (cell) => {
              const rsrq = cleanMetric(cell.rsrq);
              return rsrq !== null ? `${rsrq} dB` : "—";
            },
          },
        ]}
      />
    </View>
  );
}
