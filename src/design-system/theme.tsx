import React, { createContext, useContext, useMemo } from "react";
import { useColorScheme, type TextStyle } from "react-native";
import {
  COLOR_PALETTES,
  type ColorTokens,
  FONT_FAMILIES,
  ICON_SIZE,
  LAYOUT,
  RADIUS,
  type ResolvedThemeMode,
  SPACING,
  type ThemePreference,
  TYPOGRAPHY,
  type TypeStyle,
} from "./tokens";

export interface ThemeValue {
  preference: ThemePreference;
  mode: ResolvedThemeMode;
  isDark: boolean;
  colors: ColorTokens;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  icon: typeof ICON_SIZE;
  layout: typeof LAYOUT;
  fontsLoaded: boolean;
  type: (role: keyof typeof TYPOGRAPHY) => TextStyle;
}

const defaultType = (role: keyof typeof TYPOGRAPHY, fontsLoaded: boolean): TextStyle => {
  const spec: TypeStyle = TYPOGRAPHY[role];
  return {
    fontFamily: fontsLoaded ? spec.fontFamily : undefined,
    fontSize: spec.fontSize,
    lineHeight: spec.lineHeight,
    fontWeight: fontsLoaded ? undefined : spec.fontWeight,
    letterSpacing: spec.letterSpacing,
    fontVariant: spec.tabular ? ["tabular-nums"] : undefined,
  };
};

const fallbackTheme: ThemeValue = {
  preference: "dark",
  mode: "dark",
  isDark: true,
  colors: COLOR_PALETTES.dark,
  spacing: SPACING,
  radius: RADIUS,
  icon: ICON_SIZE,
  layout: LAYOUT,
  fontsLoaded: false,
  type: (role) => defaultType(role, false),
};

const ThemeContext = createContext<ThemeValue>(fallbackTheme);

export interface ThemeProviderProps {
  preference: ThemePreference;
  fontsLoaded?: boolean;
  children: React.ReactNode;
}

export function ThemeProvider({ preference, fontsLoaded = false, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const mode: ResolvedThemeMode = useMemo(() => {
    if (preference === "system") {
      return systemScheme === "light" ? "light" : "dark";
    }
    return preference;
  }, [preference, systemScheme]);

  const value = useMemo<ThemeValue>(() => {
    const colors = COLOR_PALETTES[mode];
    return {
      preference,
      mode,
      isDark: mode !== "light",
      colors,
      spacing: SPACING,
      radius: RADIUS,
      icon: ICON_SIZE,
      layout: LAYOUT,
      fontsLoaded,
      type: (role) => defaultType(role, fontsLoaded),
    };
  }, [mode, preference, fontsLoaded]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

export { FONT_FAMILIES };
