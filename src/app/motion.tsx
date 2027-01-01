import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlertTriangle,
  Bike,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  FlipHorizontal2,
  Footprints,
  Gauge,
  MapPin,
  Mountain,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldCheck,
  Square,
  TrainFront,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react-native";
import { ScreenShell, SectionHeader, StatusBadge, useTheme } from "../design-system";
import { MotionGauge } from "../features/motion/components/MotionGauge";
import { Sparkline } from "../features/speed/components/Charts";
import { useMotionViewModel } from "../features/motion/useMotionViewModel";
import { type MotionTripFilter } from "../database/motionTripsRepo";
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
} from "../utils/motionMath";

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
  const { colors, icon, layout, radius, spacing, type } = useTheme();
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
    ? "Auto-paused · Waiting for motion"
    : mode === "run" && isRecording
      ? `${pace.value} ${pace.unit} · REC ${formatDuration(elapsedMs)}`
      : isRecording
        ? `Recording · ${formatDuration(elapsedMs)}`
        : isPaused
          ? `Paused · ${formatDuration(elapsedMs)}`
          : `${profile.subtitle} · ${unitLabel}`;
  const subLabelTone = snapshot.isAutoPaused ? "warning" : isRecording ? "accent" : "default";

  const cardStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
  };

  return (
    <ScreenShell edges={["bottom", "left", "right"]}>
      {/* Mode rail + HUD trigger */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs + 2, paddingRight: spacing.xs }}
          style={{ flex: 1 }}
        >
          {MOTION_MODE_LIST.map((p) => {
            const active = mode === p.id;
            const maxTick = p.ticksByUnit[unit][p.ticksByUnit[unit].length - 1];
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => handleSelectMode(p.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs + 2,
                  paddingHorizontal: spacing.md,
                  minHeight: layout.touchTargetMin - 4,
                  borderRadius: radius.control,
                  backgroundColor: active ? colors.accentSoft : colors.bgSurface,
                  borderWidth: 1,
                  borderColor: active ? colors.accentPrimary : colors.borderHairline,
                }}
              >
                <ModeIcon
                  mode={p.id}
                  size={icon.inline - 2}
                  color={active ? colors.accentPrimary : colors.textSecondary}
                />
                <View>
                  <Text
                    style={[
                      type("caption"),
                      { color: active ? colors.accentPrimary : colors.textPrimary, fontWeight: "600" },
                    ]}
                  >
                    {p.label}
                  </Text>
                  <Text style={[type("captionMono"), { color: colors.textMuted }]}>
                    {maxTick} {unitLabel}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          onPress={() => setIsHudMode(true)}
          accessibilityRole="button"
          accessibilityLabel="Open fullscreen HUD mode"
          style={{
            minHeight: layout.touchTargetMin - 4,
            paddingHorizontal: spacing.md,
            borderRadius: radius.control,
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.accentPrimary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type("caption"), { color: colors.accentPrimary, fontWeight: "700" }]}>HUD</Text>
        </TouchableOpacity>
      </View>

      {/* Permission / GPS Disabled Banners */}
      {locationGranted === false ? (
        <TouchableOpacity
          onPress={requestForegroundLocation}
          accessibilityRole="button"
          style={{
            ...cardStyle,
            backgroundColor: colors.statusWarningSoft,
            borderColor: colors.statusWarning,
            padding: spacing.md,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <AlertTriangle size={icon.row} color={colors.statusWarning} strokeWidth={icon.strokeWidth} />
          <View style={{ flex: 1 }}>
            <Text style={[type("label"), { color: colors.statusWarning }]}>Precise location needed</Text>
            <Text style={[type("caption"), { color: colors.textPrimary }]}>
              Tap to grant GPS access for real-time speed and distance.
            </Text>
          </View>
        </TouchableOpacity>
      ) : null}

      {locationGranted && !servicesEnabled ? (
        <View
          style={{
            ...cardStyle,
            backgroundColor: colors.statusDangerSoft,
            borderColor: colors.statusDanger,
            padding: spacing.md,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <MapPin size={icon.row} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
          <View style={{ flex: 1 }}>
            <Text style={[type("label"), { color: colors.statusDanger }]}>Device location off</Text>
            <Text style={[type("caption"), { color: colors.textPrimary }]}>
              Enable GPS / Location in Android quick settings to start tracking.
            </Text>
          </View>
        </View>
      ) : null}

      {/* Hero Matte Gauge Card */}
      <View style={{ ...cardStyle, padding: spacing.lg, gap: spacing.md, alignItems: "center" }}>
        {/* Top telemetry status row */}
        <View style={{ width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <StatusBadge
            label={gpsQuality.label}
            tone={
              gpsQuality.status === "locked"
                ? "success"
                : gpsQuality.status === "fair"
                  ? "accent"
                  : gpsQuality.status === "weak"
                    ? "warning"
                    : "neutral"
            }
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 }}>
            {snapshot.isBackgroundActive && isActive ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <ShieldCheck size={14} color={colors.statusSuccess} strokeWidth={icon.strokeWidth} />
                <StatusBadge label="BG" tone="success" />
              </View>
            ) : null}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: spacing.sm,
                paddingVertical: 3,
                borderRadius: radius.pill,
                backgroundColor: colors.bgElevated,
                borderWidth: 1,
                borderColor: colors.borderHairline,
              }}
            >
              <Compass size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("captionMono"), { color: colors.textPrimary }]}>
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
          size={256}
          subLabel={subLabel}
          subLabelTone={subLabelTone}
        />

        {/* Compact live sparkline when recording or samples exist */}
        {sparkData.length >= 2 || isRecording ? (
          <View
            style={{
              width: "100%",
              maxWidth: 260,
              height: 40,
              borderRadius: radius.control,
              backgroundColor: colors.bgSubtle,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: spacing.sm,
            }}
          >
            {sparkData.length >= 2 ? (
              <Sparkline data={sparkData} color={colors.accentPrimary} max={sparkMax} />
            ) : (
              <Text style={[type("caption"), { color: colors.textMuted }]}>Tracking live GPS motion…</Text>
            )}
          </View>
        ) : null}

        {/* Recording controls */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs }}>
          {!isActive ? (
            <TouchableOpacity
              onPress={handleStartRecording}
              disabled={isSaving}
              accessibilityRole="button"
              accessibilityLabel="Start trip recording"
              style={{
                minHeight: layout.touchTargetMin,
                paddingHorizontal: spacing.xxxl,
                borderRadius: radius.control,
                backgroundColor: colors.accentPrimary,
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs + 2,
              }}
            >
              <Play size={15} color={colors.textOnAccent} fill={colors.textOnAccent} />
              <Text style={[type("label"), { color: colors.textOnAccent }]}>Start trip</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity
                onPress={isRecording ? handlePauseRecording : handleResumeRecording}
                accessibilityRole="button"
                style={{
                  minHeight: layout.touchTargetMin,
                  paddingHorizontal: spacing.lg,
                  borderRadius: radius.control,
                  backgroundColor: colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: isRecording ? colors.borderHairline : colors.accentPrimary,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs + 2,
                }}
              >
                {isRecording ? (
                  <>
                    <Pause size={15} color={colors.textPrimary} />
                    <Text style={[type("label"), { color: colors.textPrimary }]}>Pause</Text>
                  </>
                ) : (
                  <>
                    <Play size={15} color={colors.accentPrimary} fill={colors.accentPrimary} />
                    <Text style={[type("label"), { color: colors.accentPrimary }]}>Resume</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleStopAndSave}
                disabled={isSaving}
                accessibilityRole="button"
                style={{
                  minHeight: layout.touchTargetMin,
                  paddingHorizontal: spacing.lg,
                  borderRadius: radius.control,
                  backgroundColor: colors.statusSuccess,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs + 2,
                }}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={colors.textOnAccent} />
                ) : (
                  <>
                    <Square size={14} color={colors.textOnAccent} fill={colors.textOnAccent} />
                    <Text style={[type("label"), { color: colors.textOnAccent }]}>Save</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDiscardTrip}
                accessibilityRole="button"
                accessibilityLabel="Discard trip"
                style={{
                  width: layout.touchTargetMin,
                  height: layout.touchTargetMin,
                  borderRadius: radius.control,
                  backgroundColor: colors.statusDangerSoft,
                  borderWidth: 1,
                  borderColor: colors.statusDanger,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <RotateCcw size={16} color={colors.statusDanger} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Quick option pills */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.xs + 2 }}>
          <TouchableOpacity
            onPress={() => handleToggleAutoPause(!settings.motionAutoPause)}
            accessibilityRole="button"
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: 6,
              borderRadius: radius.pill,
              backgroundColor: settings.motionAutoPause ? colors.accentSoft : colors.bgElevated,
              borderWidth: 1,
              borderColor: settings.motionAutoPause ? colors.accentPrimary : colors.borderHairline,
            }}
          >
            <Text
              style={[
                type("caption"),
                { color: settings.motionAutoPause ? colors.accentPrimary : colors.textSecondary, fontWeight: "600" },
              ]}
            >
              Auto-pause {settings.motionAutoPause ? "on" : "off"}
            </Text>
          </TouchableOpacity>

          {!bgLocationGranted ? (
            <TouchableOpacity
              onPress={requestBackgroundLocation}
              accessibilityRole="button"
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: 6,
                borderRadius: radius.pill,
                backgroundColor: colors.bgElevated,
                borderWidth: 1,
                borderColor: colors.borderHairline,
              }}
            >
              <Text style={[type("caption"), { color: colors.textSecondary, fontWeight: "600" }]}>
                Enable screen-off GPS
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Primary trip pair: Distance & Elapsed */}
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <View style={{ ...cardStyle, flex: 1, minWidth: 0, padding: spacing.md, gap: spacing.xs }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[type("caption"), { color: colors.textMuted }]}>Distance</Text>
            <Navigation size={icon.inline - 2} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
            <Text style={[type("metricCard"), { color: colors.textPrimary }]} numberOfLines={1}>
              {dist.value}
            </Text>
            <Text style={[type("caption"), { color: colors.textSecondary }]}>{dist.unit}</Text>
          </View>
          <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
            Step {formatDistance(profile.milestoneDistanceM, unit).value}{" "}
            {formatDistance(profile.milestoneDistanceM, unit).unit}
          </Text>
        </View>

        <View style={{ ...cardStyle, flex: 1, minWidth: 0, padding: spacing.md, gap: spacing.xs }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={[type("caption"), { color: colors.textMuted }]}>Elapsed</Text>
            <Clock size={icon.inline - 2} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
          </View>
          <Text style={[type("metricCard"), { color: colors.textPrimary }]} numberOfLines={1}>
            {formatDuration(elapsedMs)}
          </Text>
          <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
            {settings.motionAutoPause && snapshot.movingMs > 0
              ? `Moving ${formatDuration(snapshot.movingMs)}`
              : isRecording
                ? "Live timer"
                : "Trip duration"}
          </Text>
        </View>
      </View>

      {/* Symmetric 2x2 metrics console */}
      <View style={{ ...cardStyle, overflow: "hidden" }}>
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.borderHairline }}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              padding: spacing.md,
              gap: 2,
              borderRightWidth: 1,
              borderRightColor: colors.borderHairline,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <TrendingUp size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.textMuted }]}>Avg speed</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <Text style={[type("metricCard"), { color: colors.textPrimary }]}>
                {formatSpeedValue(avgSpeedMps, unit)}
              </Text>
              <Text style={[type("caption"), { color: colors.textSecondary }]}>{unitLabel}</Text>
            </View>
            {mode === "run" && avgSpeedMps > 0 ? (
              <Text style={[type("captionMono"), { color: colors.textMuted }]}>
                {avgPace.value} {avgPace.unit}
              </Text>
            ) : null}
          </View>

          <View style={{ flex: 1, minWidth: 0, padding: spacing.md, gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Gauge size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.textMuted }]}>Max speed</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <Text style={[type("metricCard"), { color: colors.textPrimary }]}>
                {formatSpeedValue(snapshot.maxSpeedMps, unit)}
              </Text>
              <Text style={[type("caption"), { color: colors.textSecondary }]}>{unitLabel}</Text>
            </View>
            <Text style={[type("caption"), { color: colors.textMuted }]}>Session peak</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row" }}>
          <View
            style={{
              flex: 1,
              minWidth: 0,
              padding: spacing.md,
              gap: 2,
              borderRightWidth: 1,
              borderRightColor: colors.borderHairline,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Compass size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.textMuted }]}>
                {mode === "train" || mode === "car" ? "Heading" : "Pace"}
              </Text>
            </View>
            {mode === "train" || mode === "car" ? (
              <Text style={[type("metricCard"), { color: colors.textPrimary }]} numberOfLines={1}>
                {formatHeading(snapshot.headingDeg)}
              </Text>
            ) : (
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
                <Text style={[type("metricCard"), { color: colors.textPrimary }]}>{pace.value}</Text>
                <Text style={[type("caption"), { color: colors.textSecondary }]}>{pace.unit}</Text>
              </View>
            )}
            <Text style={[type("caption"), { color: colors.textMuted }]}>
              {mode === "train" || mode === "car" ? "Compass bearing" : "Current split"}
            </Text>
          </View>

          <View style={{ flex: 1, minWidth: 0, padding: spacing.md, gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Mountain size={13} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("caption"), { color: colors.textMuted }]}>Elevation</Text>
            </View>
            <Text style={[type("metricCard"), { color: colors.textPrimary }]} numberOfLines={1}>
              +{formatElevation(snapshot.elevationGainM, unit)}
            </Text>
            <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
              {snapshot.currentAltitudeM !== null
                ? `Alt ${formatElevation(snapshot.currentAltitudeM, unit)}`
                : "Total climb"}
            </Text>
          </View>
        </View>
      </View>

      {/* Saved Trips */}
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <SectionHeader title={`Saved trips (${totalFilteredCount})`} />
          </View>
          {totalTripsCount > 0 ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 }}>
              <TouchableOpacity
                onPress={handleExportTripsCsv}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: spacing.sm + 2,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  backgroundColor: colors.bgSurface,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                }}
              >
                <Share2 size={12} color={colors.accentPrimary} />
                <Text style={[type("caption"), { color: colors.accentPrimary, fontWeight: "600" }]}>CSV</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleClearTrips} accessibilityRole="button" style={{ padding: 6 }}>
                <Text style={[type("caption"), { color: colors.statusDanger, fontWeight: "600" }]}>Clear</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        {totalTripsCount > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs + 2 }}>
            {FILTER_OPTIONS.map((f) => {
              const active = tripFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setTripFilter(f.id)}
                  accessibilityRole="button"
                  style={{
                    paddingHorizontal: spacing.md,
                    paddingVertical: 6,
                    borderRadius: radius.pill,
                    backgroundColor: active ? colors.accentSoft : colors.bgSurface,
                    borderWidth: 1,
                    borderColor: active ? colors.accentPrimary : colors.borderHairline,
                  }}
                >
                  <Text
                    style={[
                      type("caption"),
                      { color: active ? colors.accentPrimary : colors.textSecondary, fontWeight: "600" },
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {trips.length > 0 ? (
          <View style={{ ...cardStyle, overflow: "hidden" }}>
            {trips.map((trip, idx) => {
              const tMode: MotionMode =
                trip.mode === "run" || trip.mode === "bike" || trip.mode === "car" || trip.mode === "train"
                  ? trip.mode
                  : "cycle";
              const tDist = formatDistance(trip.distanceM, unit);
              const dateLabel =
                new Date(trip.startedAt).toLocaleDateString([], { month: "short", day: "numeric" }) +
                " " +
                new Date(trip.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              return (
                <View
                  key={trip.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 4,
                    borderBottomWidth: idx < trips.length - 1 ? 1 : 0,
                    borderBottomColor: colors.borderHairline,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <ModeIcon mode={tMode} size={13} color={colors.accentPrimary} />
                      <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>
                        {getMotionProfile(tMode).label}
                      </Text>
                      <Text style={[type("caption"), { color: colors.textMuted }]}>· {dateLabel}</Text>
                    </View>
                    <Text style={[type("captionMono"), { color: colors.textSecondary }]} numberOfLines={1}>
                      {tDist.value} {tDist.unit} · {formatDuration(trip.durationMs)} · +
                      {formatElevation(trip.elevationGainM, unit)}
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 }}>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={[type("captionMono"), { color: colors.textPrimary, fontWeight: "600" }]}>
                        {formatSpeedValue(trip.avgSpeedMps, unit)} {unitLabel}
                      </Text>
                      <Text style={[type("captionMono"), { color: colors.textMuted }]}>
                        Max {formatSpeedValue(trip.maxSpeedMps, unit)}
                      </Text>
                    </View>
                    {trip.pointsCount > 0 ? (
                      <TouchableOpacity
                        onPress={() => handleShareTripGpx(trip)}
                        accessibilityLabel="Export GPX"
                        style={{ padding: 6 }}
                      >
                        <Share2 size={14} color={colors.accentPrimary} />
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => handleDeleteTrip(trip.id)}
                      accessibilityLabel="Delete trip"
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={14} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ ...cardStyle, padding: spacing.xl, alignItems: "center", gap: 4 }}>
            <Text style={[type("bodyMedium"), { color: colors.textSecondary }]}>No saved trips yet</Text>
            <Text style={[type("caption"), { color: colors.textMuted, textAlign: "center" }]}>
              Tap Start trip to record a run, cycle, bike, car, or train journey.
            </Text>
          </View>
        )}

        {totalPages > 1 ? (
          <View
            style={{
              ...cardStyle,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
            }}
          >
            <TouchableOpacity
              onPress={() => goToPage(page - 1)}
              disabled={page <= 1}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: spacing.sm + 2,
                paddingVertical: 6,
                borderRadius: radius.control,
                backgroundColor: colors.bgElevated,
                opacity: page <= 1 ? 0.4 : 1,
              }}
            >
              <ChevronLeft size={14} color={colors.textPrimary} />
              <Text style={[type("caption"), { color: colors.textPrimary }]}>Prev</Text>
            </TouchableOpacity>

            <Text style={[type("captionMono"), { color: colors.textMuted }]}>
              Page {page} / {totalPages}
            </Text>

            <TouchableOpacity
              onPress={() => goToPage(page + 1)}
              disabled={page >= totalPages}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: spacing.sm + 2,
                paddingVertical: 6,
                borderRadius: radius.control,
                backgroundColor: colors.bgElevated,
                opacity: page >= totalPages ? 0.4 : 1,
              }}
            >
              <Text style={[type("caption"), { color: colors.textPrimary }]}>Next</Text>
              <ChevronRight size={14} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Fullscreen HUD Mode (pure black intentionally for windshield reflection) */}
      <Modal visible={isHudMode} animationType="fade" onRequestClose={() => setIsHudMode(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: "#000000",
            alignItems: "center",
            justifyContent: "center",
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20),
          }}
        >
          <TouchableOpacity
            onPress={() => setIsHudMirrored((prev) => !prev)}
            accessibilityLabel={isHudMirrored ? "Turn mirror mode off" : "Turn mirror mode on"}
            style={{
              position: "absolute",
              top: Math.max(insets.top, 16) + 8,
              left: Math.max(insets.left, 16) + 4,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: spacing.md,
              minHeight: layout.touchTargetMin - 4,
              borderRadius: radius.pill,
              backgroundColor: isHudMirrored ? "#192331" : "#121923",
              borderWidth: 1,
              borderColor: isHudMirrored ? "#4DA3FF" : "#243041",
            }}
          >
            <FlipHorizontal2 size={15} color={isHudMirrored ? "#4DA3FF" : "#94A3B8"} />
            <Text style={[type("caption"), { color: isHudMirrored ? "#4DA3FF" : "#E2E8F0", fontWeight: "600" }]}>
              Mirror {isHudMirrored ? "on" : "off"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsHudMode(false)}
            accessibilityLabel="Close HUD mode"
            style={{
              position: "absolute",
              top: Math.max(insets.top, 16) + 8,
              right: Math.max(insets.right, 16) + 4,
              width: layout.touchTargetMin - 4,
              height: layout.touchTargetMin - 4,
              borderRadius: radius.pill,
              backgroundColor: "#121923",
              borderWidth: 1,
              borderColor: "#243041",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={20} color="#E2E8F0" />
          </TouchableOpacity>

          <View
            style={{
              transform: [{ scaleX: isHudMirrored ? -1 : 1 }],
              alignItems: "center",
              width: "100%",
            }}
          >
            <Text style={[type("label"), { color: "#4DA3FF", marginBottom: spacing.xs }]}>
              {profile.label} HUD · {gpsQuality.label}
            </Text>
            <Text
              style={{
                color: "#F8FAFC",
                fontSize: 120,
                lineHeight: 132,
                fontWeight: "600",
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatSpeedValue(snapshot.currentSpeedMps, unit)}
            </Text>
            <Text style={[type("sectionTitle"), { color: "#4DA3FF", marginTop: 4 }]}>{unitLabel}</Text>
            <View
              style={{
                width: 280,
                height: 8,
                backgroundColor: "#192331",
                borderRadius: radius.bar,
                overflow: "hidden",
                marginTop: spacing.lg,
              }}
            >
              <View
                style={{
                  width: `${Math.max(4, Math.min(100, speedRatio * 100))}%`,
                  height: "100%",
                  backgroundColor: "#4DA3FF",
                }}
              />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.xxxl, marginTop: spacing.xxl }}>
              <View style={{ alignItems: "center" }}>
                <Text style={[type("caption"), { color: "#94A3B8" }]}>Distance</Text>
                <Text style={[type("metricCard"), { color: "#F8FAFC", marginTop: 2 }]}>
                  {dist.value} {dist.unit}
                </Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Text style={[type("caption"), { color: "#94A3B8" }]}>Max</Text>
                <Text style={[type("metricCard"), { color: "#F8FAFC", marginTop: 2 }]}>
                  {formatSpeedValue(snapshot.maxSpeedMps, unit)}
                </Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Text style={[type("caption"), { color: "#94A3B8" }]}>Time</Text>
                <Text style={[type("metricCard"), { color: "#F8FAFC", marginTop: 2 }]}>
                  {formatDuration(elapsedMs)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
