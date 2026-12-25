import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, { useSharedValue, withTiming, useAnimatedProps, Easing } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { getTargetMax } from "../../../utils/networkMath";
import { useAppStore } from "../../../store/useAppStore";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedGPath = Animated.createAnimatedComponent(Path);

const START_ANGLE = 135;
const SWEEP_ANGLE = 270;
const RADIUS = 95;
const CX = 120;
const CY = 120;

const startRad = (START_ANGLE * Math.PI) / 180;
const endRad = ((START_ANGLE + SWEEP_ANGLE) * Math.PI) / 180;
const trackStartX = CX + RADIUS * Math.cos(startRad);
const trackStartY = CY + RADIUS * Math.sin(startRad);
const trackEndX = CX + RADIUS * Math.cos(endRad);
const trackEndY = CY + RADIUS * Math.sin(endRad);
const TRACK_PATH = `M ${trackStartX.toFixed(2)} ${trackStartY.toFixed(2)} A ${RADIUS} ${RADIUS} 0 1 1 ${trackEndX.toFixed(2)} ${trackEndY.toFixed(2)}`;
const ARC_LENGTH = (SWEEP_ANGLE / 360) * 2 * Math.PI * RADIUS;

const innerR = 78;
const innerD = `M ${(CX + innerR * Math.cos(startRad)).toFixed(2)} ${(CY + innerR * Math.sin(startRad)).toFixed(2)} A ${innerR} ${innerR} 0 1 1 ${(CX + innerR * Math.cos(endRad)).toFixed(2)} ${(CY + innerR * Math.sin(endRad)).toFixed(2)}`;

export const Speedometer = ({ speed }: { speed: number }) => {
  const enableHaptics = useAppStore((s) => s.settings.enableHaptics);
  const targetMax = getTargetMax(speed);
  const progress = useSharedValue(0);

  useEffect(() => {
    const ratio = Math.max(0, Math.min(1, speed / targetMax));
    progress.value = withTiming(ratio, { duration: 240, easing: Easing.out(Easing.cubic) });
  }, [speed, targetMax, progress]);

  useEffect(() => {
    if (enableHaptics && targetMax > 100) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [targetMax, enableHaptics]);

  const activeArcProps = useAnimatedProps(() => ({
    strokeDashoffset: ARC_LENGTH * (1 - progress.value),
  }));

  const needleProps = useAnimatedProps(() => {
    const angle = -135 + progress.value * SWEEP_ANGLE;
    return {
      transform: [
        { translateX: CX },
        { translateY: CY },
        { rotate: `${angle}deg` },
        { translateX: -CX },
        { translateY: -CY },
      ],
    };
  });

  const ticks = Array.from({ length: 11 }, (_, i) => Math.round((targetMax / 10) * i));
  const labelTicks = Array.from({ length: 6 }, (_, i) => Math.round((targetMax / 5) * i));

  const getTickCoords = (value: number, tickRadius: number) => {
    const tickAngle = -135 + (value / targetMax) * SWEEP_ANGLE;
    const angleRad = ((tickAngle - 90) * Math.PI) / 180;
    return {
      x: CX + tickRadius * Math.cos(angleRad),
      y: CY + tickRadius * Math.sin(angleRad),
    };
  };

  return (
    <View className="items-center justify-center relative my-4">
      <Svg width="240" height="240" viewBox="0 0 240 240">
        <Defs>
          <LinearGradient id="speedGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#0ea5e9" />
            <Stop offset="50%" stopColor="#818cf8" />
            <Stop offset="100%" stopColor="#ec4899" />
          </LinearGradient>
          <LinearGradient id="trackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#1e293b" stopOpacity={0.8} />
            <Stop offset="100%" stopColor="#0f172a" stopOpacity={0.8} />
          </LinearGradient>
        </Defs>

        <Path d={TRACK_PATH} stroke="url(#trackGrad)" strokeWidth="12" fill="none" strokeLinecap="round" />

        <AnimatedPath
          d={TRACK_PATH}
          stroke="url(#speedGrad)"
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          animatedProps={activeArcProps}
        />

        <Path d={innerD} stroke="#1e293b" strokeWidth="1" fill="none" />

        {ticks.map((val) => {
          const s = getTickCoords(val, 84);
          const e = getTickCoords(val, 91);
          const isActive = speed >= val && speed > 0;
          return (
            <Line
              key={val}
              x1={s.x}
              y1={s.y}
              x2={e.x}
              y2={e.y}
              stroke={isActive ? "#38bdf8" : "#334155"}
              strokeWidth={isActive ? "2.5" : "1.5"}
            />
          );
        })}

        {labelTicks.map((val) => {
          const c = getTickCoords(val, 64);
          const isActive = speed >= val && speed > 0;
          return (
            <SvgText
              key={val}
              x={c.x}
              y={c.y + 3.5}
              fill={isActive ? "#f8fafc" : "#475569"}
              fontSize="10"
              fontWeight="bold"
              textAnchor="middle"
            >
              {val}
            </SvgText>
          );
        })}

        <AnimatedGPath
          d="M 116 120 L 120 32 L 124 120 Z"
          fill="#38bdf8"
          stroke="#0284c7"
          strokeWidth="0.5"
          animatedProps={needleProps}
        />

        <Circle cx={CX} cy={CY} r="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
        <Circle cx={CX} cy={CY} r="4" fill="#38bdf8" />
      </Svg>

      <View className="absolute bottom-8 items-center">
        <Text className="text-3xl font-black text-slate-50">{speed.toFixed(1)}</Text>
        <Text className="text-slate-500 font-bold text-[9px] uppercase tracking-widest mt-0.5">Mbps</Text>
        <View className="bg-slate-950/80 border border-slate-800/80 rounded-full px-2 py-0.5 mt-1.5">
          <Text className="text-slate-400 font-mono text-[7px] uppercase tracking-wider font-extrabold">
            Max {targetMax}M
          </Text>
        </View>
      </View>
    </View>
  );
};
