import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { CHART_STYLE } from "../tokens";
import { useTheme } from "../theme";

export interface SignalGaugeProps {
  value: number | null;
  min: number;
  max: number;
  unit: string;
  label: string;
  statusLabel?: string;
  tone?: "accent" | "success" | "warning" | "danger";
  size?: number;
  /** Optional pre-mapped [0, 1] needle position (e.g. for non-linear speed scales). */
  valueRatio?: number;
  /** Optional custom scale labels placed evenly along the arc. */
  scaleLabels?: string[];
}

// Precision matte instrument gauge — outer bezel, calibrated ticks, scale labels, sweep needle, zero glow slop.
export function SignalGauge({
  value,
  min,
  max,
  unit,
  label,
  statusLabel,
  tone = "accent",
  size = 228,
  valueRatio,
  scaleLabels: customScaleLabels,
}: SignalGaugeProps) {
  const { colors, type } = useTheme();
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.4;
  const startDeg = 135;
  const sweepDeg = 270;
  const safeSpan = Math.max(1e-6, max - min);
  const ratio =
    valueRatio !== undefined && Number.isFinite(valueRatio)
      ? Math.max(0, Math.min(1, valueRatio))
      : value === null || !Number.isFinite(value)
        ? 0
        : Math.max(0, Math.min(1, (value - min) / safeSpan));
  const valueDeg = startDeg + sweepDeg * ratio;

  const pt = (radius: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };
  const arc = (radius: number, start: number, end: number) => {
    const s = pt(radius, start);
    const e = pt(radius, end);
    const large = end - start > 180 ? 1 : 0;
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
  };

  const activeColor =
    tone === "success"
      ? colors.statusSuccess
      : tone === "warning"
        ? colors.statusWarning
        : tone === "danger"
          ? colors.statusDanger
          : colors.accentPrimary;

  // 25 calibrated ticks (9 major every 3rd step + 16 minor)
  const ticks = Array.from({ length: 25 }, (_, i) => {
    const deg = startDeg + (i / 24) * sweepDeg;
    const isMajor = i % 3 === 0;
    const isActive = deg <= valueDeg && ratio > 0;
    return {
      key: i,
      a: pt(r - (isMajor ? 16 : 11), deg),
      b: pt(r - 6, deg),
      isMajor,
      isActive,
    };
  });

  // Numeric scale labels along the inside of the dial
  const labelCount = customScaleLabels && customScaleLabels.length >= 2 ? customScaleLabels.length : 5;
  const scaleLabels = Array.from({ length: labelCount }, (_, i) => {
    const frac = i / (labelCount - 1);
    const deg = startDeg + frac * sweepDeg;
    const pos = pt(r - 27, deg);
    const val = min + frac * (max - min);
    const text =
      customScaleLabels && customScaleLabels[i] !== undefined
        ? customScaleLabels[i]
        : val >= 1000
          ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}G`
          : Math.round(val).toString();
    return {
      key: i,
      x: pos.x,
      y: pos.y + 3.5,
      text,
    };
  });

  const needleTip = pt(r - 12, valueDeg);
  const needleTail = pt(14, valueDeg + 180);

  const display = value === null || !Number.isFinite(value) ? "—" : value >= 100 ? value.toFixed(0) : value.toFixed(1);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${display} ${unit}${statusLabel ? `, ${statusLabel}` : ""}`}
      style={{ width: size, height: size, alignItems: "center", justifyContent: "flex-end", paddingBottom: 14 }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", top: 0 }}>
        {/* Subtle matte outer bezel */}
        <Circle cx={cx} cy={cy} r={r + 11} stroke={colors.borderHairline} strokeWidth={1} fill="none" />
        {/* Inner reference hairline */}
        <Path
          d={arc(r - 19, startDeg, startDeg + sweepDeg)}
          stroke={colors.borderHairline}
          strokeWidth={1}
          fill="none"
          opacity={0.7}
        />
        {/* Recessed track arc */}
        <Path
          d={arc(r, startDeg, startDeg + sweepDeg)}
          stroke={colors.bgElevated}
          strokeWidth={9}
          strokeLinecap="butt"
          fill="none"
        />
        {/* Active measurement arc */}
        {ratio > 0 ? (
          <Path d={arc(r, startDeg, valueDeg)} stroke={activeColor} strokeWidth={9} strokeLinecap="butt" fill="none" />
        ) : null}
        {/* Calibrated major & minor ticks */}
        {ticks.map((t) => (
          <Line
            key={t.key}
            x1={t.a.x}
            y1={t.a.y}
            x2={t.b.x}
            y2={t.b.y}
            stroke={t.isActive ? activeColor : t.isMajor ? colors.textSecondary : colors.chartAxis}
            strokeWidth={t.isMajor ? 1.75 : 1}
          />
        ))}
        {/* Numeric scale labels */}
        {scaleLabels.map((lbl) => (
          <SvgText
            key={lbl.key}
            x={lbl.x}
            y={lbl.y}
            fill={colors.textMuted}
            fontSize={9.5}
            fontWeight="500"
            textAnchor="middle"
          >
            {lbl.text}
          </SvgText>
        ))}
        {/* Precision sweep needle + center pivot */}
        <Line
          x1={needleTail.x}
          y1={needleTail.y}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={ratio > 0 ? activeColor : colors.textMuted}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={5.5}
          fill={colors.bgSurface}
          stroke={ratio > 0 ? activeColor : colors.textMuted}
          strokeWidth={2}
        />
      </Svg>

      <View style={{ alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
          <Text style={[type("metricHero"), { color: value === null ? colors.textMuted : colors.textPrimary }]}>
            {display}
          </Text>
          <Text style={[type("label"), { color: colors.textSecondary }]}>{unit}</Text>
        </View>
        <Text style={[type("caption"), { color: statusLabel ? activeColor : colors.textMuted, marginTop: 2 }]}>
          {statusLabel ?? label}
        </Text>
      </View>
    </View>
  );
}

export interface SignalGraphProps {
  primary: number[];
  secondary?: number[];
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: string;
  min?: number;
  max?: number;
  height?: number;
}

export function SignalGraph({
  primary,
  secondary,
  primaryLabel = "Primary",
  secondaryLabel = "Secondary",
  unit = "",
  min,
  max,
  height = 148,
}: SignalGraphProps) {
  const { colors, radius, spacing, type } = useTheme();
  const width = 320;
  const padLeft = 40;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 20;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = [...primary, ...(secondary ?? [])].filter((n) => Number.isFinite(n));
  if (allValues.length < 2) {
    return (
      <View
        style={{
          height,
          backgroundColor: colors.bgSubtle,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.control,
          alignItems: "center",
          justifyContent: "center",
          padding: spacing.md,
        }}
      >
        <Text style={[type("caption"), { color: colors.textMuted }]}>Waiting for at least 2 measured samples.</Text>
      </View>
    );
  }

  const lo = min ?? Math.floor(Math.min(...allValues));
  const hiRaw = max ?? Math.ceil(Math.max(...allValues));
  const hi = hiRaw === lo ? lo + 1 : hiRaw;
  const span = hi - lo;

  const toPath = (series: number[]) => {
    const denom = Math.max(1, series.length - 1);
    return series
      .map((v, i) => {
        const x = padLeft + (i / denom) * plotW;
        const y = padTop + plotH - ((Math.max(lo, Math.min(hi, v)) - lo) / span) * plotH;
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const mid = lo + span / 2;

  return (
    <View
      style={{
        backgroundColor: colors.bgSubtle,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.control,
        padding: spacing.sm,
        gap: spacing.xs,
      }}
    >
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[hi, mid, lo].map((tickVal, idx) => {
          const y = padTop + (idx / 2) * plotH;
          return (
            <React.Fragment key={idx}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={idx === 2 ? colors.chartAxis : colors.chartGrid}
                strokeWidth={CHART_STYLE.gridStrokeWidth}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 4}
                fill={colors.textMuted}
                fontSize={CHART_STYLE.axisFontSize}
                textAnchor="end"
              >
                {Number.isInteger(tickVal) ? tickVal : tickVal.toFixed(0)}
              </SvgText>
            </React.Fragment>
          );
        })}
        {secondary && secondary.length >= 2 ? (
          <Path
            d={toPath(secondary)}
            stroke={colors.chartSecondary}
            strokeWidth={CHART_STYLE.strokeWidthSecondary}
            strokeDasharray={CHART_STYLE.secondaryDashArray}
            fill="none"
          />
        ) : null}
        <Path
          d={toPath(primary)}
          stroke={colors.chartPrimary}
          strokeWidth={CHART_STYLE.strokeWidthPrimary}
          fill="none"
        />
      </Svg>

      <View
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 12, height: 2, backgroundColor: colors.chartPrimary }} />
            <Text style={[type("caption"), { color: colors.textSecondary }]}>
              {primaryLabel}
              {unit ? ` (${unit})` : ""}
            </Text>
          </View>
          {secondary && secondary.length >= 2 ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 12, height: 2, backgroundColor: colors.chartSecondary }} />
              <Text style={[type("caption"), { color: colors.textSecondary }]}>{secondaryLabel}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[type("captionMono"), { color: colors.textMuted }]}>{primary.length} pts</Text>
      </View>
    </View>
  );
}

export interface HistoryChartDatum {
  label: string;
  primary: number;
  secondary?: number;
}

export interface HistoryChartProps {
  title: string;
  data: HistoryChartDatum[];
  unit?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export function HistoryChart({
  title,
  data,
  unit = "",
  primaryLabel = "Primary",
  secondaryLabel = "Secondary",
}: HistoryChartProps) {
  const { colors, radius, spacing, type } = useTheme();

  if (data.length === 0) {
    return (
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderWidth: 1,
          borderColor: colors.borderHairline,
          borderRadius: radius.card,
          padding: spacing.lg,
          gap: spacing.xs,
        }}
      >
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[type("caption"), { color: colors.textMuted }]}>No historical measurements yet.</Text>
      </View>
    );
  }

  const width = 320;
  const height = 140;
  const padBottom = 22;
  const padTop = 10;
  const plotH = height - padBottom - padTop;
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.primary, d.secondary ?? 0]));
  const slot = width / data.length;

  return (
    <View
      style={{
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.card,
        padding: spacing.lg,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={[type("sectionTitle"), { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[type("captionMono"), { color: colors.textMuted }]}>
          Max {maxVal.toFixed(0)} {unit}
        </Text>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line x1={0} y1={padTop + plotH} x2={width} y2={padTop + plotH} stroke={colors.chartAxis} strokeWidth={1} />
        {data.map((d, i) => {
          const hasSec = d.secondary !== undefined;
          const barW = Math.min(16, hasSec ? slot * 0.32 : slot * 0.55);
          const groupX = i * slot + slot / 2;
          const h1 = Math.max(2, (d.primary / maxVal) * plotH);
          const h2 = hasSec ? Math.max(2, ((d.secondary ?? 0) / maxVal) * plotH) : 0;
          return (
            <React.Fragment key={`${d.label}-${i}`}>
              <Rect
                x={hasSec ? groupX - barW - 1 : groupX - barW / 2}
                y={padTop + plotH - h1}
                width={barW}
                height={h1}
                rx={2}
                fill={colors.chartPrimary}
              />
              {hasSec ? (
                <Rect
                  x={groupX + 1}
                  y={padTop + plotH - h2}
                  width={barW}
                  height={h2}
                  rx={2}
                  fill={colors.chartSecondary}
                />
              ) : null}
              <SvgText x={groupX} y={height - 5} fill={colors.textMuted} fontSize={11} textAnchor="middle">
                {d.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.chartPrimary }} />
          <Text style={[type("caption"), { color: colors.textSecondary }]}>{primaryLabel}</Text>
        </View>
        {data.some((d) => d.secondary !== undefined) ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: colors.chartSecondary }} />
            <Text style={[type("caption"), { color: colors.textSecondary }]}>{secondaryLabel}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
