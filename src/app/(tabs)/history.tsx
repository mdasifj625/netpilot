import React, { useCallback, useState } from "react";
import { Alert, Share, Switch, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Device from "expo-device";
import { Share2, Trash2 } from "lucide-react-native";
import {
  CodeBlock,
  EmptyState,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SettingsShortcutCard,
  StatusBadge,
  useTheme,
} from "../../design-system";
import { getDatabaseStatus } from "../../infrastructure/database";
import {
  clearNetworkMonitorEvents,
  isNetworkMonitoringActive,
  readMonitorEvents,
  startNetworkMonitoring,
  stopNetworkMonitoring,
  type NetworkMonitorEvent,
} from "../../infrastructure/monitoring/monitoringCoordinator";
import {
  buildReportCsv,
  buildReportHtml,
  buildReportJson,
  type DiagnosticReportInput,
} from "../../features/history/reportBuilder";
import { fetchSpeedTestHistory } from "../../database/speedHistoryRepo";
import { fetchMotionTrips } from "../../database/motionTripsRepo";
import { useDashboardViewModel } from "../../features/dashboard/useDashboardViewModel";
import { readBatterySnapshot } from "../../infrastructure/native/deviceDiagnostics";
import pkg from "../../../package.json";

type HistorySegment = "events" | "speed" | "trips" | "reports";
type ReportFormat = "json" | "csv" | "html";

export default function HistoryScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const { cellDetails, wifiDetails } = useDashboardViewModel();
  const [segment, setSegment] = useState<HistorySegment>("events");
  const [events, setEvents] = useState<NetworkMonitorEvent[]>([]);
  const [monitoring, setMonitoring] = useState<boolean>(false);
  const [speedCount, setSpeedCount] = useState<number>(0);
  const [tripCount, setTripCount] = useState<number>(0);
  const [redact, setRedact] = useState<boolean>(true);
  const [reportFormat, setReportFormat] = useState<ReportFormat>("json");
  const [preview, setPreview] = useState<string>("");

  const dbStatus = getDatabaseStatus();

  const refreshState = useCallback(async () => {
    setMonitoring(isNetworkMonitoringActive());
    const evRes = readMonitorEvents();
    setEvents(evRes.status === "ok" ? evRes.data : []);
    try {
      const [speeds, trips] = await Promise.all([fetchSpeedTestHistory(1000), fetchMotionTrips(1000)]);
      setSpeedCount(speeds.length);
      setTripCount(trips.length);
    } catch {
      setSpeedCount(0);
      setTripCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshState();
      const id = setInterval(() => {
        const evRes = readMonitorEvents();
        if (evRes.status === "ok") setEvents(evRes.data);
      }, 3000);
      return () => clearInterval(id);
    }, [refreshState])
  );

  const handleToggleMonitoring = () => {
    if (monitoring) {
      stopNetworkMonitoring();
      setMonitoring(false);
    } else {
      const ok = startNetworkMonitoring();
      setMonitoring(ok);
      if (!ok) {
        Alert.alert(
          "Monitoring unavailable",
          "Event-driven monitoring requires Android ConnectivityManager access on an Android device."
        );
      }
    }
  };

  const handleClearEvents = () => {
    clearNetworkMonitorEvents();
    setEvents([]);
  };

  const buildCurrentReport = (): string => {
    const bat = readBatterySnapshot();
    const defaultSim = (cellDetails ?? []).find((s) => s.isDefaultDataSim) ?? (cellDetails ?? [])[0] ?? null;
    const input: DiagnosticReportInput = {
      generatedAtIso: new Date().toISOString(),
      appVersion: pkg.version,
      deviceModel: Device.modelName,
      androidVersion: Device.osVersion,
      ssid: wifiDetails?.ssid ?? null,
      bssid: wifiDetails?.bssid ?? null,
      publicIp: null,
      cellId: defaultSim?.cid ?? null,
      cgi: defaultSim?.cgi ?? null,
      gpsCoordinates: null,
      networkType: wifiDetails?.ssid ? "Wi-Fi" : (defaultSim?.networkType ?? null),
      signalDbm: wifiDetails?.level ?? defaultSim?.rsrp ?? defaultSim?.rssi ?? null,
      batteryLevelPct: bat.status === "ok" ? bat.data.levelPct : null,
    };
    if (reportFormat === "csv") return buildReportCsv(input, { redact });
    if (reportFormat === "html") return buildReportHtml(input, { redact });
    return buildReportJson(input, { redact });
  };

  const handlePreview = () => {
    setPreview(buildCurrentReport());
  };

  const handleShare = async () => {
    const body = buildCurrentReport();
    setPreview(body);
    try {
      await Share.share({ title: `NetPilot Diagnostic Report (${reportFormat.toUpperCase()})`, message: body });
    } catch {
      Alert.alert("Share failed", "Could not share the diagnostic report.");
    }
  };

  return (
    <ScreenShell>
      <SegmentedControl<HistorySegment>
        accessibilityLabel="History categories"
        value={segment}
        onChange={setSegment}
        options={[
          { id: "events", label: "Events" },
          { id: "speed", label: "Speed" },
          { id: "trips", label: "Trips" },
          { id: "reports", label: "Reports" },
        ]}
      />

      {/* Compact DB status strip */}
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
          { label: "Database", value: dbStatus.available ? `v${dbStatus.schemaVersion}` : "Web" },
          { label: "Retention", value: "30d" },
          { label: "Speeds", value: String(speedCount) },
          { label: "Trips", value: String(tripCount) },
        ].map((item, idx) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              minWidth: 0,
              paddingVertical: spacing.sm + 2,
              paddingHorizontal: spacing.xs,
              alignItems: "center",
              gap: 1,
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

      {segment === "events" ? (
        <View style={{ gap: spacing.md }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
          >
            <SectionHeader title="Connectivity transitions" meta="Event-driven · bounded 100 entries" />
            <View style={{ flexShrink: 0 }}>
              <StatusBadge label={monitoring ? "Active" : "Stopped"} tone={monitoring ? "success" : "neutral"} />
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <TouchableOpacity
              onPress={handleToggleMonitoring}
              accessibilityRole="button"
              style={{
                flex: 1,
                minHeight: layout.touchTargetMin - 4,
                backgroundColor: monitoring ? colors.bgSurface : colors.accentPrimary,
                borderWidth: monitoring ? 1 : 0,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("label"), { color: monitoring ? colors.textPrimary : colors.textOnAccent }]}>
                {monitoring ? "Stop monitoring" : "Start monitoring"}
              </Text>
            </TouchableOpacity>
            {events.length > 0 ? (
              <TouchableOpacity
                onPress={handleClearEvents}
                accessibilityRole="button"
                accessibilityLabel="Clear monitor events"
                style={{
                  paddingHorizontal: spacing.md,
                  minHeight: layout.touchTargetMin - 4,
                  backgroundColor: colors.bgSurface,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Trash2 size={15} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
              </TouchableOpacity>
            ) : null}
          </View>

          {events.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.card,
                overflow: "hidden",
              }}
            >
              {events.map((ev, idx) => (
                <View
                  key={`${ev.timestampMs}-${idx}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    borderBottomWidth: idx < events.length - 1 ? 1 : 0,
                    borderBottomColor: colors.borderHairline,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                    <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                      {`${ev.kind.replace(/_/g, " ")} · ${ev.transport}`}
                    </Text>
                    <Text style={[type("captionMono"), { color: colors.textMuted }]}>
                      {new Date(ev.timestampMs).toLocaleTimeString()}
                    </Text>
                  </View>
                  <StatusBadge
                    label={ev.validated ? "Validated" : ev.kind === "lost" ? "Lost" : "Unvalidated"}
                    tone={ev.validated ? "success" : ev.kind === "lost" ? "danger" : "warning"}
                  />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title="No connectivity events recorded"
              description="Tap Start monitoring to record Android NetworkCallback transitions in memory while NetPilot is active."
            />
          )}
        </View>
      ) : null}

      {segment === "speed" ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={`Speed test history (${speedCount})`} />
          <SettingsShortcutCard
            title="Run or inspect speed tests"
            description="Open the bounded OkHttp speed & bufferbloat engine with paginated history."
            statusLabel="Available"
            statusTone="success"
            onPress={() => router.push("/speed-panel")}
          />
        </View>
      ) : null}

      {segment === "trips" ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={`GPS trips (${tripCount})`} />
          <SettingsShortcutCard
            title="Open GPS Speedometer & saved trips"
            description="View, record, or export GPX/CSV trips from the preserved Motion tool."
            statusLabel="Available"
            statusTone="success"
            onPress={() => router.push("/motion")}
          />
        </View>
      ) : null}

      {segment === "reports" ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Diagnostic report builder" meta="Preview before sharing · redaction ON by default" />
          <SegmentedControl<ReportFormat>
            accessibilityLabel="Report format"
            value={reportFormat}
            onChange={(fmt) => {
              setReportFormat(fmt);
              setPreview("");
            }}
            options={[
              { id: "json", label: "JSON" },
              { id: "csv", label: "CSV" },
              { id: "html", label: "HTML / Print" },
            ]}
          />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.md,
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.card,
              padding: spacing.md,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>Redact sensitive identifiers</Text>
              <Text style={[type("caption"), { color: colors.textMuted }]}>
                Strips SSID, BSSID, Public IP, Cell ID/CGI, and GPS coordinates.
              </Text>
            </View>
            <Switch
              value={redact}
              onValueChange={(next) => {
                setRedact(next);
                setPreview("");
              }}
              trackColor={{ false: colors.switchTrackOff, true: colors.accentPrimary }}
              thumbColor={redact ? colors.switchThumbOn : colors.switchThumbOff}
            />
          </View>

          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <TouchableOpacity
              onPress={handlePreview}
              accessibilityRole="button"
              style={{
                flex: 1,
                minHeight: layout.touchTargetMin - 4,
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.control,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type("label"), { color: colors.textPrimary }]}>Preview</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShare}
              accessibilityRole="button"
              style={{
                flex: 1,
                flexDirection: "row",
                gap: spacing.xs + 2,
                minHeight: layout.touchTargetMin - 4,
                backgroundColor: colors.accentPrimary,
                borderRadius: radius.control,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Share2 size={14} color={colors.textOnAccent} strokeWidth={icon.strokeWidth} />
              <Text style={[type("label"), { color: colors.textOnAccent }]}>Share report</Text>
            </TouchableOpacity>
          </View>

          {preview ? <CodeBlock code={preview} /> : null}
        </View>
      ) : null}
    </ScreenShell>
  );
}
