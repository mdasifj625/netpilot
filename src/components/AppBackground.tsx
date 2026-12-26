import React from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop, Circle, Line } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export function AppBackground() {
  const pulseA = useSharedValue(0.55);
  const pulseB = useSharedValue(0.35);

  React.useEffect(() => {
    pulseA.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 7500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.5, { duration: 7500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    pulseB.value = withRepeat(
      withSequence(
        withTiming(0.75, { duration: 9500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.3, { duration: 9500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [pulseA, pulseB]);

  const orbTopStyle = useAnimatedStyle(() => ({
    opacity: pulseA.value,
  }));

  const orbAccentStyle = useAnimatedStyle(() => ({
    opacity: pulseB.value,
  }));

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#020617" }}
    >
      {/* Base midnight gradient */}
      <Svg style={{ position: "absolute", top: 0, left: 0 }} height="100%" width="100%">
        <Defs>
          <LinearGradient id="bgBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#040b1d" />
            <Stop offset="48%" stopColor="#020617" />
            <Stop offset="100%" stopColor="#060919" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bgBase)" />
      </Svg>

      {/* Breathing upper sky/cyan ambient mesh orb */}
      <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, orbTopStyle]}>
        <Svg height="100%" width="100%">
          <Defs>
            <RadialGradient id="bgOrbTop" cx="22%" cy="14%" rx="68%" ry="46%">
              <Stop offset="0%" stopColor="#0284c7" stopOpacity="0.42" />
              <Stop offset="45%" stopColor="#1e3a8a" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#bgOrbTop)" />
        </Svg>
      </Animated.View>

      {/* Secondary indigo/emerald lower ambient mesh */}
      <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, orbAccentStyle]}>
        <Svg height="100%" width="100%">
          <Defs>
            <RadialGradient id="bgOrbRight" cx="88%" cy="46%" rx="58%" ry="40%">
              <Stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
              <Stop offset="55%" stopColor="#4c1d95" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="bgOrbBottom" cx="18%" cy="88%" rx="55%" ry="35%">
              <Stop offset="0%" stopColor="#0d9488" stopOpacity="0.22" />
              <Stop offset="60%" stopColor="#0f766e" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#bgOrbRight)" />
          <Rect width="100%" height="100%" fill="url(#bgOrbBottom)" />
        </Svg>
      </Animated.View>

      {/* Precision blueprint dot-matrix & subtle diagonal sheen pattern */}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
        <Svg height="100%" width="100%" preserveAspectRatio="none">
          <Defs>
            <Pattern id="bgDotGrid" width="28" height="28" patternUnits="userSpaceOnUse">
              <Circle cx="1.5" cy="1.5" r="0.9" fill="#38bdf8" fillOpacity="0.13" />
              <Line x1="28" y1="0" x2="0" y2="28" stroke="#94a3b8" strokeOpacity="0.035" strokeWidth="0.6" />
            </Pattern>
            <Pattern id="bgMicroCross" width="112" height="112" patternUnits="userSpaceOnUse">
              <Path
                d="M 53 56 H 59 M 56 53 V 59"
                stroke="#38bdf8"
                fillOpacity="0"
                strokeOpacity="0.18"
                strokeWidth="0.7"
              />
            </Pattern>
            <LinearGradient id="bgVignette" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#020617" stopOpacity="0.15" />
              <Stop offset="50%" stopColor="#020617" stopOpacity="0" />
              <Stop offset="100%" stopColor="#020617" stopOpacity="0.55" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgDotGrid)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgMicroCross)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgVignette)" />
        </Svg>
      </View>
    </View>
  );
}
