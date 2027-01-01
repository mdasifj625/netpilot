import React from "react";
import { Switch, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Trash2 } from "lucide-react-native";
import {
  DeviceInfoCard,
  ScreenShell,
  SectionHeader,
  SegmentedControl,
  SignalGauge,
  SignalGraph,
  StatusBadge,
  useTheme,
} from "../design-system";
import { SpeedHistoryChart } from "../features/speed/components/Charts";
import { useSpeedViewModel, type HistoryFilter } from "../features/speed/useSpeedViewModel";
import { useAppStore } from "../store/useAppStore";
import { evaluateBufferbloatGrade, evaluateSpeedRating, speedToGaugeRatio } from "../utils/networkMath";

export default function SpeedPanelScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const {
    settings,
    status,
    errorMessage,
    isAdvancedExpanded,
    setIsAdvancedExpanded,
    handleToggleMultiConnection,
    activeServerLabel,
    progress,
    ping,
    jitter,
    loadedDownPing,
    loadedUpPing,
    downloadSpeed,
    uploadSpeed,
    history,
    chartHistory,
    page,
    totalPages,
    goToPage,
    totalFilteredCount,
    totalHistoryCount,
    historyFilter,
    setHistoryFilter,
    downloadHistory,
    uploadHistory,
    networkInfo,
    isFetchingIsp,
    clearHistory,
    deleteRecord,
    handleStartTest,
    currentSpeed,
  } = useSpeedViewModel();

  const { updateSettings } = useAppStore();
  const isRunning = status === "ping" || status === "download" || status === "upload";
  const rating = evaluateSpeedRating({
    downloadMbps: downloadSpeed,
    uploadMbps: uploadSpeed,
    pingMs: ping,
    jitterMs: jitter,
  });
  const bloat = evaluateBufferbloatGrade(ping, loadedDownPing, loadedUpPing);

  const gaugeTone =
    status === "download" ? "accent" : status === "upload" ? "success" : status === "error" ? "danger" : "accent";
  const phaseLabel =
    status === "ping"
      ? "Measuring latency"
      : status === "download"
        ? "Testing download"
        : status === "upload"
          ? "Testing upload"
          : status === "finished"
            ? "Complete"
            : status === "error"
              ? "Error"
              : "Ready";

  const bloatTone =
    bloat?.grade === "A+" || bloat?.grade === "A" || bloat?.grade === "B"
      ? "success"
      : bloat?.grade === "C"
        ? "warning"
        : "danger";

  const cardStyle = {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  };

  return (
    <ScreenShell>
      {/* Flat matte gauge card — no dot matrix, no radial glow */}
      <View style={[cardStyle, { alignItems: "center" }]}>
        <SignalGauge
          value={currentSpeed > 0 ? currentSpeed : null}
          min={0}
          max={1000}
          valueRatio={speedToGaugeRatio(currentSpeed)}
          scaleLabels={["0", "10", "50", "250", "1G"]}
          unit="Mbps"
          label={phaseLabel}
          statusLabel={phaseLabel}
          tone={gaugeTone}
          size={236}
        />

        {isRunning ? (
          <View style={{ width: "100%", gap: spacing.xs }}>
            <View
              style={{
                height: 6,
                backgroundColor: colors.bgElevated,
                borderRadius: radius.bar,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${Math.min(100, Math.max(0, progress * 100))}%`,
                  height: "100%",
                  backgroundColor: colors.accentPrimary,
                }}
              />
            </View>
            {status === "download" && downloadHistory.length >= 2 ? (
              <SignalGraph primary={downloadHistory} primaryLabel="Download" unit="Mbps" min={0} height={110} />
            ) : status === "upload" && uploadHistory.length >= 2 ? (
              <SignalGraph primary={uploadHistory} primaryLabel="Upload" unit="Mbps" min={0} height={110} />
            ) : null}
          </View>
        ) : null}

        <TouchableOpacity
          onPress={handleStartTest}
          accessibilityRole="button"
          style={{
            minHeight: layout.touchTargetMin,
            marginTop: spacing.xs,
            paddingHorizontal: spacing.xxxl,
            backgroundColor: isRunning ? colors.bgCanvas : colors.accentPrimary,
            borderWidth: isRunning ? 1 : 0,
            borderColor: colors.borderHairline,
            borderRadius: radius.control,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type("label"), { color: isRunning ? colors.textPrimary : colors.textOnAccent }]}>
            {isRunning ? "Cancel test" : status === "error" ? "Retry test" : "Start test"}
          </Text>
        </TouchableOpacity>
      </View>

      {status === "error" && errorMessage ? (
        <View
          style={{
            backgroundColor: colors.statusDangerSoft,
            borderWidth: 1,
            borderColor: colors.statusDanger,
            borderRadius: radius.card,
            padding: spacing.md,
            flexDirection: "row",
            alignItems: "flex-start",
            gap: spacing.sm,
          }}
        >
          <AlertTriangle size={icon.inline} color={colors.statusDanger} strokeWidth={icon.strokeWidth} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type("label"), { color: colors.statusDanger }]}>Test failed</Text>
            <Text style={[type("caption"), { color: colors.textPrimary }]}>{errorMessage}</Text>
          </View>
        </View>
      ) : null}

      {/* Symmetric 2x2 metrics console */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          {[
            {
              label: "Download",
              value: downloadSpeed > 0 ? downloadSpeed.toFixed(1) : null,
              unit: "Mbps",
              borderRight: true,
              borderBottom: true,
            },
            {
              label: "Upload",
              value: uploadSpeed > 0 ? uploadSpeed.toFixed(1) : null,
              unit: "Mbps",
              borderRight: false,
              borderBottom: true,
            },
          ].map((m) => (
            <View
              key={m.label}
              style={{
                flex: 1,
                minWidth: 0,
                padding: spacing.md,
                gap: 2,
                borderRightWidth: m.borderRight ? 1 : 0,
                borderBottomWidth: m.borderBottom ? 1 : 0,
                borderColor: colors.borderHairline,
              }}
            >
              <Text style={[type("caption"), { color: colors.textMuted }]}>{m.label}</Text>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
                <Text style={[type("metricCard"), { color: m.value ? colors.textPrimary : colors.textMuted }]}>
                  {m.value ?? "—"}
                </Text>
                {m.value ? <Text style={[type("caption"), { color: colors.textSecondary }]}>{m.unit}</Text> : null}
              </View>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row" }}>
          {[
            {
              label: "Idle HTTP ping",
              value: ping !== null ? ping.toFixed(0) : null,
              unit: "ms",
              borderRight: true,
            },
            {
              label: "Jitter",
              value: jitter !== null ? jitter.toFixed(1) : null,
              unit: "ms",
              borderRight: false,
            },
          ].map((m) => (
            <View
              key={m.label}
              style={{
                flex: 1,
                minWidth: 0,
                padding: spacing.md,
                gap: 2,
                borderRightWidth: m.borderRight ? 1 : 0,
                borderColor: colors.borderHairline,
              }}
            >
              <Text style={[type("caption"), { color: colors.textMuted }]}>{m.label}</Text>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
                <Text style={[type("metricCard"), { color: m.value ? colors.textPrimary : colors.textMuted }]}>
                  {m.value ?? "—"}
                </Text>
                {m.value ? <Text style={[type("caption"), { color: colors.textSecondary }]}>{m.unit}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      </View>

      {loadedDownPing !== null || loadedUpPing !== null || bloat !== null ? (
        <View style={cardStyle}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
          >
            <SectionHeader title="Loaded latency (bufferbloat)" />
            {bloat ? <StatusBadge label={`Grade ${bloat.grade}`} tone={bloatTone} /> : null}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
            <Text style={[type("captionMono"), { color: colors.textSecondary }]}>
              {`DL: ${loadedDownPing !== null ? `${Math.round(loadedDownPing)} ms` : "—"}`}
            </Text>
            <Text style={[type("captionMono"), { color: colors.textSecondary }]}>
              {`UL: ${loadedUpPing !== null ? `${Math.round(loadedUpPing)} ms` : "—"}`}
            </Text>
            {bloat ? (
              <Text
                style={[type("captionMono"), { color: colors.textMuted }]}
              >{`+${Math.round(bloat.deltaMs)} ms`}</Text>
            ) : null}
          </View>
          {bloat ? <Text style={[type("caption"), { color: colors.textMuted }]}>{bloat.desc}</Text> : null}
        </View>
      ) : null}

      <DeviceInfoCard
        title="Test configuration"
        sourceNote="HTTPS only"
        rows={[
          { label: "Server", value: activeServerLabel },
          { label: "Mode", value: settings.isMultiConnection ? "Multi-stream" : "Single-stream" },
          { label: "Safety cap", value: "8 s / 250 MB per phase", mono: true },
          {
            label: "Public ISP",
            value: settings.enableIspLookup
              ? isFetchingIsp
                ? "Looking up…"
                : networkInfo?.isp || "Unavailable"
              : "Disabled (Private)",
          },
          ...(settings.enableIspLookup ? [{ label: "Public IP", value: networkInfo?.ip ?? null, mono: true }] : []),
        ]}
      />

      {/* Expandable advanced config */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <TouchableOpacity
          onPress={() => setIsAdvancedExpanded(!isAdvancedExpanded)}
          accessibilityRole="button"
          style={{
            paddingHorizontal: spacing.lg,
            minHeight: layout.touchTargetMin,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>Advanced configuration</Text>
          {isAdvancedExpanded ? (
            <ChevronUp size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          ) : (
            <ChevronDown size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          )}
        </TouchableOpacity>
        {isAdvancedExpanded ? (
          <View
            style={{
              padding: spacing.lg,
              paddingTop: spacing.sm,
              borderTopWidth: 1,
              borderTopColor: colors.borderHairline,
              gap: spacing.md,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>Multi-connection streams</Text>
                <Text style={[type("caption"), { color: colors.textMuted }]}>
                  Parallel streams measure peak capacity; single-stream helps spot throttling.
                </Text>
              </View>
              <Switch
                value={settings.isMultiConnection}
                onValueChange={handleToggleMultiConnection}
                trackColor={{ false: colors.switchTrackOff, true: colors.accentPrimary }}
                thumbColor={settings.isMultiConnection ? colors.switchThumbOn : colors.switchThumbOff}
              />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <TouchableOpacity
                onPress={() => updateSettings({ selectedServerId: "cloudflare-auto" })}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: layout.touchTargetMin - 4,
                  backgroundColor: settings.selectedServerId !== "custom" ? colors.accentSoft : colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: settings.selectedServerId !== "custom" ? colors.accentPrimary : colors.borderHairline,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={[
                    type("label"),
                    { color: settings.selectedServerId !== "custom" ? colors.accentPrimary : colors.textSecondary },
                  ]}
                >
                  Cloudflare Edge
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/settings")}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: layout.touchTargetMin - 4,
                  backgroundColor: settings.selectedServerId === "custom" ? colors.accentSoft : colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: settings.selectedServerId === "custom" ? colors.accentPrimary : colors.borderHairline,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={[
                    type("label"),
                    { color: settings.selectedServerId === "custom" ? colors.accentPrimary : colors.textSecondary },
                  ]}
                >
                  Custom server…
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>

      {status === "finished" ? (
        <View style={cardStyle}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}
          >
            <SectionHeader title="Composite rating" />
            <StatusBadge label={`${rating.score} / 100`} tone={rating.score >= 70 ? "success" : "warning"} />
          </View>
          <Text style={[type("bodyMedium"), { color: colors.textPrimary }]}>{rating.label}</Text>
          <Text style={[type("caption"), { color: colors.textMuted }]}>{rating.summary}</Text>
        </View>
      ) : null}

      {totalHistoryCount > 0 ? (
        <SegmentedControl<HistoryFilter>
          accessibilityLabel="Filter speed history"
          value={historyFilter}
          onChange={setHistoryFilter}
          options={[
            { id: "all", label: "All" },
            { id: "wifi", label: "Wi-Fi" },
            { id: "cellular", label: "Cellular" },
          ]}
        />
      ) : null}

      <SpeedHistoryChart data={chartHistory} />

      {history.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <SectionHeader title={`History (${totalFilteredCount})`} />
            <TouchableOpacity onPress={clearHistory} accessibilityRole="button" style={{ padding: spacing.xs }}>
              <Text style={[type("label"), { color: colors.statusDanger }]}>Clear all</Text>
            </TouchableOpacity>
          </View>

          {history.map((item) => {
            const timeString =
              new Date(item.timestamp).toLocaleDateString([], { month: "short", day: "numeric" }) +
              " " +
              new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            return (
              <View
                key={item.id}
                style={{
                  backgroundColor: colors.bgSurface,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.card,
                  padding: spacing.md,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={[type("bodyMedium"), { color: colors.textPrimary }]} numberOfLines={1}>
                    {item.carrier || item.networkType}
                  </Text>
                  <Text style={[type("caption"), { color: colors.textMuted }]} numberOfLines={1}>
                    {`${item.networkType}${item.band ? ` (${item.band})` : ""} · ${timeString}`}
                  </Text>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={[type("captionMono"), { color: colors.textPrimary }]}>
                      {`↓ ${item.download?.toFixed(1) ?? "—"}`}
                    </Text>
                    <Text style={[type("captionMono"), { color: colors.textMuted }]}>
                      {`↑ ${item.upload?.toFixed(1) ?? "—"}`}
                    </Text>
                  </View>
                  {item.ping != null ? (
                    <Text style={[type("captionMono"), { color: colors.accentPrimary }]}>
                      {`${Math.round(item.ping)} ms`}
                    </Text>
                  ) : null}
                  <TouchableOpacity
                    onPress={() => deleteRecord(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete speed test record"
                    style={{ padding: spacing.xs }}
                  >
                    <Trash2 size={14} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          {totalPages > 1 ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.card,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 2,
              }}
            >
              <TouchableOpacity
                onPress={() => goToPage(page - 1)}
                disabled={page <= 1}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                  opacity: page <= 1 ? 0.4 : 1,
                  padding: spacing.xs,
                }}
              >
                <ChevronLeft size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
                <Text style={[type("label"), { color: colors.textPrimary }]}>Prev</Text>
              </TouchableOpacity>
              <Text style={[type("captionMono"), { color: colors.textMuted }]}>{`Page ${page} / ${totalPages}`}</Text>
              <TouchableOpacity
                onPress={() => goToPage(page + 1)}
                disabled={page >= totalPages}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                  opacity: page >= totalPages ? 0.4 : 1,
                  padding: spacing.xs,
                }}
              >
                <Text style={[type("label"), { color: colors.textPrimary }]}>Next</Text>
                <ChevronRight size={14} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScreenShell>
  );
}
