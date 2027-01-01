import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Activity, Pause, Play, RotateCcw } from "lucide-react-native";
import { EmptyState, SectionHeader, SignalGraph, StatusBadge, useTheme } from "../../../design-system";
import {
  addSensorReadingListener,
  getSensorCatalog,
  isNativeSensorLabSupported,
  startSensorListening,
  stopSensorListening,
  type SensorCatalogEntry,
  type SensorReading,
} from "../../../../modules/sensor-lab";

const MAX_SAMPLES = 40;

export function SensorsPanel() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const catalog = useMemo(() => getSensorCatalog(), []);
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<SensorCatalogEntry | null>(null);
  const [paused, setPaused] = useState(false);
  const [reading, setReading] = useState<SensorReading | null>(null);
  const [samples, setSamples] = useState<number[]>([]);

  const visibleSensors = useMemo(() => {
    const list = showAll ? catalog : catalog.filter((s) => s.featured);
    return list.length > 0 ? list : catalog;
  }, [catalog, showAll]);

  useEffect(() => {
    if (!selected || paused || !isNativeSensorLabSupported) {
      stopSensorListening();
      return;
    }
    const ok = startSensorListening(selected.type, Math.max(50_000, selected.minDelayUs || 100_000));
    if (!ok) return;

    const sub = addSensorReadingListener((next) => {
      if (next.type !== selected.type) return;
      setReading(next);
      setSamples((prev) => {
        const updated = [...prev, next.magnitude];
        return updated.length > MAX_SAMPLES ? updated.slice(updated.length - MAX_SAMPLES) : updated;
      });
    });

    return () => {
      sub.remove();
      stopSensorListening();
    };
  }, [selected, paused]);

  const handleSelectSensor = (sensor: SensorCatalogEntry) => {
    if (selected?.type === sensor.type) {
      setSelected(null);
      setReading(null);
      setSamples([]);
      setPaused(false);
      return;
    }
    setSelected(sensor);
    setReading(null);
    setSamples([]);
    setPaused(false);
  };

  if (!isNativeSensorLabSupported) {
    return (
      <EmptyState
        title="Sensor laboratory unavailable"
        description="Android SensorManager APIs require the native NetPilotSensorLab TurboModule on Android. No simulated sensor data is shown."
        iconNode={<Activity size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
      />
    );
  }

  if (catalog.length === 0) {
    return (
      <EmptyState
        title="No hardware sensors reported"
        description="SensorManager returned an empty sensor catalog on this device."
        iconNode={<Activity size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
      />
    );
  }

  return (
    <View style={{ gap: spacing.md }}>
      {/* Live Sensor Card (when selected) */}
      {selected ? (
        <View
          style={{
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.accentPrimary,
            borderRadius: radius.card,
            padding: spacing.md,
            gap: spacing.sm,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.sm,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[type("sectionTitle"), { color: colors.textPrimary }]} numberOfLines={1}>
                {selected.label}
              </Text>
              <Text style={[type("captionMono"), { color: colors.textMuted }]} numberOfLines={1}>
                {`${selected.vendor} · ${selected.powerMa.toFixed(2)} mA`}
              </Text>
            </View>
            <View style={{ flexShrink: 0 }}>
              <StatusBadge
                label={paused ? "Paused" : (reading?.accuracy ?? "Starting")}
                tone={paused ? "warning" : "accent"}
              />
            </View>
          </View>

          {reading ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md }}>
              {reading.values.slice(0, 4).map((val, idx) => (
                <View key={idx} style={{ minWidth: 68 }}>
                  <Text style={[type("caption"), { color: colors.textMuted }]}>
                    {reading.values.length === 1 ? "Value" : ["X", "Y", "Z", "W"][idx]}
                  </Text>
                  <Text style={[type("monoValue"), { color: colors.textPrimary }]}>{val.toFixed(2)}</Text>
                </View>
              ))}
              <View style={{ minWidth: 72 }}>
                <Text style={[type("caption"), { color: colors.textMuted }]}>{`Mag (${selected.unit})`}</Text>
                <Text style={[type("monoValue"), { color: colors.accentPrimary }]}>{reading.magnitude.toFixed(2)}</Text>
              </View>
            </View>
          ) : (
            <Text style={[type("caption"), { color: colors.textMuted }]}>Waiting for sensor events…</Text>
          )}

          {samples.length >= 2 ? (
            <SignalGraph primary={samples} primaryLabel={selected.label} unit={selected.unit} height={116} />
          ) : null}

          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <TouchableOpacity
              onPress={() => setPaused((p) => !p)}
              accessibilityRole="button"
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs + 2,
                minHeight: layout.touchTargetMin - 6,
                backgroundColor: colors.bgCanvas,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
              }}
            >
              {paused ? (
                <Play size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              ) : (
                <Pause size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              )}
              <Text style={[type("label"), { color: colors.textPrimary }]}>{paused ? "Resume" : "Pause"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSamples([])}
              accessibilityRole="button"
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs + 2,
                minHeight: layout.touchTargetMin - 6,
                backgroundColor: colors.bgCanvas,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
              }}
            >
              <RotateCcw size={14} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("label"), { color: colors.textSecondary }]}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
        <SectionHeader
          title={`Sensors (${visibleSensors.length} of ${catalog.length})`}
          meta="Tap a sensor to stream live readings"
        />
        <TouchableOpacity
          onPress={() => setShowAll((prev) => !prev)}
          accessibilityRole="button"
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            backgroundColor: colors.bgSurface,
            flexShrink: 0,
          }}
        >
          <Text style={[type("caption"), { color: colors.accentPrimary }]}>{showAll ? "Featured" : "Show all"}</Text>
        </TouchableOpacity>
      </View>

      {/* Compact hairline catalog list */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        {visibleSensors.map((sensor, idx) => {
          const isActive = selected?.type === sensor.type;
          return (
            <TouchableOpacity
              key={`${sensor.type}-${sensor.name}`}
              onPress={() => handleSelectSensor(sensor)}
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm + 2,
                backgroundColor: isActive ? colors.accentSoft : "transparent",
                borderBottomWidth: idx < visibleSensors.length - 1 ? 1 : 0,
                borderBottomColor: colors.borderHairline,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                  {sensor.label}
                </Text>
                <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                  {`${sensor.vendor} · max ${sensor.maxRange.toFixed(1)} ${sensor.unit}`}
                </Text>
              </View>
              <View style={{ flexShrink: 0 }}>
                <StatusBadge label={isActive ? "Active" : sensor.unit} tone={isActive ? "accent" : "neutral"} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
