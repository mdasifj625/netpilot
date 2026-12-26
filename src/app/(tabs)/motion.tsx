import React, { useCallback, useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Modal, ActivityIndicator, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Navigation,
  MapPin,
  Footprints,
  Bike,
  Gauge,
  Car,
  TrainFront,
  Clock,
  TrendingUp,
  Mountain,
  Compass,
  FlipHorizontal2,
  X,
  Trash2,
  Share2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  ShieldCheck,
  Settings,
  Info,
} from "lucide-react-native";
import Svg, { Defs, Line, LinearGradient, Pattern, RadialGradient, Rect, Stop } from "react-native-svg";

import { MotionGauge } from "../../features/motion/components/MotionGauge";
import { Sparkline } from "../../features/speed/components/Charts";
import { useMotionViewModel } from "../../features/motion/useMotionViewModel";
import { type MotionTripFilter } from "../../database/motionTripsRepo";
import {
  MOTION_MODE_LIST,
  convertSpeed,
  evaluateGpsQuality,
  formatDistance,
  formatDuration,
  formatElevation,
  formatHeading,
  formatPace,
  formatSpeedValue,
  getMotionProfile,
  getSpeedUnitLabel,
  valueToTicksRatio,
  type MotionMode,
} from "../../utils/motionMath";

function ModeIcon({ mode, size, color }: { mode: MotionMode; size: number; color: string }) {
  if (mode === "run") return <Footprints size={size} color={color} />;
  if (mode === "bike") return <Gauge size={size} color={color} />;
  if (mode === "car") return <Car size={size} color={color} />;
  if (mode === "train") return <TrainFront size={size} color={color} />;
  return <Bike size={size} color={color} />;
}

const FILTER_OPTIONS: { id: MotionTripFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "run", label: "Run" },
  { id: "cycle", label: "Cycle" },
  { id: "bike", label: "Bike" },
  { id: "car", label: "Car" },
  { id: "train", label: "Train" },
];

export default function MotionScreen() {
  const insets = useSafeAreaInsets();
  const [isHudMirrored, setIsHudMirrored] = useState(false);
  const {
    settings,
    snapshot,
    mode,
    profile,
    elapsedMs,
    avgSpeedMps,
    isHudMode,
    setIsHudMode,
    locationGranted,
    bgLocationGranted,
    servicesEnabled,
    isSaving,
    trips,
    tripFilter,
    setTripFilter,
    page,
    totalPages,
    goToPage,
    totalFilteredCount,
    totalTripsCount,
    requestForegroundLocation,
    requestBackgroundLocation,
    handleSelectMode,
    handleToggleAutoPause,
    handleStartRecording,
    handlePauseRecording,
    handleResumeRecording,
    handleStopAndSave,
    handleDiscardTrip,
    handleDeleteTrip,
    handleClearTrips,
    handleShareTripGpx,
    handleExportTripsCsv,
  } = useMotionViewModel();

  const unit = settings.speedUnit;
  const unitLabel = getSpeedUnitLabel(unit);
  const ticks = profile.ticksByUnit[unit];
  const displaySpeed = convertSpeed(snapshot.currentSpeedMps, unit);
  const gpsQuality = evaluateGpsQuality(snapshot.accuracyM);
  const dist = formatDistance(snapshot.distanceM, unit);
  const pace = formatPace(snapshot.currentSpeedMps, unit);
  const avgPace = formatPace(avgSpeedMps, unit);
  const isRecording = snapshot.recordingState === "recording";
  const isPaused = snapshot.recordingState === "paused";
  const isActive = isRecording || isPaused;

  const gaugeFormatValue = useCallback(
    (val: number) => (unit === "ms" ? val.toFixed(1) : val >= 100 ? val.toFixed(0) : val.toFixed(1)),
    [unit]
  );
  const speedRatio = valueToTicksRatio(displaySpeed, ticks);

  const sparkData = useMemo(
    () => snapshot.speedSamplesMps.map((s) => convertSpeed(s, unit)),
    [snapshot.speedSamplesMps, unit]
  );
  const sparkMax = useMemo(() => Math.max(ticks[Math.floor(ticks.length / 2)] || 10, ...sparkData), [ticks, sparkData]);

  const subLabel = snapshot.isAutoPaused
    ? "AUTO-PAUSED"
    : mode === "run"
      ? `${pace.value} ${pace.unit}`
      : isRecording
        ? `REC ${formatDuration(elapsedMs)}`
        : isPaused
          ? "PAUSED"
          : null;
  const subLabelColor = snapshot.isAutoPaused ? "#fbbf24" : isRecording ? profile.needleColor : "#94a3b8";

  const statusText = isRecording
    ? snapshot.isAutoPaused
      ? "Auto-paused • Waiting for motion"
      : `Recording • ${formatDuration(elapsedMs)}`
    : isPaused
      ? `Paused • ${formatDuration(elapsedMs)}`
      : `${profile.subtitle} • ${unitLabel}`;

  return (
    <View style={{ flex: 1 }} className="flex-1">
      {/* Mode-reactive ambient wash floating seamlessly behind header & gauge */}
      <Svg
        pointerEvents="none"
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 420 }}
        width="100%"
        height="420"
      >
        <Defs>
          <RadialGradient id={`screenWash-${mode}`} cx="50%" cy="22%" rx="82%" ry="68%">
            <Stop offset="0%" stopColor={profile.accentColor} stopOpacity={isRecording ? "0.34" : "0.22"} />
            <Stop offset="55%" stopColor={profile.gradientStops[2]} stopOpacity="0.08" />
            <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`headerFade-${mode}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#020617" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#screenWash-${mode})`} />
        <Rect width="100%" height="130" fill={`url(#headerFade-${mode})`} />
      </Svg>

      <View
        style={{
          flex: 1,
          paddingTop: Math.max(insets.top, 8),
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        {/* Pinned Seamless Floating Top Bar inside safe area */}
        <View className="flex-row items-center justify-between px-4 pt-2 pb-3">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-2">
              <View
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: isRecording && !snapshot.isAutoPaused ? profile.needleColor : profile.accentColor,
                  shadowColor: profile.needleColor,
                  shadowOpacity: 0.9,
                  shadowRadius: 6,
                }}
              />
              <Text className="text-slate-50 font-black text-xl tracking-tight" numberOfLines={1}>
                GPS Speedometer
              </Text>
            </View>
            <Text
              className="text-[11px] font-semibold mt-0.5"
              style={{ color: `${profile.needleColor}cc`, marginLeft: 18 }}
              numberOfLines={1}
            >
              {statusText}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => setIsHudMode(true)}
              accessibilityLabel="Open fullscreen HUD mode"
              className="h-9 px-3 rounded-full items-center justify-center"
              style={{
                backgroundColor: `${profile.accentColor}22`,
                borderWidth: 1,
                borderColor: `${profile.needleColor}55`,
              }}
            >
              <Text className="text-[11px] font-black uppercase tracking-wider" style={{ color: profile.needleColor }}>
                HUD
              </Text>
            </TouchableOpacity>
            <Link href="/settings" asChild>
              <TouchableOpacity
                accessibilityLabel="Settings"
                className="w-9 h-9 rounded-full items-center justify-center"
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.72)",
                  borderWidth: 1,
                  borderColor: "rgba(148, 163, 184, 0.18)",
                }}
              >
                <Settings size={16} color="#cbd5e1" />
              </TouchableOpacity>
            </Link>
            <Link href="/about" asChild>
              <TouchableOpacity
                accessibilityLabel="About NetPilot"
                className="w-9 h-9 rounded-full items-center justify-center"
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.72)",
                  borderWidth: 1,
                  borderColor: "rgba(148, 163, 184, 0.18)",
                }}
              >
                <Info size={16} color="#cbd5e1" />
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 2,
            paddingBottom: 32,
          }}
          className="flex-1"
          showsVerticalScrollIndicator={false}
        >
          {/* Scrollable Activity Mode Rail — Run, Cycle, Bike, Car, Train */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 4 }}
            className="mb-3.5"
          >
            {MOTION_MODE_LIST.map((p) => {
              const active = mode === p.id;
              const maxTick = p.ticksByUnit[unit][p.ticksByUnit[unit].length - 1];
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => handleSelectMode(p.id)}
                  className="flex-row items-center gap-2 px-3.5 py-2 rounded-2xl"
                  style={{
                    backgroundColor: active ? `${p.accentColor}26` : "rgba(15, 23, 42, 0.62)",
                    borderWidth: 1,
                    borderColor: active ? `${p.needleColor}99` : "rgba(148, 163, 184, 0.14)",
                  }}
                >
                  <View
                    className="w-6 h-6 rounded-lg items-center justify-center"
                    style={{
                      backgroundColor: active ? `${p.accentColor}38` : "rgba(30, 41, 59, 0.7)",
                    }}
                  >
                    <ModeIcon mode={p.id} size={13} color={active ? p.needleColor : "#94a3b8"} />
                  </View>
                  <View>
                    <Text
                      className="text-[11px] font-black uppercase tracking-wider"
                      style={{ color: active ? "#f8fafc" : "#94a3b8" }}
                    >
                      {p.label}
                    </Text>
                    <Text
                      className="text-[8.5px] font-mono font-bold"
                      style={{ color: active ? p.needleColor : "#475569" }}
                    >
                      {maxTick} {unitLabel}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View className="px-4">
            {/* Permission / GPS Disabled Banners */}
            {locationGranted === false && (
              <TouchableOpacity
                onPress={requestForegroundLocation}
                className="bg-amber-500/12 border border-amber-500/40 rounded-2xl p-3.5 mb-3.5 flex-row items-center gap-3"
              >
                <AlertTriangle size={18} color="#f59e0b" />
                <View className="flex-1">
                  <Text className="text-amber-300 font-bold text-xs">Precise Location Needed</Text>
                  <Text className="text-amber-200/80 text-[10px] mt-0.5">
                    Tap to grant GPS access for real-time speed and distance.
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {locationGranted && !servicesEnabled && (
              <View className="bg-rose-500/12 border border-rose-500/40 rounded-2xl p-3.5 mb-3.5 flex-row items-center gap-3">
                <MapPin size={18} color="#f43f5e" />
                <View className="flex-1">
                  <Text className="text-rose-300 font-bold text-xs">Device Location Off</Text>
                  <Text className="text-rose-200/80 text-[10px] mt-0.5">
                    Enable GPS / Location in Android quick settings to start tracking.
                  </Text>
                </View>
              </View>
            )}

            {/* Hero Gauge Card — Carbon-weave cockpit plate */}
            <View
              className="rounded-[28px] mb-3 shadow-2xl relative overflow-hidden"
              style={{
                backgroundColor: "rgba(8, 12, 24, 0.84)",
                borderWidth: 1,
                borderColor: `${profile.accentColor}48`,
              }}
            >
              {/* Full-bleed diagonal carbon-weave pattern + mode glow (outside padding box) */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg width="100%" height="100%" preserveAspectRatio="none">
                  <Defs>
                    <Pattern id={`carbonWeave-${mode}`} width="14" height="14" patternUnits="userSpaceOnUse">
                      <Line
                        x1="0"
                        y1="14"
                        x2="14"
                        y2="0"
                        stroke={profile.accentColor}
                        strokeOpacity="0.1"
                        strokeWidth="1"
                      />
                      <Line x1="0" y1="0" x2="14" y2="14" stroke="#94a3b8" strokeOpacity="0.045" strokeWidth="0.8" />
                    </Pattern>
                    <RadialGradient id={`motionCardGlow-${mode}`} cx="50%" cy="40%" rx="68%" ry="58%">
                      <Stop
                        offset="0%"
                        stopColor={profile.accentColor}
                        stopOpacity={isRecording && !snapshot.isAutoPaused ? "0.3" : "0.16"}
                      />
                      <Stop offset="65%" stopColor={profile.gradientStops[2]} stopOpacity="0.05" />
                      <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100%" height="100%" fill={`url(#carbonWeave-${mode})`} />
                  <Rect x="0" y="0" width="100%" height="100%" fill={`url(#motionCardGlow-${mode})`} />
                </Svg>
              </View>

              <View className="px-3.5 pt-3 pb-3 items-center">
                {/* Top Telemetry Pills inside Gauge Card */}
                <View className="w-full flex-row items-center justify-between px-0.5">
                  <View
                    className="flex-row items-center gap-1.5 px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: "rgba(2, 6, 23, 0.78)",
                      borderWidth: 1,
                      borderColor: `${gpsQuality.color}44`,
                    }}
                  >
                    <View className="w-2 h-2 rounded-full" style={{ backgroundColor: gpsQuality.color }} />
                    <Text className="text-[10px] font-mono font-bold" style={{ color: gpsQuality.color }}>
                      {gpsQuality.label}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1.5">
                    {snapshot.isBackgroundActive && isActive && (
                      <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40">
                        <ShieldCheck size={10} color="#10b981" />
                        <Text className="text-[9px] font-black text-emerald-400 uppercase">BG</Text>
                      </View>
                    )}
                    <View
                      className="flex-row items-center gap-1 px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: "rgba(2, 6, 23, 0.78)",
                        borderWidth: 1,
                        borderColor: "rgba(148, 163, 184, 0.2)",
                      }}
                    >
                      <Compass size={10} color={profile.needleColor} />
                      <Text className="text-[10px] font-mono font-bold text-slate-300">
                        {formatHeading(snapshot.headingDeg)}
                      </Text>
                    </View>
                  </View>
                </View>

                <MotionGauge
                  mode={mode}
                  speed={displaySpeed}
                  ticks={ticks}
                  unit={unitLabel}
                  formatValue={gaugeFormatValue}
                  gradientStops={profile.gradientStops}
                  needleColor={profile.needleColor}
                  accentColor={profile.accentColor}
                  size={238}
                  subLabel={subLabel}
                  subLabelColor={subLabelColor}
                />

                {/* Live Speed Sparkline Strip (shown once recording or samples exist) */}
                {(sparkData.length >= 2 || isRecording) && (
                  <View
                    className="w-full max-w-[220px] h-9 rounded-xl items-center justify-center px-3 -mt-1 mb-2"
                    style={{
                      backgroundColor: "rgba(2, 6, 23, 0.58)",
                      borderWidth: 1,
                      borderColor: `${profile.accentColor}26`,
                    }}
                  >
                    {sparkData.length >= 2 ? (
                      <Sparkline data={sparkData} color={profile.needleColor} max={sparkMax} />
                    ) : (
                      <Text className="text-[9px] font-bold uppercase tracking-[1.5px]" style={{ color: "#64748b" }}>
                        Tracking live GPS motion…
                      </Text>
                    )}
                  </View>
                )}

                {/* Action Controls */}
                <View className="flex-row items-center gap-2 mt-1">
                  {!isActive ? (
                    <TouchableOpacity
                      onPress={handleStartRecording}
                      disabled={isSaving}
                      className="flex-row items-center justify-center gap-2 px-9 py-2.5 rounded-full shadow-lg"
                      style={{
                        backgroundColor: profile.accentColor,
                        borderWidth: 1,
                        borderColor: profile.needleColor,
                      }}
                    >
                      <Play size={14} color="#020617" fill="#020617" />
                      <Text className="text-slate-950 font-black text-xs uppercase tracking-wider">Start Trip</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <TouchableOpacity
                        onPress={isRecording ? handlePauseRecording : handleResumeRecording}
                        className="flex-row items-center justify-center gap-1.5 px-5 py-2.5 rounded-full"
                        style={{
                          backgroundColor: "rgba(15, 23, 42, 0.9)",
                          borderWidth: 1,
                          borderColor: isRecording ? "rgba(148, 163, 184, 0.3)" : `${profile.needleColor}88`,
                        }}
                      >
                        {isRecording ? (
                          <>
                            <Pause size={14} color="#f8fafc" />
                            <Text className="text-slate-50 font-extrabold text-xs uppercase tracking-wider">Pause</Text>
                          </>
                        ) : (
                          <>
                            <Play size={14} color={profile.needleColor} fill={profile.needleColor} />
                            <Text
                              className="font-extrabold text-xs uppercase tracking-wider"
                              style={{ color: profile.needleColor }}
                            >
                              Resume
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleStopAndSave}
                        disabled={isSaving}
                        className="flex-row items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-emerald-500 active:bg-emerald-600"
                      >
                        {isSaving ? (
                          <ActivityIndicator size="small" color="#020617" />
                        ) : (
                          <>
                            <Square size={13} color="#020617" fill="#020617" />
                            <Text className="text-slate-950 font-black text-xs uppercase tracking-wider">Save</Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleDiscardTrip}
                        accessibilityLabel="Discard trip"
                        className="p-2.5 rounded-full bg-rose-500/15 border border-rose-500/40 active:bg-rose-500/25"
                      >
                        <RotateCcw size={14} color="#f43f5e" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>

                {/* Quick Option Chips */}
                <View className="flex-row flex-wrap justify-center items-center gap-2 mt-2.5">
                  <TouchableOpacity
                    onPress={() => handleToggleAutoPause(!settings.motionAutoPause)}
                    className="px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: settings.motionAutoPause ? `${profile.accentColor}22` : "rgba(2, 6, 23, 0.7)",
                      borderWidth: 1,
                      borderColor: settings.motionAutoPause ? `${profile.needleColor}66` : "rgba(51, 65, 85, 0.8)",
                    }}
                  >
                    <Text
                      className="text-[9.5px] font-bold uppercase tracking-wider"
                      style={{ color: settings.motionAutoPause ? profile.needleColor : "#64748b" }}
                    >
                      Auto-Pause {settings.motionAutoPause ? "On" : "Off"}
                    </Text>
                  </TouchableOpacity>

                  {!bgLocationGranted && (
                    <TouchableOpacity
                      onPress={requestBackgroundLocation}
                      className="px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-slate-700 active:bg-slate-800"
                    >
                      <Text className="text-[9.5px] font-bold text-slate-300 uppercase tracking-wider">
                        Enable Screen-Off GPS
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            {/* Primary Trip Pair: Distance & Elapsed */}
            <View className="flex-row gap-3 mb-3">
              <View
                className="flex-1 rounded-[24px] p-4 relative overflow-hidden"
                style={{
                  backgroundColor: "rgba(10, 16, 30, 0.88)",
                  borderWidth: 1,
                  borderColor: `${profile.accentColor}38`,
                }}
              >
                <Svg
                  pointerEvents="none"
                  style={{ position: "absolute", top: 0, right: 0, width: 120, height: 100 }}
                  width="120"
                  height="100"
                >
                  <Defs>
                    <RadialGradient id={`distGlow-${mode}`} cx="90%" cy="10%" rx="85%" ry="85%">
                      <Stop offset="0%" stopColor={profile.accentColor} stopOpacity="0.28" />
                      <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <Rect width="120" height="100" fill={`url(#distGlow-${mode})`} />
                </Svg>

                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.4px]">Distance</Text>
                  <View
                    className="w-7 h-7 rounded-full items-center justify-center"
                    style={{
                      backgroundColor: `${profile.accentColor}22`,
                      borderWidth: 1,
                      borderColor: `${profile.needleColor}40`,
                    }}
                  >
                    <Navigation size={13} color={profile.needleColor} />
                  </View>
                </View>

                <View className="flex-row items-baseline gap-1.5">
                  <Text className="text-white font-black font-mono text-[26px] tracking-tight" numberOfLines={1}>
                    {dist.value}
                  </Text>
                  <Text className="text-xs font-bold uppercase" style={{ color: profile.needleColor }}>
                    {dist.unit}
                  </Text>
                </View>

                <Text className="text-[10px] font-mono font-semibold text-slate-500 mt-1.5">
                  Step {formatDistance(profile.milestoneDistanceM, unit).value}{" "}
                  {formatDistance(profile.milestoneDistanceM, unit).unit} alert
                </Text>
              </View>

              <View
                className="flex-1 rounded-[24px] p-4 relative overflow-hidden"
                style={{
                  backgroundColor: "rgba(10, 16, 30, 0.88)",
                  borderWidth: 1,
                  borderColor: "rgba(45, 212, 191, 0.24)",
                }}
              >
                <Svg
                  pointerEvents="none"
                  style={{ position: "absolute", top: 0, right: 0, width: 120, height: 100 }}
                  width="120"
                  height="100"
                >
                  <Defs>
                    <RadialGradient id="timeGlow" cx="90%" cy="10%" rx="85%" ry="85%">
                      <Stop offset="0%" stopColor="#14b8a6" stopOpacity="0.25" />
                      <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <Rect width="120" height="100" fill="url(#timeGlow)" />
                </Svg>

                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.4px]">Elapsed</Text>
                  <View className="w-7 h-7 rounded-full items-center justify-center bg-teal-500/15 border border-teal-400/30">
                    <Clock size={13} color="#2dd4bf" />
                  </View>
                </View>

                <Text className="text-white font-black font-mono text-[26px] tracking-tight" numberOfLines={1}>
                  {formatDuration(elapsedMs)}
                </Text>

                <Text className="text-[10px] font-mono font-semibold text-teal-400/80 mt-1.5" numberOfLines={1}>
                  {settings.motionAutoPause && snapshot.movingMs > 0
                    ? `Moving ${formatDuration(snapshot.movingMs)}`
                    : isRecording
                      ? "Live timer"
                      : "Trip duration"}
                </Text>
              </View>
            </View>

            {/* Unified 2x2 Frosted Instrument Console */}
            <View
              className="rounded-[24px] mb-5 overflow-hidden"
              style={{
                backgroundColor: "rgba(10, 16, 30, 0.86)",
                borderWidth: 1,
                borderColor: "rgba(148, 163, 184, 0.14)",
              }}
            >
              {/* Top Row */}
              <View
                className="flex-row"
                style={{ borderBottomWidth: 1, borderBottomColor: "rgba(148, 163, 184, 0.1)" }}
              >
                <View
                  className="flex-1 p-4"
                  style={{ borderRightWidth: 1, borderRightColor: "rgba(148, 163, 184, 0.1)" }}
                >
                  <View className="flex-row items-center gap-2 mb-2">
                    <View className="w-6 h-6 rounded-lg items-center justify-center bg-indigo-500/15">
                      <TrendingUp size={12} color="#818cf8" />
                    </View>
                    <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.2px]">Avg Speed</Text>
                  </View>
                  <View className="flex-row items-baseline gap-1">
                    <Text className="text-slate-50 font-black font-mono text-xl">
                      {formatSpeedValue(avgSpeedMps, unit)}
                    </Text>
                    <Text className="text-[11px] font-semibold text-indigo-300/80">{unitLabel}</Text>
                  </View>
                  {mode === "run" && avgSpeedMps > 0 ? (
                    <Text className="text-[10px] text-indigo-300/75 font-mono mt-0.5">
                      {avgPace.value} {avgPace.unit}
                    </Text>
                  ) : null}
                </View>

                <View className="flex-1 p-4">
                  <View className="flex-row items-center gap-2 mb-2">
                    <View className="w-6 h-6 rounded-lg items-center justify-center bg-amber-500/15">
                      <Gauge size={12} color="#fbbf24" />
                    </View>
                    <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.2px]">Max Speed</Text>
                  </View>
                  <View className="flex-row items-baseline gap-1">
                    <Text className="text-slate-50 font-black font-mono text-xl">
                      {formatSpeedValue(snapshot.maxSpeedMps, unit)}
                    </Text>
                    <Text className="text-[11px] font-semibold text-amber-300/80">{unitLabel}</Text>
                  </View>
                  <Text className="text-[10px] text-slate-500 font-mono mt-0.5">Session peak</Text>
                </View>
              </View>

              {/* Bottom Row */}
              <View className="flex-row">
                <View
                  className="flex-1 p-4"
                  style={{ borderRightWidth: 1, borderRightColor: "rgba(148, 163, 184, 0.1)" }}
                >
                  <View className="flex-row items-center gap-2 mb-2">
                    <View className="w-6 h-6 rounded-lg items-center justify-center bg-emerald-500/15">
                      <Compass size={12} color="#34d399" />
                    </View>
                    <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.2px]">
                      {mode === "train" || mode === "car" ? "Heading" : "Pace"}
                    </Text>
                  </View>
                  {mode === "train" || mode === "car" ? (
                    <Text className="text-slate-50 font-black font-mono text-xl" numberOfLines={1}>
                      {formatHeading(snapshot.headingDeg)}
                    </Text>
                  ) : (
                    <View className="flex-row items-baseline gap-1">
                      <Text className="text-slate-50 font-black font-mono text-xl">{pace.value}</Text>
                      <Text className="text-[10px] font-semibold text-emerald-300/80">{pace.unit}</Text>
                    </View>
                  )}
                  <Text className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {mode === "train" || mode === "car" ? "Compass bearing" : "Current split"}
                  </Text>
                </View>

                <View className="flex-1 p-4">
                  <View className="flex-row items-center gap-2 mb-2">
                    <View className="w-6 h-6 rounded-lg items-center justify-center bg-purple-500/15">
                      <Mountain size={12} color="#c084fc" />
                    </View>
                    <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-[1.2px]">Elevation</Text>
                  </View>
                  <Text className="text-slate-50 font-black font-mono text-xl" numberOfLines={1}>
                    +{formatElevation(snapshot.elevationGainM, unit)}
                  </Text>
                  <Text className="text-[10px] text-purple-300/80 font-mono mt-0.5" numberOfLines={1}>
                    {snapshot.currentAltitudeM !== null
                      ? `Alt ${formatElevation(snapshot.currentAltitudeM, unit)}`
                      : "Total climb"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Trip History Filter & CSV Export */}
            {totalTripsCount > 0 && (
              <View className="flex-row items-center justify-between mb-3 gap-2">
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, paddingRight: 4 }}
                  className="flex-1"
                >
                  {FILTER_OPTIONS.map((f) => {
                    const active = tripFilter === f.id;
                    const chipColor = f.id === "all" ? "#38bdf8" : getMotionProfile(f.id).needleColor;
                    return (
                      <TouchableOpacity
                        key={f.id}
                        onPress={() => setTripFilter(f.id)}
                        className="px-3 py-1.5 rounded-full"
                        style={{
                          backgroundColor: active ? `${chipColor}24` : "rgba(15, 23, 42, 0.78)",
                          borderWidth: 1,
                          borderColor: active ? `${chipColor}99` : "rgba(51, 65, 85, 0.7)",
                        }}
                      >
                        <Text
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: active ? chipColor : "#94a3b8" }}
                        >
                          {f.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <TouchableOpacity
                  onPress={handleExportTripsCsv}
                  className="px-2.5 py-1.5 rounded-full bg-slate-900/85 border border-slate-700/80 flex-row items-center gap-1"
                >
                  <Share2 size={11} color="#38bdf8" />
                  <Text className="text-[10px] font-bold text-sky-400 uppercase">CSV</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Saved Trips List */}
            {trips.length > 0 ? (
              <View style={{ gap: 10 }}>
                <View className="flex-row justify-between items-center px-1">
                  <Text className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                    Saved Trips ({totalFilteredCount})
                  </Text>
                  <TouchableOpacity onPress={handleClearTrips} className="px-2 py-1">
                    <Text className="text-[10px] font-bold text-rose-400 uppercase tracking-widest">Clear All</Text>
                  </TouchableOpacity>
                </View>

                {trips.map((trip) => {
                  const tMode: MotionMode =
                    trip.mode === "run" || trip.mode === "bike" || trip.mode === "car" || trip.mode === "train"
                      ? trip.mode
                      : "cycle";
                  const tProfile = getMotionProfile(tMode);
                  const tDist = formatDistance(trip.distanceM, unit);
                  const dateLabel =
                    new Date(trip.startedAt).toLocaleDateString([], { month: "short", day: "numeric" }) +
                    " " +
                    new Date(trip.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                  return (
                    <View
                      key={trip.id}
                      className="rounded-2xl p-4 flex-row items-center justify-between shadow-md overflow-hidden"
                      style={{
                        backgroundColor: "rgba(12, 18, 34, 0.86)",
                        borderWidth: 1,
                        borderColor: `${tProfile.accentColor}2E`,
                        borderLeftWidth: 3.5,
                        borderLeftColor: tProfile.needleColor,
                      }}
                    >
                      <View className="flex-1 pr-3">
                        <View className="flex-row items-center gap-2">
                          <View className="p-1 rounded-md" style={{ backgroundColor: `${tProfile.accentColor}24` }}>
                            <ModeIcon mode={tMode} size={12} color={tProfile.needleColor} />
                          </View>
                          <Text
                            className="font-black text-xs uppercase tracking-wider"
                            style={{ color: tProfile.needleColor }}
                          >
                            {tMode}
                          </Text>
                          <Text className="text-slate-500 text-[10px]">• {dateLabel}</Text>
                        </View>
                        <Text className="text-slate-300 text-[11px] font-mono mt-1.5">
                          {tDist.value} {tDist.unit} • {formatDuration(trip.durationMs)} • +
                          {formatElevation(trip.elevationGainM, unit)}
                        </Text>
                      </View>

                      <View className="flex-row items-center gap-2.5">
                        <View className="items-end">
                          <Text className="text-slate-50 font-black font-mono text-xs">
                            {formatSpeedValue(trip.avgSpeedMps, unit)} {unitLabel}
                          </Text>
                          <Text className="text-slate-500 font-mono text-[9px] mt-0.5">
                            Max {formatSpeedValue(trip.maxSpeedMps, unit)}
                          </Text>
                        </View>

                        {trip.pointsCount > 0 && (
                          <TouchableOpacity
                            onPress={() => handleShareTripGpx(trip)}
                            accessibilityLabel="Export GPX"
                            style={{ padding: 4 }}
                          >
                            <Share2 size={14} color="#38bdf8" />
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          onPress={() => handleDeleteTrip(trip.id)}
                          accessibilityLabel="Delete trip"
                          style={{ padding: 4 }}
                        >
                          <Trash2 size={14} color="#64748b" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                {totalPages > 1 && (
                  <View className="flex-row items-center justify-between bg-slate-900/85 border border-slate-800 rounded-2xl px-3 py-2 mt-1">
                    <TouchableOpacity
                      onPress={() => goToPage(page - 1)}
                      disabled={page <= 1}
                      className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                        page <= 1
                          ? "border-slate-800/50 bg-slate-950/30 opacity-40"
                          : "border-slate-700 bg-slate-950 active:bg-slate-800"
                      }`}
                    >
                      <ChevronLeft size={14} color="#38bdf8" />
                      <Text className="text-[11px] font-bold text-slate-200">Prev</Text>
                    </TouchableOpacity>

                    <Text className="text-[11px] font-mono font-bold text-slate-400">
                      Page {page} / {totalPages}
                    </Text>

                    <TouchableOpacity
                      onPress={() => goToPage(page + 1)}
                      disabled={page >= totalPages}
                      className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                        page >= totalPages
                          ? "border-slate-800/50 bg-slate-950/30 opacity-40"
                          : "border-slate-700 bg-slate-950 active:bg-slate-800"
                      }`}
                    >
                      <Text className="text-[11px] font-bold text-slate-200">Next</Text>
                      <ChevronRight size={14} color="#38bdf8" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : (
              <View
                className="rounded-3xl p-6 items-center justify-center"
                style={{
                  backgroundColor: "rgba(12, 18, 34, 0.72)",
                  borderWidth: 1,
                  borderColor: "rgba(148, 163, 184, 0.14)",
                }}
              >
                <Text className="text-slate-400 text-xs font-bold uppercase tracking-wider">No Saved Trips Yet</Text>
                <Text className="text-slate-500 text-[10px] mt-1 text-center">
                  Tap Start Trip to record a run, cycle, bike, car, or train journey.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>

      {/* Fullscreen HUD Mode (with optional Mirror toggle for windshield reflection) */}
      <Modal visible={isHudMode} animationType="fade" onRequestClose={() => setIsHudMode(false)}>
        <View
          className="flex-1 bg-black items-center justify-center"
          style={{
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20),
          }}
        >
          <TouchableOpacity
            onPress={() => setIsHudMirrored((prev) => !prev)}
            style={{
              position: "absolute",
              top: Math.max(insets.top, 16) + 8,
              left: Math.max(insets.left, 16) + 4,
              backgroundColor: isHudMirrored ? `${profile.accentColor}28` : "#0f172a",
              borderColor: isHudMirrored ? `${profile.needleColor}99` : "#1e293b",
              borderWidth: 1,
            }}
            className="flex-row items-center gap-2 px-3.5 py-2.5 rounded-full"
            accessibilityLabel={isHudMirrored ? "Turn mirror mode off" : "Turn mirror mode on"}
          >
            <FlipHorizontal2 size={15} color={isHudMirrored ? profile.needleColor : "#94a3b8"} />
            <Text
              className="text-[11px] font-black uppercase tracking-wider"
              style={{ color: isHudMirrored ? profile.needleColor : "#cbd5e1" }}
            >
              Mirror {isHudMirrored ? "On" : "Off"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsHudMode(false)}
            style={{
              position: "absolute",
              top: Math.max(insets.top, 16) + 8,
              right: Math.max(insets.right, 16) + 4,
            }}
            className="p-3 rounded-full bg-slate-900 border border-slate-800"
            accessibilityLabel="Close HUD Mode"
          >
            <X size={20} color="#94a3b8" />
          </TouchableOpacity>

          <View
            style={{
              transform: [{ scaleX: isHudMirrored ? -1 : 1 }],
              alignItems: "center",
              width: "100%",
            }}
          >
            <Text className="text-xs font-black uppercase tracking-[4px] mb-2" style={{ color: profile.needleColor }}>
              {profile.label} HUD • {gpsQuality.label}
            </Text>
            <Text
              className="font-black font-mono text-white"
              style={{
                fontSize: 124,
                lineHeight: 136,
                textShadowColor: `${profile.accentColor}AA`,
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 26,
              }}
            >
              {formatSpeedValue(snapshot.currentSpeedMps, unit)}
            </Text>
            <Text className="text-2xl font-black uppercase tracking-widest mt-1" style={{ color: profile.needleColor }}>
              {unitLabel}
            </Text>
            <View className="w-72 h-3 bg-slate-900 rounded-full overflow-hidden mt-5 border border-slate-800">
              <View
                style={{
                  width: `${Math.max(4, Math.min(100, speedRatio * 100))}%`,
                  height: "100%",
                  backgroundColor: profile.needleColor,
                }}
              />
            </View>
            <View className="flex-row gap-8 mt-8">
              <View className="items-center">
                <Text className="text-slate-500 text-xs font-bold uppercase">Distance</Text>
                <Text className="text-white font-mono font-black text-2xl mt-0.5">
                  {dist.value} {dist.unit}
                </Text>
              </View>
              <View className="items-center">
                <Text className="text-slate-500 text-xs font-bold uppercase">Max</Text>
                <Text className="text-white font-mono font-black text-2xl mt-0.5">
                  {formatSpeedValue(snapshot.maxSpeedMps, unit)}
                </Text>
              </View>
              <View className="items-center">
                <Text className="text-slate-500 text-xs font-bold uppercase">Time</Text>
                <Text className="text-white font-mono font-black text-2xl mt-0.5">{formatDuration(elapsedMs)}</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
