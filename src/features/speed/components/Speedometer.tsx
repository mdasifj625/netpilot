import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, { useSharedValue, withSpring, useAnimatedProps, useAnimatedStyle } from "react-native-reanimated";
import { GAUGE_TICKS, speedToGaugeRatio } from "../../../utils/networkMath";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 240;
const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const RADIUS = 95;
const CX = SIZE / 2;
const CY = SIZE / 2;

const startRad = (START_ANGLE * Math.PI) / 180;
const endRad = ((START_ANGLE + SWEEP_ANGLE) * Math.PI) / 180;
const trackStartX = CX + RADIUS * Math.cos(startRad);
const trackStartY = CY + RADIUS * Math.sin(startRad);
const trackEndX = CX + RADIUS * Math.cos(endRad);
const trackEndY = CY + RADIUS * Math.sin(endRad);
const TRACK_PATH = `M ${trackStartX.toFixed(2)} ${trackStartY.toFixed(2)} A ${RADIUS} ${RADIUS} 0 1 1 ${trackEndX.toFixed(2)} ${trackEndY.toFixed(2)}`;
const ARC_LENGTH = (SWEEP_ANGLE / 360) * 2 * Math.PI * RADIUS;

const innerR = 78;
const INNER_PATH = `M ${(CX + innerR * Math.cos(startRad)).toFixed(2)} ${(CY + innerR * Math.sin(startRad)).toFixed(2)} A ${innerR} ${innerR} 0 1 1 ${(CX + innerR * Math.cos(endRad)).toFixed(2)} ${(CY + innerR * Math.sin(endRad)).toFixed(2)}`;

const TICK_GEOMETRY = GAUGE_TICKS.map((val, idx) => {
  const ratio = idx / (GAUGE_TICKS.length - 1);
  const angleDeg = -135 + ratio * SWEEP_ANGLE;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    val,
    label: val >= 1000 ? "1G" : String(val),
    s: { x: CX + 84 * Math.cos(rad), y: CY + 84 * Math.sin(rad) },
    e: { x: CX + 91 * Math.cos(rad), y: CY + 91 * Math.sin(rad) },
    c: { x: CX + 64 * Math.cos(rad), y: CY + 64 * Math.sin(rad) },
  };
});

// Memoized static dial so ticks/labels never re-render during live speed updates
const StaticDial = React.memo(function StaticDial() {
  return (
    <>
      <Defs>
        <LinearGradient id="speedGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#0ea5e9" />
          <Stop offset="50%" stopColor="#818cf8" />
          <Stop offset="100%" stopColor="#ec4899" />
        </LinearGradient>
        <LinearGradient id="trackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#1e293b" stopOpacity={0.9} />
          <Stop offset="100%" stopColor="#0f172a" stopOpacity={0.9} />
        </LinearGradient>
      </Defs>

      <Path d={TRACK_PATH} stroke="url(#trackGrad)" strokeWidth="12" fill="none" strokeLinecap="round" />
      <Path d={INNER_PATH} stroke="#1e293b" strokeWidth="1" fill="none" />

      {TICK_GEOMETRY.map(({ val, label, s, e, c }) => (
        <React.Fragment key={val}>
          <Line x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="#334155" strokeWidth="2" />
          <SvgText x={c.x} y={c.y + 3.5} fill="#64748b" fontSize="9.5" fontWeight="bold" textAnchor="middle">
            {label}
          </SvgText>
        </React.Fragment>
      ))}
    </>
  );
});

const NEEDLE_SVG = (
  <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
    <Path d="M 116.5 120 L 120 30 L 123.5 120 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.5" />
    <Circle cx={CX} cy={CY} r="13" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
    <Circle cx={CX} cy={CY} r="4" fill="#38bdf8" />
  </Svg>
);

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 65,
  mass: 0.9,
  overshootClamping: false,
};

export const Speedometer = React.memo(function Speedometer({ speed }: { speed: number }) {
  const animatedRatio = useSharedValue(0);

  useEffect(() => {
    // Springs preserve velocity across rapid updates — eliminates stop-start jumping
    animatedRatio.value = withSpring(speedToGaugeRatio(speed), SPRING_CONFIG);
  }, [speed, animatedRatio]);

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

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center", marginVertical: 12 }}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <StaticDial />
        <AnimatedPath
          d={TRACK_PATH}
          stroke="url(#speedGrad)"
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />
      </Svg>

      {/* GPU-accelerated needle overlay (pure style, no className conflict) */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            width: SIZE,
            height: SIZE,
          },
          needleStyle,
        ]}
      >
        {NEEDLE_SVG}
      </Animated.View>

      {/* Digital Readout */}
      <View pointerEvents="none" style={{ position: "absolute", bottom: 30, alignItems: "center" }}>
        <Text className="text-3xl font-black text-slate-50 font-mono">{speed.toFixed(1)}</Text>
        <Text className="text-slate-500 font-bold text-[9px] uppercase tracking-widest mt-0.5">Mbps</Text>
      </View>
    </View>
  );
});
