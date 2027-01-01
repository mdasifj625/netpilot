import React from "react";
import { View } from "react-native";
import { useTheme } from "../design-system";

// Matte flat instrument canvas — ambient gradient orbs and dot-matrix wallpaper removed (ADR-0003).
export function AppBackground() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.bgCanvas,
      }}
    />
  );
}
