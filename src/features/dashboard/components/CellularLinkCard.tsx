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

  const getSignalQuality = (rsrp: number | null) => {
    if (rsrp === null || rsrp === 0)
      return { label: "No Signal", color: "text-slate-500", bg: "bg-slate-500/10", border: "border-slate-500/20" };
    if (rsrp >= -85)
      return {
        label: "Excellent",
        color: "text-emerald-400",
        bg: "bg-emerald-500/15",
        border: "border-emerald-500/30",
      };
    if (rsrp >= -100)
      return { label: "Good", color: "text-teal-400", bg: "bg-teal-500/15", border: "border-teal-500/30" };
    if (rsrp >= -115)
      return { label: "Fair", color: "text-amber-400", bg: "bg-amber-500/15", border: "border-amber-500/30" };
    return { label: "Poor", color: "text-rose-400", bg: "bg-rose-500/15", border: "border-rose-500/30" };
  };

  const actualIndex = cellDetails[selectedSimIndex] ? selectedSimIndex : 0;
  const sim = cellDetails[actualIndex];
  const rsrp = cleanMetric(sim.rsrp);
  const rsrq = cleanMetric(sim.rsrq);
  const rssi = cleanMetric(sim.rssi);
  const sinr = cleanMetric(sim.sinr);
  const pci = cleanMetric(sim.pci);
  const tac = cleanMetric(sim.tac);
  const band = cleanMetric(sim.band);
  const simSignal = getSignalQuality(rsrp);
  const towerIds = calculateCellTowerIds(sim.cid, sim.radioTech);

  return (
    <View>
      {cellDetails.length > 1 && (
        <View className="flex-row gap-3 mb-3">
          {cellDetails.map((simData, index) => {
            const isSelected = actualIndex === index;
            return (
              <TouchableOpacity
                key={`sim-${simData.simId ?? index}`}
                onPress={() => setSelectedSimIndex(index)}
                className={`flex-1 py-2.5 rounded-2xl items-center border ${
                  isSelected ? "bg-slate-800 border-sky-500/50 shadow-md" : "bg-slate-900 border-slate-800/80"
                }`}
              >
                <Text
                  className={`text-xs font-black uppercase tracking-wider ${isSelected ? "text-sky-400" : "text-slate-500"}`}
                >
                  {simData.carrier || `SIM ${index + 1}`}
                  {simData.isDefaultDataSim ? " • DATA" : ""}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Animated.View
        style={{ transform: [{ translateY: slideAnim }], opacity: fadeAnim }}
        className="bg-slate-900 border border-slate-800 rounded-3xl mb-5 shadow-lg relative overflow-hidden"
      >
        <View className="p-5">
          <View className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center gap-2 flex-1 pr-2">
              <Radio size={compact ? 16 : 20} color="#0ea5e9" />
              <Text className={`${compact ? "text-sm" : "text-lg"} font-bold text-slate-100`} numberOfLines={1}>
                {sim.carrier || `SIM ${actualIndex + 1}`}{" "}
                {sim.networkType && sim.networkType !== "Unknown" ? `• ${sim.networkType}` : ""}
              </Text>
            </View>
            <View className={`${simSignal.bg} ${simSignal.border} border px-3 py-1 rounded-full`}>
              <Text className={`text-xs font-bold ${simSignal.color}`}>{simSignal.label}</Text>
            </View>
          </View>

          <View className="flex-row items-baseline mb-4">
            <Text className={`${compact ? "text-3xl" : "text-5xl"} font-black text-slate-50`}>{rsrp ?? "—"}</Text>
            {rsrp !== null && (
              <Text className="text-slate-400 font-semibold text-sm ml-1.5">
                dBm ({sim.radioTech === "WCDMA" || sim.radioTech === "GSM" ? "RSSI" : "RSRP"})
              </Text>
            )}
            {band !== null && (
              <View className="ml-auto bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 rounded-full">
                <Text className="text-indigo-300 text-[10px] font-black">
                  {sim.radioTech === "NR" ? `n${band}` : `B${band}`}
                </Text>
              </View>
            )}
          </View>

          <View className="gap-3 flex-row flex-wrap border-t border-slate-800/80 pt-4">
            <View className="w-[47%]">
              <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">SINR</Text>
              <Text className="text-slate-200 font-bold text-sm mt-0.5">{sinr !== null ? `${sinr} dB` : "—"}</Text>
            </View>
            <View className="w-[47%]">
              <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">RSRQ</Text>
              <Text className="text-slate-200 font-bold text-sm mt-0.5">{rsrq !== null ? `${rsrq} dB` : "—"}</Text>
            </View>
            {!compact && (
              <>
                <View className="w-[47%]">
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">RSSI</Text>
                  <Text className="text-slate-200 font-bold text-sm mt-0.5">{rssi !== null ? `${rssi} dBm` : "—"}</Text>
                </View>
                <View className="w-[47%]">
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                    {sim.radioTech === "NR" ? "NR-ARFCN" : "EARFCN"}
                  </Text>
                  <Text className="text-slate-200 font-mono text-sm mt-0.5">{cleanMetric(sim.earfcn) ?? "—"}</Text>
                </View>
                <TouchableOpacity
                  className="w-[47%]"
                  disabled={towerIds.primaryId === "—"}
                  onPress={() => onCopy(towerIds.primaryLabel, towerIds.primaryId)}
                >
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                    {towerIds.primaryLabel}
                  </Text>
                  <View className="flex-row items-center gap-1 mt-0.5">
                    <Text className="text-slate-200 font-bold text-sm">{towerIds.primaryId}</Text>
                    {towerIds.primaryId !== "—" && <Copy size={11} color="#64748b" />}
                  </View>
                </TouchableOpacity>
                <View className="w-[47%]">
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                    {towerIds.secondaryLabel}
                  </Text>
                  <Text className="text-slate-200 font-bold text-sm mt-0.5">{towerIds.secondaryId}</Text>
                </View>
                <View className="w-[47%]">
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">PCI</Text>
                  <Text className="text-slate-200 font-bold text-sm mt-0.5">{pci ?? "—"}</Text>
                </View>
                <View className="w-[47%]">
                  <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">TAC / LAC</Text>
                  <Text className="text-slate-200 font-bold text-sm mt-0.5">{tac ?? "—"}</Text>
                </View>
                {!!sim.cgi && (
                  <TouchableOpacity className="w-full pt-1" onPress={() => onCopy("CGI", sim.cgi || "")}>
                    <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      Cell Global ID (CGI)
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-0.5">
                      <Text className="text-slate-300 font-mono text-xs">{sim.cgi}</Text>
                      <Copy size={11} color="#64748b" />
                    </View>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {neighborCells.length > 0 && (
            <View className="mt-4 pt-3 border-t border-slate-800/60">
              <TouchableOpacity
                onPress={() => setIsNeighborsExpanded(!isNeighborsExpanded)}
                className="flex-row items-center justify-between"
              >
                <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Neighboring Cells ({neighborCells.length})
                </Text>
                {isNeighborsExpanded ? (
                  <ChevronUp size={15} color="#64748b" />
                ) : (
                  <ChevronDown size={15} color="#64748b" />
                )}
              </TouchableOpacity>

              {isNeighborsExpanded && (
                <View className="mt-2.5 gap-2">
                  {neighborCells.slice(0, 6).map((cell, idx) => (
                    <View
                      key={`${cell.radioTech}-${cell.pci ?? idx}-${cell.earfcn ?? idx}`}
                      className="flex-row justify-between items-center bg-slate-950/50 border border-slate-800/60 rounded-xl px-3 py-2"
                    >
                      <Text className="text-slate-300 text-xs font-bold">
                        {cell.radioTech}{" "}
                        {cell.band ? (cell.radioTech === "NR" ? `n${cell.band}` : `B${cell.band}`) : ""}
                      </Text>
                      <Text className="text-slate-400 font-mono text-[10px]">PCI {cell.pci ?? "—"}</Text>
                      <Text className="text-sky-400 font-mono text-xs font-bold">{cell.rsrp} dBm</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {overallHealth && (
          <View className={`p-4 border-t border-slate-800/80 ${overallHealth.bg} flex-row items-center gap-3.5`}>
            <View className={`p-2 rounded-xl ${overallHealth.bg} border border-slate-800/50`}>
              {overallHealth.icon === "gaming" ? (
                <Zap size={18} color="#10b981" />
              ) : overallHealth.icon === "streaming" ? (
                <Activity size={18} color="#0ea5e9" />
              ) : overallHealth.icon === "basic" ? (
                <Globe size={18} color="#f59e0b" />
              ) : overallHealth.icon === "alert" ? (
                <AlertTriangle size={18} color="#ef4444" />
              ) : (
                <Activity size={18} color="#94a3b8" />
              )}
            </View>
            <View className="flex-1">
              <Text className={`text-[10px] font-black uppercase tracking-widest ${overallHealth.color}`}>
                {overallHealth.label}
              </Text>
              <Text
                className={`text-[10px] font-semibold mt-0.5 ${overallHealth.icon === "alert" ? "text-rose-300" : "text-slate-400"}`}
              >
                {overallHealth.desc}
              </Text>
            </View>
          </View>
        )}
      </Animated.View>
    </View>
  );
}
