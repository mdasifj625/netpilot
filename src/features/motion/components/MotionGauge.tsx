import React, { useEffect, useMemo } from "react";
import { View, Text } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, RadialGradient, Stop } from "react-native-svg";
import Animated, { useSharedValue, withSpring, useAnimatedProps, useAnimatedStyle } from "react-native-reanimated";
import { valueToTicksRatio, type MotionMode } from "../../../utils/motionMath";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const BASE_SIZE = 280;
const CX = BASE_SIZE / 2;
const CY = BASE_SIZE / 2;
const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const ARC_RADIUS = 108;
const ARC_LENGTH = (SWEEP_ANGLE / 360) * 2 * Math.PI * ARC_RADIUS;

// Redline / Peak zone starts at 80% of the dial
const REDLINE_START = START_ANGLE + SWEEP_ANGLE * 0.8;
const REDLINE_END = START_ANGLE + SWEEP_ANGLE;

const arcPoint = (r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
};

const makeArcPath = (r: number, startDeg = START_ANGLE, endDeg = START_ANGLE + SWEEP_ANGLE) => {
  const s = arcPoint(r, startDeg);
  const e = arcPoint(r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
};

const TRACK_PATH = makeArcPath(ARC_RADIUS);
const REDLINE_PATH = makeArcPath(ARC_RADIUS + 10.5, REDLINE_START, REDLINE_END);
const BEZEL_TOP_HIGHLIGHT = makeArcPath(132, 200, 340);

const CLUSTER_THEMES: Record<
  MotionMode,
  {
    plateInner: string;
    plateMid: string;
    bezelAccent: string;
    redlineColor: string;
    unitBg: string;
    unitBorder: string;
    unitText: string;
    glowRgba: string;
  }
> = {
  run: {
    plateInner: "#0a211d",
    plateMid: "#071314",
    bezelAccent: "#10b981",
    redlineColor: "#22d3ee",
    unitBg: "rgba(16, 185, 129, 0.16)",
    unitBorder: "rgba(52, 211, 153, 0.42)",
    unitText: "#6ee7b7",
    glowRgba: "rgba(16, 185, 129, 0.4)",
  },
  cycle: {
    plateInner: "#0c1e38",
    plateMid: "#081122",
    bezelAccent: "#3b82f6",
    redlineColor: "#d946ef",
    unitBg: "rgba(59, 130, 246, 0.16)",
    unitBorder: "rgba(96, 165, 250, 0.42)",
    unitText: "#93c5fd",
    glowRgba: "rgba(56, 189, 248, 0.42)",
  },
  bike: {
    plateInner: "#281508",
    plateMid: "#140c08",
    bezelAccent: "#f59e0b",
    redlineColor: "#ef4444",
    unitBg: "rgba(245, 158, 11, 0.16)",
    unitBorder: "rgba(251, 191, 36, 0.45)",
    unitText: "#fcd34d",
    glowRgba: "rgba(249, 115, 22, 0.45)",
  },
  car: {
    plateInner: "#141633",
    plateMid: "#090b1d",
    bezelAccent: "#6366f1",
    redlineColor: "#f43f5e",
    unitBg: "rgba(99, 102, 241, 0.18)",
    unitBorder: "rgba(129, 140, 248, 0.45)",
    unitText: "#c7d2fe",
    glowRgba: "rgba(99, 102, 241, 0.48)",
  },
  train: {
    plateInner: "#1f0f33",
    plateMid: "#0d0719",
    bezelAccent: "#c084fc",
    redlineColor: "#ec4899",
    unitBg: "rgba(192, 132, 252, 0.18)",
    unitBorder: "rgba(232, 121, 249, 0.45)",
    unitText: "#f0abfc",
    glowRgba: "rgba(192, 132, 252, 0.5)",
  },
};

interface StaticClusterProps {
  mode: MotionMode;
  ticks: readonly number[];
  gradientStops: [string, string, string];
  gradientId: string;
}

// Motorsport / Cockpit Instrument Cluster — distinct bezel, redline zone, carbon rings & segmented ticks
const StaticCluster = React.memo(function StaticCluster({
  mode,
  ticks,
  gradientStops,
  gradientId,
}: StaticClusterProps) {
  const theme = CLUSTER_THEMES[mode];

  const { majorTicks, minorTicks, rimTicks, grooveRadii } = useMemo(() => {
    const segments = Math.max(1, ticks.length - 1);
    const majors = ticks.map((val, idx) => {
      const ratio = idx / segments;
      const angleDeg = -135 + ratio * SWEEP_ANGLE;
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      const isHighZone = ratio >= 0.8;
      return {
        val,
        label: String(val),
        isHighZone,
        s: { x: CX + 90 * Math.cos(rad), y: CY + 90 * Math.sin(rad) },
        e: { x: CX + 100 * Math.cos(rad), y: CY + 100 * Math.sin(rad) },
        c: { x: CX + 72 * Math.cos(rad), y: CY + 72 * Math.sin(rad) },
      };
    });

    const totalMinor = segments * 3;
    const minors = [];
    for (let i = 0; i <= totalMinor; i++) {
      if (i % 3 === 0) continue;
      const ratio = i / totalMinor;
      const angleDeg = -135 + ratio * SWEEP_ANGLE;
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      minors.push({
        key: i,
        isHighZone: ratio >= 0.8,
        s: { x: CX + 94 * Math.cos(rad), y: CY + 94 * Math.sin(rad) },
        e: { x: CX + 99 * Math.cos(rad), y: CY + 99 * Math.sin(rad) },
      });
    }

    const rims = [];
    for (let i = 0; i < 36; i++) {
      const angleDeg = i * 10;
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      const isCardinal = i % 9 === 0;
      rims.push({
        key: i,
        isCardinal,
        s: { x: CX + (isCardinal ? 123 : 126) * Math.cos(rad), y: CY + (isCardinal ? 123 : 126) * Math.sin(rad) },
        e: { x: CX + 130 * Math.cos(rad), y: CY + 130 * Math.sin(rad) },
      });
    }

    return { majorTicks: majors, minorTicks: minors, rimTicks: rims, grooveRadii: [48, 60, 84, 119] };
  }, [ticks]);

  return (
    <>
      <Defs>
        <LinearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={gradientStops[0]} />
          <Stop offset="55%" stopColor={gradientStops[1]} />
          <Stop offset="100%" stopColor={gradientStops[2]} />
        </LinearGradient>
        <RadialGradient id={`${gradientId}Plate`} cx="50%" cy="44%" rx="52%" ry="52%">
          <Stop offset="0%" stopColor={theme.plateInner} stopOpacity="1" />
          <Stop offset="62%" stopColor={theme.plateMid} stopOpacity="0.98" />
          <Stop offset="100%" stopColor="#020617" stopOpacity="1" />
        </RadialGradient>
        <LinearGradient id={`${gradientId}Bezel`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#475569" stopOpacity="0.85" />
          <Stop offset="45%" stopColor="#1e293b" stopOpacity="0.9" />
          <Stop offset="100%" stopColor="#0f172a" stopOpacity="1" />
        </LinearGradient>
      </Defs>

      {/* Machined double-ring outer bezel */}
      <Circle cx={CX} cy={CY} r={134} fill="#020617" stroke={`url(#${gradientId}Bezel)`} strokeWidth="5" />
      <Circle cx={CX} cy={CY} r={129} fill={`url(#${gradientId}Plate)`} />
      <Path
        d={BEZEL_TOP_HIGHLIGHT}
        stroke={theme.bezelAccent}
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Concentric brushed-metal groove rings */}
      {grooveRadii.map((r) => (
        <Circle key={r} cx={CX} cy={CY} r={r} stroke="#94a3b8" strokeOpacity="0.075" strokeWidth="1" fill="none" />
      ))}

      {/* Subtle cockpit crosshair hairlines */}
      <Line x1={CX - 54} y1={CY} x2={CX + 54} y2={CY} stroke="#94a3b8" strokeOpacity="0.08" strokeWidth="1" />
      <Line x1={CX} y1={CY - 54} x2={CX} y2={CY + 24} stroke="#94a3b8" strokeOpacity="0.08" strokeWidth="1" />

      {/* Outer compass degree ticks */}
      {rimTicks.map(({ key, isCardinal, s, e }) => (
        <Line
          key={key}
          x1={s.x}
          y1={s.y}
          x2={e.x}
          y2={e.y}
          stroke={isCardinal ? theme.bezelAccent : "#334155"}
          strokeWidth={isCardinal ? "1.6" : "0.9"}
          opacity={isCardinal ? 0.85 : 0.45}
        />
      ))}

      {/* Recessed segmented base track */}
      <Path d={TRACK_PATH} stroke="#0f172a" strokeWidth="16" fill="none" strokeLinecap="butt" />
      <Path d={TRACK_PATH} stroke="#1e293b" strokeWidth="12" strokeDasharray="10 4" fill="none" strokeLinecap="butt" />

      {/* Distinct Redline / Sprint Zone highlight arc */}
      <Path
        d={REDLINE_PATH}
        stroke={theme.redlineColor}
        strokeOpacity="0.85"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Minor sub-ticks */}
      {minorTicks.map(({ key, isHighZone, s, e }) => (
        <Line
          key={key}
          x1={s.x}
          y1={s.y}
          x2={e.x}
          y2={e.y}
          stroke={isHighZone ? theme.redlineColor : "#475569"}
          strokeWidth="1.3"
          opacity={isHighZone ? 0.8 : 0.75}
        />
      ))}

      {/* Bold cockpit major ticks & numeric scale */}
      {majorTicks.map(({ val, label, isHighZone, s, e, c }) => (
        <React.Fragment key={val}>
          <Line
            x1={s.x}
            y1={s.y}
            x2={e.x}
            y2={e.y}
            stroke={isHighZone ? theme.redlineColor : "#cbd5e1"}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <SvgText
            x={c.x}
            y={c.y + 4}
            fill={isHighZone ? theme.redlineColor : "#e2e8f0"}
            fontSize="11"
            fontWeight="900"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        </React.Fragment>
      ))}
    </>
  );
});

const SPRING_CONFIG = {
  damping: 18,
  stiffness: 75,
  mass: 0.85,
  overshootClamping: false,
};

export interface MotionGaugeProps {
  mode: MotionMode;
  speed: number;
  ticks: readonly number[];
  unit: string;
  formatValue: (val: number) => string;
  gradientStops: [string, string, string];
  needleColor: string;
  accentColor: string;
  size?: number;
  subLabel?: string | null;
  subLabelColor?: string;
}

export const MotionGauge = React.memo(function MotionGauge({
  mode,
  speed,
  ticks,
  unit,
  formatValue,
  gradientStops,
  needleColor,
  accentColor,
  size = BASE_SIZE,
  subLabel = null,
  subLabelColor = "#94a3b8",
}: MotionGaugeProps) {
  const animatedRatio = useSharedValue(0);
  const theme = CLUSTER_THEMES[mode];
  const gradientId = `motorsportGrad-${mode}`;

  useEffect(() => {
    animatedRatio.value = withSpring(valueToTicksRatio(speed, ticks), SPRING_CONFIG);
  }, [speed, ticks, animatedRatio]);

  const activeArcProps = useAnimatedProps(() => {
    const clamped = Math.max(0, Math.min(1, animatedRatio.value));
    return {
      strokeDashoffset: ARC_LENGTH * (1 - clamped),
    };
  });

  const needleStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(1, animatedRatio.value));
    return {
      transform: [{ rotate: `${-135 + clamped * SWEEP_ANGLE}deg` }],
    };
  });

  // Classic Motorsport Needle: tapered pointer + counterweight tail + machined center boss
  const needleSvg = useMemo(
    () => (
      <Svg width={size} height={size} viewBox={`0 0 ${BASE_SIZE} ${BASE_SIZE}`}>
        {/* Subtle dark counterweight tail shadow */}
        <Path
          d={`M ${CX - 5.5} ${CY + 24} L ${CX - 2.2} 36 L ${CX + 2.2} 36 L ${CX + 5.5} ${CY + 24} Z`}
          fill="#020617"
          opacity={0.55}
        />
        {/* Counterweight tail */}
        <Path
          d={`M ${CX - 4.2} ${CY + 21} L ${CX - 3} ${CY} L ${CX + 3} ${CY} L ${CX + 4.2} ${CY + 21} Z`}
          fill="#334155"
        />
        {/* Main tapered blade */}
        <Path d={`M ${CX - 3.6} ${CY} L ${CX - 1.1} 34 L ${CX + 1.1} 34 L ${CX + 3.6} ${CY} Z`} fill={needleColor} />
        {/* Bright luminous tip */}
        <Path d={`M ${CX - 1.4} 58 L ${CX} 32 L ${CX + 1.4} 58 Z`} fill="#f8fafc" opacity={0.92} />
        {/* Machined center boss */}
        <Circle cx={CX} cy={CY} r="19" fill="#0f172a" stroke="#475569" strokeWidth="1.8" />
        <Circle cx={CX} cy={CY} r="14" fill="#020617" stroke={accentColor} strokeWidth="2" />
        <Circle cx={CX} cy={CY} r="5.5" fill={needleColor} fillOpacity="0.3" />
        <Circle cx={CX} cy={CY} r="2.6" fill={needleColor} />
      </Svg>
    ),
    [size, needleColor, accentColor]
  );

  const scale = size / BASE_SIZE;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", marginVertical: 2 }}>
      <Svg width={size} height={size} viewBox={`0 0 ${BASE_SIZE} ${BASE_SIZE}`}>
        <StaticCluster mode={mode} ticks={ticks} gradientStops={gradientStops} gradientId={gradientId} />

        {/* Ambient LED halo under active sweep */}
        <AnimatedPath
          d={TRACK_PATH}
          stroke={`url(#${gradientId})`}
          strokeWidth="20"
          strokeOpacity="0.28"
          fill="none"
          strokeLinecap="butt"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />

        {/* Segmented LED active sweep */}
        <AnimatedPath
          d={TRACK_PATH}
          stroke={`url(#${gradientId})`}
          strokeWidth="12"
          fill="none"
          strokeLinecap="butt"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />

        {/* Crisp gap mask over active sweep to form discrete LED cluster segments */}
        <Path
          d={TRACK_PATH}
          stroke="#050a14"
          strokeWidth="13.5"
          strokeDasharray="4 10"
          strokeDashoffset="4"
          fill="none"
          strokeLinecap="butt"
          opacity={0.9}
        />
      </Svg>

      {/* GPU-accelerated motorsport needle */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            width: size,
            height: size,
          },
          needleStyle,
        ]}
      >
        {needleSvg}
      </Animated.View>

      {/* High-contrast cockpit readout plate */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: Math.round(30 * scale),
          alignItems: "center",
        }}
      >
        <Text
          className="font-black text-white font-mono"
          style={{
            fontSize: Math.round(38 * scale),
            lineHeight: Math.round(41 * scale),
            textShadowColor: theme.glowRgba,
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 14,
          }}
        >
          {formatValue(speed)}
        </Text>
        <View
          style={{
            marginTop: 3,
            paddingHorizontal: 10,
            paddingVertical: 2,
            borderRadius: 6,
            backgroundColor: theme.unitBg,
            borderWidth: 1,
            borderColor: theme.unitBorder,
          }}
        >
          <Text
            className="font-black uppercase tracking-[2px]"
            style={{ fontSize: Math.round(9 * scale), color: theme.unitText }}
          >
            {unit}
          </Text>
        </View>
        {subLabel ? (
          <View
            style={{
              marginTop: 5,
              paddingHorizontal: 8,
              paddingVertical: 1.5,
              borderRadius: 999,
              backgroundColor: "rgba(2, 6, 23, 0.85)",
              borderWidth: 1,
              borderColor: "rgba(148, 163, 184, 0.2)",
            }}
          >
            <Text className="font-mono font-bold" style={{ fontSize: Math.round(9.5 * scale), color: subLabelColor }}>
              {subLabel}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});
