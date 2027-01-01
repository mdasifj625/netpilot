import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Share, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { BookOpen, FileJson, Info, RotateCcw, Share2, Shield, Trash2, Wrench } from "lucide-react-native";
import {
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
  StatusBadge,
  useTheme,
} from "../design-system";
import { useAppStore, type MotionMode, type SpeedUnit, type ThemePreference } from "../store/useAppStore";
import { clearSpeedTestHistory, fetchSpeedTestHistory, historyToCsv } from "../database/speedHistoryRepo";
import { clearMotionTrips, fetchMotionTrips, tripsToCsv } from "../database/motionTripsRepo";
import pkg from "../../package.json";

const THEME_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "amoled", label: "AMOLED" },
  { id: "light", label: "Light" },
  { id: "system", label: "System" },
];

const POLL_OPTIONS: { id: string; label: string; value: number }[] = [
  { id: "2000", label: "2s", value: 2000 },
  { id: "5000", label: "5s", value: 5000 },
  { id: "10000", label: "10s", value: 10000 },
  { id: "30000", label: "30s", value: 30000 },
];

const UNIT_OPTIONS: { id: SpeedUnit; label: string }[] = [
  { id: "kmh", label: "km/h" },
  { id: "mph", label: "mph" },
  { id: "ms", label: "m/s" },
];

const MODE_OPTIONS: { id: MotionMode; label: string }[] = [
  { id: "run", label: "Run" },
  { id: "cycle", label: "Cycle" },
  { id: "bike", label: "Bike" },
  { id: "car", label: "Car" },
  { id: "train", label: "Train" },
];

const PING_PRESETS = ["1.1.1.1", "8.8.8.8", "9.9.9.9", "cloudflare.com"];

function SettingsToggleRow({
  title,
  description,
  value,
  onValueChange,
  isLast = false,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  isLast?: boolean;
}) {
  const { colors, spacing, type } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.md,
        paddingVertical: spacing.sm + 2,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.borderHairline,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.switchTrackOff, true: colors.accentPrimary }}
        thumbColor={value ? colors.switchThumbOn : colors.switchThumbOff}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const { settings, updateSettings, resetSettings } = useAppStore();
  const [pingInput, setPingInput] = useState(settings.customPingTarget);
  const [dlInput, setDlInput] = useState(settings.customDownloadUrl);
  const [ulInput, setUlInput] = useState(settings.customUploadUrl);
  const [recordCount, setRecordCount] = useState<number>(0);
  const [tripCount, setTripCount] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState<"ping" | "server" | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashSaved = (key: "ping" | "server") => {
    setSavedNotice(key);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setSavedNotice(null), 1800);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const loadCount = useCallback(async () => {
    try {
      const [rows, trips] = await Promise.all([fetchSpeedTestHistory(1000), fetchMotionTrips(1000)]);
      setRecordCount(rows.length);
      setTripCount(trips.length);
    } catch {
      setRecordCount(0);
      setTripCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCount();
    }, [loadCount])
  );

  const savePingTarget = (override?: string) => {
    const clean = (override ?? pingInput).trim() || "1.1.1.1";
    updateSettings({ customPingTarget: clean });
    setPingInput(clean);
    flashSaved("ping");
  };

  const saveCustomServer = () => {
    const dl = dlInput.trim();
    const ul = ulInput.trim();
    if ((dl && !/^https:\/\//i.test(dl)) || (ul && !/^https:\/\//i.test(ul))) {
      Alert.alert("HTTPS required", "Custom endpoints must start with https:// (cleartext HTTP is disabled).");
      return;
    }
    updateSettings({
      customDownloadUrl: dl,
      customUploadUrl: ul,
      selectedServerId: dl && ul ? "custom" : "cloudflare-auto",
    });
    flashSaved("server");
  };

  const revertToCloudflare = () => {
    setDlInput("");
    setUlInput("");
    updateSettings({ customDownloadUrl: "", customUploadUrl: "", selectedServerId: "cloudflare-auto" });
    flashSaved("server");
  };

  const handleExportCsv = async () => {
    try {
      const rows = await fetchSpeedTestHistory(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to export", "Run at least one speed test first.");
        return;
      }
      await Share.share({ title: "NetPilot Speed History (CSV)", message: historyToCsv(rows) });
    } catch {
      Alert.alert("Export failed", "Could not share CSV history.");
    }
  };

  const handleExportJson = async () => {
    try {
      const rows = await fetchSpeedTestHistory(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to export", "Run at least one speed test first.");
        return;
      }
      await Share.share({ title: "NetPilot Speed History (JSON)", message: JSON.stringify(rows, null, 2) });
    } catch {
      Alert.alert("Export failed", "Could not share JSON history.");
    }
  };

  const handleClearData = () => {
    Alert.alert("Clear speed history", `Delete all ${recordCount} saved speed test records?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear all",
        style: "destructive",
        onPress: async () => {
          await clearSpeedTestHistory();
          setRecordCount(0);
        },
      },
    ]);
  };

  const handleExportTripsCsv = async () => {
    try {
      const rows = await fetchMotionTrips(1000);
      if (rows.length === 0) {
        Alert.alert("Nothing to export", "Record at least one GPS trip first.");
        return;
      }
      await Share.share({ title: "NetPilot Motion Trips (CSV)", message: tripsToCsv(rows) });
    } catch {
      Alert.alert("Export failed", "Could not share GPS trips CSV.");
    }
  };

  const handleClearTrips = () => {
    Alert.alert("Clear GPS trips", `Delete all ${tripCount} saved GPS trips?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear all",
        style: "destructive",
        onPress: async () => {
          await clearMotionTrips();
          setTripCount(0);
        },
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert("Reset settings", "Restore all preferences to defaults?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          resetSettings();
          setPingInput("1.1.1.1");
          setDlInput("");
          setUlInput("");
        },
      },
    ]);
  };

  const isCustomServer = settings.selectedServerId === "custom";
  const cardStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  };
  const inputStyle = [
    type("monoValue"),
    {
      backgroundColor: colors.bgCanvas,
      borderWidth: 1,
      borderColor: colors.borderHairline,
      borderRadius: radius.control,
      paddingHorizontal: spacing.md,
      minHeight: layout.touchTargetMin - 4,
      color: colors.textPrimary,
    },
  ];

  return (
    <ScreenShell>
      {/* Appearance */}
      <View style={cardStyle}>
        <SectionHeader title="Appearance" meta="Applies immediately" />
        <SegmentedControl<ThemePreference>
          accessibilityLabel="Theme preference"
          value={settings.themePreference}
          onChange={(val) => updateSettings({ themePreference: val })}
          options={THEME_OPTIONS}
        />
      </View>

      {/* Summary strip */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          flexDirection: "row",
          overflow: "hidden",
        }}
      >
        {[
          { label: "Refresh", value: `${settings.pollingIntervalMs / 1000}s` },
          { label: "Server", value: isCustomServer ? "Custom" : "Edge" },
          { label: "ISP lookup", value: settings.enableIspLookup ? "On" : "Off" },
          { label: "Saved", value: String(recordCount) },
        ].map((item, idx) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              minWidth: 0,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.xs,
              alignItems: "center",
              gap: 2,
              borderRightWidth: idx < 3 ? 1 : 0,
              borderColor: colors.borderHairline,
            }}
          >
            <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={[type("monoValue"), { color: colors.textPrimary }]} numberOfLines={1}>
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Telemetry & controls */}
      <View style={cardStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <SectionHeader title="Telemetry & controls" />
          {savedNotice === "ping" ? <StatusBadge label="Saved" tone="success" /> : null}
        </View>

        <View style={{ gap: spacing.xs + 2 }}>
          <Text style={[type("label"), { color: colors.textSecondary }]}>Dashboard ping target</Text>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <TextInput
              value={pingInput}
              onChangeText={setPingInput}
              placeholder="1.1.1.1"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[inputStyle, { flex: 1 }]}
            />
            <TouchableOpacity
              onPress={() => savePingTarget()}
              accessibilityRole="button"
              accessibilityLabel="Save ping target"
              style={{
                backgroundColor: colors.accentPrimary,
                borderRadius: radius.control,
                paddingHorizontal: spacing.lg,
                minHeight: layout.touchTargetMin - 4,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("label"), { color: colors.textOnAccent }]}>Save</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2, marginTop: spacing.xs }}>
            {PING_PRESETS.map((host) => {
              const active = settings.customPingTarget === host;
              return (
                <TouchableOpacity
                  key={host}
                  onPress={() => savePingTarget(host)}
                  accessibilityRole="button"
                  style={{
                    paddingHorizontal: spacing.sm + 2,
                    paddingVertical: spacing.xs,
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    backgroundColor: active ? colors.accentSoft : colors.bgCanvas,
                    borderColor: active ? colors.accentPrimary : colors.borderHairline,
                  }}
                >
                  <Text style={[type("captionMono"), { color: active ? colors.accentPrimary : colors.textSecondary }]}>
                    {host}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.xs + 2 }}>
          <SectionHeader title="Refresh interval" meta="Lower uses more battery" />
          <SegmentedControl<string>
            accessibilityLabel="Polling interval"
            value={String(settings.pollingIntervalMs)}
            onChange={(val) => updateSettings({ pollingIntervalMs: Number(val) })}
            options={POLL_OPTIONS.map((o) => ({ id: o.id, label: o.label }))}
          />
        </View>

        <SettingsToggleRow
          title="Haptic feedback"
          description="Subtle vibration on speed test milestones."
          value={settings.enableHaptics}
          onValueChange={(val) => updateSettings({ enableHaptics: val })}
          isLast
        />
      </View>

      {/* GPS Speedometer */}
      <View style={cardStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <SectionHeader title="GPS Speedometer" />
          <StatusBadge label={`${tripCount} trips`} tone="neutral" />
        </View>

        <View style={{ gap: spacing.xs + 2 }}>
          <Text style={[type("label"), { color: colors.textSecondary }]}>Speed units</Text>
          <SegmentedControl<SpeedUnit>
            accessibilityLabel="Speed units"
            value={settings.speedUnit}
            onChange={(val) => updateSettings({ speedUnit: val })}
            options={UNIT_OPTIONS}
          />
        </View>

        <View style={{ gap: spacing.xs + 2 }}>
          <Text style={[type("label"), { color: colors.textSecondary }]}>Default activity mode</Text>
          <SegmentedControl<MotionMode>
            accessibilityLabel="Default activity mode"
            value={settings.defaultMotionMode}
            onChange={(val) => updateSettings({ defaultMotionMode: val })}
            options={MODE_OPTIONS}
          />
        </View>

        <View>
          <SettingsToggleRow
            title="Auto-pause when stopped"
            description="Keeps average speed accurate at lights and breaks."
            value={settings.motionAutoPause}
            onValueChange={(val) => updateSettings({ motionAutoPause: val })}
          />
          <SettingsToggleRow
            title="Keep screen awake"
            description="Prevents sleep while viewing live GPS speed."
            value={settings.motionKeepAwake}
            onValueChange={(val) => updateSettings({ motionKeepAwake: val })}
          />
          <SettingsToggleRow
            title="Screen-off background recording"
            description="Uses a persistent notification when background location is granted."
            value={settings.motionBackgroundTracking}
            onValueChange={(val) => updateSettings({ motionBackgroundTracking: val })}
            isLast
          />
        </View>

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TouchableOpacity
            onPress={handleExportTripsCsv}
            accessibilityRole="button"
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs + 2,
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.control,
            }}
          >
            <Share2 size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
            <Text style={[type("label"), { color: colors.textPrimary }]}>Export trips</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleClearTrips}
            disabled={tripCount === 0}
            accessibilityRole="button"
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs + 2,
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: tripCount === 0 ? colors.borderHairline : colors.statusDanger,
              borderRadius: radius.control,
              opacity: tripCount === 0 ? 0.45 : 1,
            }}
          >
            <Trash2 size={icon.inline} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
            <Text style={[type("label"), { color: colors.statusDanger }]}>Clear trips</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Speed test server */}
      <View style={cardStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <SectionHeader title="Speed test server" />
          <StatusBadge
            label={savedNotice === "server" ? "Saved" : isCustomServer ? "Custom" : "Cloudflare"}
            tone={savedNotice === "server" ? "success" : "neutral"}
          />
        </View>
        <Text style={[type("caption"), { color: colors.textMuted }]}>
          Optional HTTPS endpoints. Leave blank to use Cloudflare Edge automatically.
        </Text>
        <TextInput
          value={dlInput}
          onChangeText={setDlInput}
          placeholder="Download URL (https://...)"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
        <TextInput
          value={ulInput}
          onChangeText={setUlInput}
          placeholder="Upload URL (https://...)"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TouchableOpacity
            onPress={saveCustomServer}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.accentPrimary,
              borderRadius: radius.control,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type("label"), { color: colors.textOnAccent }]}>Save endpoints</Text>
          </TouchableOpacity>
          {isCustomServer ? (
            <TouchableOpacity
              onPress={revertToCloudflare}
              accessibilityRole="button"
              style={{
                paddingHorizontal: spacing.md,
                minHeight: layout.touchTargetMin,
                backgroundColor: colors.bgCanvas,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("label"), { color: colors.textSecondary }]}>Default</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Privacy & data */}
      <View style={cardStyle}>
        <SectionHeader title="Privacy & export" meta={`${recordCount} speed tests`} />
        <SettingsToggleRow
          title="Public IP / ISP lookup"
          description="Off by default. Queries api.ipify.org & ipwho.is on the Speed screen when enabled."
          value={settings.enableIspLookup}
          onValueChange={(val) => updateSettings({ enableIspLookup: val })}
          isLast
        />
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TouchableOpacity
            onPress={handleExportCsv}
            accessibilityRole="button"
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs + 2,
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.control,
            }}
          >
            <Share2 size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
            <Text style={[type("label"), { color: colors.textPrimary }]}>Export CSV</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleExportJson}
            accessibilityRole="button"
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs + 2,
              minHeight: layout.touchTargetMin,
              backgroundColor: colors.bgCanvas,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.control,
            }}
          >
            <FileJson size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
            <Text style={[type("label"), { color: colors.textPrimary }]}>Export JSON</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={handleClearData}
          disabled={recordCount === 0}
          accessibilityRole="button"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.xs + 2,
            minHeight: layout.touchTargetMin,
            backgroundColor: colors.bgCanvas,
            borderWidth: 1,
            borderColor: recordCount === 0 ? colors.borderHairline : colors.statusDanger,
            borderRadius: radius.control,
            opacity: recordCount === 0 ? 0.45 : 1,
          }}
        >
          <Trash2 size={icon.inline} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
          <Text style={[type("label"), { color: colors.statusDanger }]}>Clear speed history</Text>
        </TouchableOpacity>
      </View>

      {/* Links */}
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="More" />
        <SettingsShortcutCard
          title="Privacy centre"
          description="Retention period, integrity check & encryption status."
          leadingIcon={<Shield size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/privacy")}
        />
        <SettingsShortcutCard
          title="Radio & engineering tools"
          description="Validated Android settings shortcuts and utilities."
          leadingIcon={<Wrench size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/tools")}
        />
        <SettingsShortcutCard
          title="User manual"
          description="Offline guide to every feature and band."
          leadingIcon={<BookOpen size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/manual")}
        />
        <SettingsShortcutCard
          title="About NetPilot"
          description={`v${pkg.version} · Runtime, privacy & GitHub`}
          leadingIcon={<Info size={icon.row} color={colors.textSecondary} strokeWidth={icon.strokeWidth} />}
          onPress={() => router.push("/about")}
        />
      </View>

      <TouchableOpacity
        onPress={handleReset}
        accessibilityRole="button"
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.xs + 2,
          minHeight: layout.touchTargetMin,
        }}
      >
        <RotateCcw size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
        <Text style={[type("label"), { color: colors.textMuted }]}>Reset all settings to defaults</Text>
      </TouchableOpacity>
    </ScreenShell>
  );
}
