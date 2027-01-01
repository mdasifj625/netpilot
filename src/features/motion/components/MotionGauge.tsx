import React, { useEffect, useMemo } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useTheme } from "../../../design-system";
import { valueToTicksRatio, type MotionMode } from "../../../utils/motionMath";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const BASE_SIZE = 264;
const CX = BASE_SIZE / 2;
const CY = BASE_SIZE / 2;
const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const ARC_RADIUS = 108;
const ARC_LENGTH = (SWEEP_ANGLE / 360) * 2 * Math.PI * ARC_RADIUS;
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
const REDLINE_PATH = makeArcPath(ARC_RADIUS + 9, REDLINE_START, REDLINE_END);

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
  size?: number;
  subLabel?: string | null;
  subLabelTone?: "default" | "accent" | "warning" | "success";
}

// Precision matte instrument gauge with GPU-accelerated Reanimated spring needle & sweep.
export const MotionGauge = React.memo(function MotionGauge({
  speed,
  ticks,
  unit,
  formatValue,
  size = BASE_SIZE,
  subLabel = null,
  subLabelTone = "default",
}: MotionGaugeProps) {
  const { colors, type } = useTheme();
  const animatedRatio = useSharedValue(0);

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

  const { majorTicks, minorTicks } = useMemo(() => {
    const segments = Math.max(1, ticks.length - 1);
    const majors = ticks.map((val, idx) => {
      const ratio = idx / segments;
      const deg = START_ANGLE + ratio * SWEEP_ANGLE;
      const isHighZone = ratio >= 0.8;
      return {
        val,
        label: String(val),
        isHighZone,
        s: arcPoint(90, deg),
        e: arcPoint(100, deg),
        c: arcPoint(74, deg),
      };
    });

    const totalMinor = segments * 3;
    const minors = [];
    for (let i = 0; i <= totalMinor; i++) {
      if (i % 3 === 0) continue;
      const ratio = i / totalMinor;
      const deg = START_ANGLE + ratio * SWEEP_ANGLE;
      minors.push({
        key: i,
        isHighZone: ratio >= 0.8,
        s: arcPoint(94, deg),
        e: arcPoint(99, deg),
      });
    }

    return { majorTicks: majors, minorTicks: minors };
  }, [ticks]);

  // GPU-rotated tapered mechanical needle (points up at 0° rotation)
  const needleSvg = useMemo(
    () => (
      <Svg width={size} height={size} viewBox={`0 0 ${BASE_SIZE} ${BASE_SIZE}`}>
        {/* Counterweight tail */}
        <Path
          d={`M ${CX - 4.2} ${CY + 20} L ${CX - 3} ${CY} L ${CX + 3} ${CY} L ${CX + 4.2} ${CY + 20} Z`}
          fill={colors.textMuted}
        />
        {/* Main tapered pointer blade */}
        <Path d={`M ${CX - 4} ${CY} L ${CX - 1} 34 L ${CX + 1} 34 L ${CX + 4} ${CY} Z`} fill={colors.accentPrimary} />
        {/* Center pivot hub */}
        <Circle cx={CX} cy={CY} r={10} fill={colors.bgSurface} stroke={colors.accentPrimary} strokeWidth={2.25} />
        <Circle cx={CX} cy={CY} r={3.5} fill={colors.accentPrimary} />
      </Svg>
    ),
    [size, colors.textMuted, colors.accentPrimary, colors.bgSurface]
  );

  const scale = size / BASE_SIZE;
  const subColor =
    subLabelTone === "warning"
      ? colors.statusWarning
      : subLabelTone === "success"
        ? colors.statusSuccess
        : subLabelTone === "accent"
          ? colors.accentPrimary
          : colors.textMuted;

  return (
    <View style={{ alignItems: "center", gap: 6 }}>
      <View style={{ width: size, height: size, alignItems: "center" }}>
        <Svg width={size} height={size} viewBox={`0 0 ${BASE_SIZE} ${BASE_SIZE}`}>
          {/* Matte outer bezel */}
          <Circle cx={CX} cy={CY} r={ARC_RADIUS + 16} stroke={colors.borderHairline} strokeWidth={1} fill="none" />
          {/* Inner dial reference hairline */}
          <Path d={makeArcPath(84)} stroke={colors.borderHairline} strokeWidth={1} fill="none" opacity={0.65} />
          {/* Recessed track arc */}
          <Path d={TRACK_PATH} stroke={colors.bgElevated} strokeWidth={10} strokeLinecap="butt" fill="none" />
          {/* Peak / sprint zone indicator arc */}
          <Path d={REDLINE_PATH} stroke={colors.statusDanger} strokeWidth={2.5} strokeLinecap="butt" fill="none" />
          {/* Animated active sweep */}
          <AnimatedPath
            d={TRACK_PATH}
            stroke={colors.accentPrimary}
            strokeWidth={10}
            fill="none"
            strokeLinecap="butt"
            strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
            animatedProps={activeArcProps}
          />
          {/* Calibrated minor ticks */}
          {minorTicks.map(({ key, isHighZone, s, e }) => (
            <Line
              key={key}
              x1={s.x}
              y1={s.y}
              x2={e.x}
              y2={e.y}
              stroke={isHighZone ? colors.statusDanger : colors.chartAxis}
              strokeWidth={1}
            />
          ))}
          {/* Major ticks & crisp scale labels */}
          {majorTicks.map(({ val, label, isHighZone, s, e, c }) => (
            <React.Fragment key={val}>
              <Line
                x1={s.x}
                y1={s.y}
                x2={e.x}
                y2={e.y}
                stroke={isHighZone ? colors.statusDanger : colors.textSecondary}
                strokeWidth={2}
              />
              <SvgText
                x={c.x}
                y={c.y + 4}
                fill={isHighZone ? colors.statusDanger : colors.textSecondary}
                fontSize={10.5}
                fontWeight="600"
                textAnchor="middle"
              >
                {label}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>

        {/* GPU-accelerated spring needle */}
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

        {/* Non-overlapping numeric readout inside the lower open arc */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: Math.round((CY + 38) * scale),
            left: 0,
            right: 0,
            alignItems: "center",
          }}
        >
          <Text
            numberOfLines={1}
            style={[
              type("metricHero"),
              {
                color: colors.textPrimary,
                fontSize: Math.round(34 * scale),
                lineHeight: Math.round(38 * scale),
                fontVariant: ["tabular-nums"],
              },
            ]}
          >
            {formatValue(speed)}
          </Text>
          <Text style={[type("caption"), { color: colors.textSecondary, marginTop: 1 }]}>{unit}</Text>
        </View>
      </View>

      {/* Status label sits strictly outside the dial — zero overlap */}
      {subLabel ? (
        <Text numberOfLines={1} style={[type("label"), { color: subColor, textAlign: "center" }]}>
          {subLabel}
        </Text>
      ) : null}
    </View>
  );
});
