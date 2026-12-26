import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, RadialGradient, Stop } from "react-native-svg";
import Animated, { useSharedValue, withSpring, useAnimatedProps, useAnimatedStyle } from "react-native-reanimated";
import { GAUGE_TICKS, speedToGaugeRatio } from "../../../utils/networkMath";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 244;
const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const RADIUS = 96;
const CX = SIZE / 2;
const CY = SIZE / 2;
const GRADIENT_ID = "cyberSpeedGrad";
const NEEDLE_COLOR = "#22d3ee";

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

const TRACK_PATH = makeArcPath(RADIUS);
const OUTER_RING_PATH = makeArcPath(112, 128, 412);
const INNER_TELEMETRY_PATH = makeArcPath(77);
const ARC_LENGTH = (SWEEP_ANGLE / 360) * 2 * Math.PI * RADIUS;

const SEGMENTS = GAUGE_TICKS.length - 1;
const MAJOR_TICKS = GAUGE_TICKS.map((val, idx) => {
  const angleDeg = -135 + (idx / SEGMENTS) * SWEEP_ANGLE;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    val,
    label: val >= 1000 ? "1G" : String(val),
    s: { x: CX + 82 * Math.cos(rad), y: CY + 82 * Math.sin(rad) },
    e: { x: CX + 90 * Math.cos(rad), y: CY + 90 * Math.sin(rad) },
    dot: { x: CX + 106 * Math.cos(rad), y: CY + 106 * Math.sin(rad) },
    c: { x: CX + 63 * Math.cos(rad), y: CY + 63 * Math.sin(rad) },
  };
});

const MINOR_TICKS = Array.from({ length: SEGMENTS * 4 + 1 }, (_, i) => i)
  .filter((i) => i % 4 !== 0)
  .map((i) => {
    const angleDeg = -135 + (i / (SEGMENTS * 4)) * SWEEP_ANGLE;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      key: i,
      s: { x: CX + 85.5 * Math.cos(rad), y: CY + 85.5 * Math.sin(rad) },
      e: { x: CX + 89.5 * Math.cos(rad), y: CY + 89.5 * Math.sin(rad) },
    };
  });

// Cyber Telemetry dial face for Net Speed testing — distinct from GPS Motorsport cluster
const StaticDial = React.memo(function StaticDial() {
  return (
    <>
      <Defs>
        <LinearGradient id={GRADIENT_ID} x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#06b6d4" />
          <Stop offset="52%" stopColor="#6366f1" />
          <Stop offset="100%" stopColor="#ec4899" />
        </LinearGradient>
        <LinearGradient id={`${GRADIENT_ID}Track`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#1e293b" stopOpacity={0.95} />
          <Stop offset="100%" stopColor="#0b1120" stopOpacity={0.95} />
        </LinearGradient>
        <RadialGradient id={`${GRADIENT_ID}Plate`} cx="50%" cy="46%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#0c1930" stopOpacity="0.95" />
          <Stop offset="70%" stopColor="#070f20" stopOpacity="0.88" />
          <Stop offset="100%" stopColor="#020617" stopOpacity="0.1" />
        </RadialGradient>
      </Defs>

      <Circle cx={CX} cy={CY} r={108} fill={`url(#${GRADIENT_ID}Plate)`} />
      <Circle
        cx={CX}
        cy={CY}
        r={52}
        stroke="#1e293b"
        strokeWidth="1"
        strokeDasharray="3 5"
        fill="none"
        opacity={0.75}
      />
      <Circle cx={CX} cy={CY} r={34} stroke="#0ea5e9" strokeWidth="0.6" fill="none" opacity={0.22} />

      <Path
        d={OUTER_RING_PATH}
        stroke="#38bdf8"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        strokeDasharray="4 6"
        fill="none"
        strokeLinecap="round"
      />

      <Path d={TRACK_PATH} stroke={`url(#${GRADIENT_ID}Track)`} strokeWidth="11" fill="none" strokeLinecap="round" />
      <Path
        d={INNER_TELEMETRY_PATH}
        stroke="#334155"
        strokeWidth="1"
        strokeDasharray="2 4"
        fill="none"
        opacity={0.85}
      />

      {MINOR_TICKS.map(({ key, s, e }) => (
        <Line key={key} x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="#334155" strokeWidth="1" opacity={0.7} />
      ))}

      {MAJOR_TICKS.map(({ val, label, s, e, dot, c }) => (
        <React.Fragment key={val}>
          <Circle cx={dot.x} cy={dot.y} r="1.4" fill="#38bdf8" fillOpacity="0.45" />
          <Line x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <SvgText x={c.x} y={c.y + 3.5} fill="#94a3b8" fontSize="9.5" fontWeight="bold" textAnchor="middle">
            {label}
          </SvgText>
        </React.Fragment>
      ))}
    </>
  );
});

// Cyber blade needle with luminous white core and floating double-ring hub
const NEEDLE_SVG = (
  <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
    <Path d="M 118.5 122 L 122 28 L 125.5 122 Z" fill={NEEDLE_COLOR} stroke="#0284c7" strokeWidth="0.6" />
    <Path d="M 121 108 L 122 36 L 123 108 Z" fill="#f0f9ff" opacity={0.85} />
    <Circle cx={CX} cy={CY} r="17" fill={NEEDLE_COLOR} fillOpacity="0.14" />
    <Circle cx={CX} cy={CY} r="12.5" fill="#061124" stroke={NEEDLE_COLOR} strokeWidth="2.2" />
    <Circle cx={CX} cy={CY} r="6.5" fill="#0b1830" stroke="#e0f2fe" strokeWidth="1" opacity={0.6} />
    <Circle cx={CX} cy={CY} r="3.2" fill="#e0f2fe" />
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
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center", marginVertical: 10 }}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <StaticDial />

        <AnimatedPath
          d={TRACK_PATH}
          stroke={`url(#${GRADIENT_ID})`}
          strokeWidth="20"
          strokeOpacity="0.22"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />

        <AnimatedPath
          d={TRACK_PATH}
          stroke={`url(#${GRADIENT_ID})`}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />
      </Svg>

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

      <View pointerEvents="none" style={{ position: "absolute", bottom: 24, alignItems: "center" }}>
        <Text
          className="font-black text-slate-50 font-mono"
          style={{
            fontSize: 31,
            lineHeight: 35,
            textShadowColor: "rgba(34, 211, 238, 0.35)",
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 10,
          }}
        >
          {speed.toFixed(1)}
        </Text>
        <View
          style={{
            marginTop: 2,
            paddingHorizontal: 8,
            paddingVertical: 1.5,
            borderRadius: 999,
            backgroundColor: "rgba(14, 165, 233, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(56, 189, 248, 0.3)",
          }}
        >
          <Text className="font-black uppercase tracking-widest" style={{ fontSize: 8.5, color: "#7dd3fc" }}>
            Mbps
          </Text>
        </View>
      </View>
    </View>
  );
});
