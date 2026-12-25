import React from "react";
import { View, Text, Animated, TouchableOpacity } from "react-native";
import { Radio, Zap, Activity, Globe, AlertTriangle, Copy, ChevronDown, ChevronUp } from "lucide-react-native";
import { type CellularDiagnosticsData, type NeighborCellData } from "../../../../modules/cellular-diagnostics";
import { calculateCellTowerIds, cleanMetric, type HealthBanner } from "../../../utils/networkMath";

interface CellularLinkCardProps {
  cellDetails: CellularDiagnosticsData[];
  neighborCells: NeighborCellData[];
  selectedSimIndex: number;
  setSelectedSimIndex: (index: number) => void;
  overallHealth: HealthBanner | null;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  isNeighborsExpanded: boolean;
  setIsNeighborsExpanded: (expanded: boolean) => void;
  onCopy: (label: string, value: string) => void;
  compact?: boolean;
}

interface MetricTile {
  label: string;
  value: string;
  onPress?: () => void;
}

export function CellularLinkCard({
  cellDetails,
  neighborCells,
  selectedSimIndex,
  setSelectedSimIndex,
  overallHealth,
  fadeAnim,
  slideAnim,
  isNeighborsExpanded,
  setIsNeighborsExpanded,
  onCopy,
  compact = false,
}: CellularLinkCardProps) {
  if (!cellDetails || cellDetails.length === 0) return null;

  const actualIndex = cellDetails[selectedSimIndex] ? selectedSimIndex : 0;
  const sim = cellDetails[actualIndex];
  const rsrp = cleanMetric(sim.rsrp);
  const rsrq = cleanMetric(sim.rsrq);
  const rssi = cleanMetric(sim.rssi);
  const sinr = cleanMetric(sim.sinr);
  const pci = cleanMetric(sim.pci);
  const tac = cleanMetric(sim.tac);
  const band = cleanMetric(sim.band);
  const isLegacy = sim.radioTech === "WCDMA" || sim.radioTech === "GSM";
  const primarySignal = isLegacy ? (rssi ?? rsrp) : (rsrp ?? rssi);
  const towerIds = calculateCellTowerIds(sim.cid, sim.radioTech);

  // Build compact non-empty metric tiles (no redundant dashes!)
  const tiles: MetricTile[] = [];
  if (sinr !== null) tiles.push({ label: "SINR", value: `${sinr} dB` });
  if (rsrq !== null) tiles.push({ label: "RSRQ", value: `${rsrq} dB` });
  if (pci !== null) tiles.push({ label: "PCI", value: String(pci) });
  if (!compact) {
    if (towerIds.primaryId !== "—") {
      tiles.push({
        label: towerIds.primaryLabel,
        value: towerIds.primaryId,
        onPress: () => onCopy(towerIds.primaryLabel, towerIds.primaryId),
      });
    }
    if (towerIds.secondaryId !== "—") {
      tiles.push({ label: towerIds.secondaryLabel, value: towerIds.secondaryId });
    }
    if (tac !== null) tiles.push({ label: isLegacy ? "LAC" : "TAC", value: String(tac) });
  }

  return (
    <Animated.View
      style={{ transform: [{ translateY: slideAnim }], opacity: fadeAnim }}
      className="bg-slate-900 border border-slate-800 rounded-3xl mb-3.5 shadow-lg overflow-hidden"
    >
      <View className="p-4">
        {/* Compact Dual-SIM Switcher inside card */}
        {cellDetails.length > 1 && (
          <View className="flex-row bg-slate-950 border border-slate-800 rounded-xl p-0.5 mb-3">
            {cellDetails.map((simData, index) => {
              const isSelected = actualIndex === index;
              return (
                <TouchableOpacity
                  key={`sim-${simData.simId ?? index}`}
                  onPress={() => setSelectedSimIndex(index)}
                  className={`flex-1 py-1.5 rounded-lg items-center ${isSelected ? "bg-slate-800" : "bg-transparent"}`}
                >
                  <Text
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      isSelected ? "text-sky-400" : "text-slate-500"
                    }`}
                    numberOfLines={1}
                  >
                    SIM {(simData.simId ?? index) + 1} • {simData.carrier || "—"}
                    {simData.isDefaultDataSim ? " ★" : ""}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Header Row */}
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2 flex-1">
            <Radio size={15} color="#0ea5e9" />
            <Text className="text-sm font-bold text-slate-100" numberOfLines={1}>
              {sim.carrier || `SIM ${actualIndex + 1}`}
            </Text>
          </View>
          {(sim.networkType && sim.networkType !== "Unknown") || band !== null ? (
            <Text className="text-[11px] font-semibold text-slate-400">
              {[
                sim.networkType && sim.networkType !== "Unknown" ? sim.networkType : null,
                band !== null ? (sim.radioTech === "NR" ? `n${band}` : `B${band}`) : null,
              ]
                .filter(Boolean)
                .join(" • ")}
            </Text>
          ) : null}
        </View>

        {/* Primary Signal Row */}
        <View className="flex-row items-center justify-between mb-2.5">
          <View className="flex-row items-baseline">
            <Text className={`${compact ? "text-3xl" : "text-4xl"} font-black text-slate-50`}>
              {primarySignal ?? "—"}
            </Text>
            {primarySignal !== null && (
              <Text className="text-slate-400 font-semibold text-xs ml-1">dBm {isLegacy ? "RSSI" : "RSRP"}</Text>
            )}
          </View>

          {!!sim.cgi && !compact && (
            <TouchableOpacity
              onPress={() => onCopy("CGI", sim.cgi!)}
              className="flex-row items-center gap-1 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg max-w-[56%]"
            >
              <Text className="text-slate-400 font-mono text-[9px]" numberOfLines={1}>
                {sim.cgi}
              </Text>
              <Copy size={9} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {/* Dense 3-column metrics strip */}
        {tiles.length > 0 && (
          <View className="flex-row flex-wrap border-t border-slate-800/70 pt-2.5" style={{ rowGap: 8 }}>
            {tiles.map((t) => (
              <TouchableOpacity key={t.label} disabled={!t.onPress} onPress={t.onPress} className="w-1/3 pr-2">
                <Text className="text-slate-500 text-[9px] uppercase font-bold tracking-wider">{t.label}</Text>
                <Text className="text-slate-200 font-mono font-bold text-xs mt-0.5">{t.value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Expandable Neighboring Cells */}
        {neighborCells.length > 0 && (
          <View className="mt-3 pt-2.5 border-t border-slate-800/60">
            <TouchableOpacity
              onPress={() => setIsNeighborsExpanded(!isNeighborsExpanded)}
              className="flex-row items-center justify-between"
            >
              <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Neighbors ({neighborCells.length})
              </Text>
              {isNeighborsExpanded ? (
                <ChevronUp size={14} color="#64748b" />
              ) : (
                <ChevronDown size={14} color="#64748b" />
              )}
            </TouchableOpacity>

            {isNeighborsExpanded && (
              <View className="mt-2 gap-1.5">
                {neighborCells.slice(0, 6).map((cell, idx) => (
                  <View
                    key={`${cell.radioTech}-${cell.pci ?? idx}-${cell.earfcn ?? idx}`}
                    className="flex-row justify-between items-center bg-slate-950/60 border border-slate-800/60 rounded-xl px-3 py-1.5"
                  >
                    <Text className="text-slate-300 text-[11px] font-bold">
                      {cell.radioTech} {cell.band ? (cell.radioTech === "NR" ? `n${cell.band}` : `B${cell.band}`) : ""}
                    </Text>
                    <Text className="text-slate-400 font-mono text-[10px]">PCI {cell.pci ?? "—"}</Text>
                    <Text className="text-sky-400 font-mono text-[11px] font-bold">{cell.rsrp} dBm</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {overallHealth && (
        <View className={`px-4 py-2.5 border-t border-slate-800/80 ${overallHealth.bg} flex-row items-center gap-2.5`}>
          {overallHealth.icon === "gaming" ? (
            <Zap size={14} color="#10b981" />
          ) : overallHealth.icon === "streaming" ? (
            <Activity size={14} color="#0ea5e9" />
          ) : overallHealth.icon === "basic" ? (
            <Globe size={14} color="#f59e0b" />
          ) : overallHealth.icon === "alert" ? (
            <AlertTriangle size={14} color="#ef4444" />
          ) : (
            <Activity size={14} color="#94a3b8" />
          )}
          <Text className={`text-[10px] font-black uppercase tracking-wider ${overallHealth.color}`}>
            {overallHealth.label}
          </Text>
          <Text className="text-[10px] text-slate-400 flex-1 text-right" numberOfLines={1}>
            {overallHealth.desc}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}
