export type ThemePreference = "system" | "dark" | "light" | "amoled";
export type ResolvedThemeMode = "dark" | "light" | "amoled";

export interface ColorTokens {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgSubtle: string;
  borderHairline: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnAccent: string;
  accentPrimary: string;
  accentSoft: string;
  switchTrackOff: string;
  switchThumbOn: string;
  switchThumbOff: string;
  statusSuccess: string;
  statusSuccessSoft: string;
  statusWarning: string;
  statusWarningSoft: string;
  statusDanger: string;
  statusDangerSoft: string;
  chartPrimary: string;
  chartSecondary: string;
  chartGrid: string;
  chartAxis: string;
}

// Dark default follows docs/upgrade.md Section 20 exactly with unslop matte contrast discipline.
export const DARK_COLORS: ColorTokens = {
  bgCanvas: "#0B0F14",
  bgSurface: "#121923",
  bgElevated: "#192331",
  bgSubtle: "#0E141C",
  borderHairline: "#243041",
  borderStrong: "#344256",
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  textMuted: "#8292A8",
  textOnAccent: "#07111F",
  accentPrimary: "#4DA3FF",
  accentSoft: "rgba(77, 163, 255, 0.12)",
  switchTrackOff: "#243041",
  switchThumbOn: "#FFFFFF",
  switchThumbOff: "#94A3B8",
  statusSuccess: "#22C55E",
  statusSuccessSoft: "rgba(34, 197, 94, 0.12)",
  statusWarning: "#F59E0B",
  statusWarningSoft: "rgba(245, 158, 11, 0.12)",
  statusDanger: "#F87171",
  statusDangerSoft: "rgba(248, 113, 113, 0.12)",
  chartPrimary: "#4DA3FF",
  chartSecondary: "#94A3B8",
  chartGrid: "#1E2937",
  chartAxis: "#344256",
};

export const AMOLED_COLORS: ColorTokens = {
  ...DARK_COLORS,
  bgCanvas: "#000000",
  bgSurface: "#0B0F14",
  bgElevated: "#131B26",
  bgSubtle: "#070A0E",
  borderHairline: "#1E2836",
  borderStrong: "#2E3B4E",
  switchTrackOff: "#1E2836",
};

export const LIGHT_COLORS: ColorTokens = {
  bgCanvas: "#F5F7FA",
  bgSurface: "#FFFFFF",
  bgElevated: "#EAEFF5",
  bgSubtle: "#F8FAFC",
  borderHairline: "#D7DEE8",
  borderStrong: "#BAC5D5",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#5E6B7E",
  textOnAccent: "#FFFFFF",
  accentPrimary: "#155DB8",
  accentSoft: "rgba(21, 93, 184, 0.09)",
  switchTrackOff: "#CBD5E1",
  switchThumbOn: "#FFFFFF",
  switchThumbOff: "#FFFFFF",
  statusSuccess: "#126932",
  statusSuccessSoft: "rgba(18, 105, 50, 0.10)",
  statusWarning: "#92400E",
  statusWarningSoft: "rgba(146, 64, 14, 0.10)",
  statusDanger: "#B91C1C",
  statusDangerSoft: "rgba(185, 28, 28, 0.10)",
  chartPrimary: "#155DB8",
  chartSecondary: "#64748B",
  chartGrid: "#E2E8F0",
  chartAxis: "#94A3B8",
};

export const COLOR_PALETTES: Record<ResolvedThemeMode, ColorTokens> = {
  dark: DARK_COLORS,
  amoled: AMOLED_COLORS,
  light: LIGHT_COLORS,
};

// Strict 4dp base spacing scale.
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  bar: 4,
  control: 8,
  card: 12,
  sheet: 16,
  pill: 999,
} as const;

export const ICON_SIZE = {
  inline: 16,
  row: 18,
  nav: 20,
  empty: 24,
  strokeWidth: 1.75,
} as const;

export const LAYOUT = {
  screenMaxWidth: 720,
  touchTargetMin: 48,
  tabBarHeight: 62,
} as const;

export const FONT_FAMILIES = {
  sansRegular: "IBMPlexSans_400Regular",
  sansMedium: "IBMPlexSans_500Medium",
  sansSemiBold: "IBMPlexSans_600SemiBold",
  monoRegular: "JetBrainsMono_400Regular",
  monoMedium: "JetBrainsMono_500Medium",
  monoSemiBold: "JetBrainsMono_600SemiBold",
} as const;

export interface TypeStyle {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  fontWeight: "400" | "500" | "600";
  letterSpacing: number;
  tabular?: boolean;
}

// Hard readability floor: 11sp. Zero fontWeight 900 shouty headers.
export const TYPOGRAPHY: Record<string, TypeStyle> = {
  metricHero: {
    fontFamily: FONT_FAMILIES.monoSemiBold,
    fontSize: 36,
    lineHeight: 40,
    fontWeight: "600",
    letterSpacing: -0.8,
    tabular: true,
  },
  screenTitle: {
    fontFamily: FONT_FAMILIES.sansSemiBold,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
  metricCard: {
    fontFamily: FONT_FAMILIES.monoSemiBold,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "600",
    letterSpacing: -0.3,
    tabular: true,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILIES.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    letterSpacing: 0,
  },
  body: {
    fontFamily: FONT_FAMILIES.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
    letterSpacing: 0,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILIES.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    letterSpacing: 0,
  },
  label: {
    fontFamily: FONT_FAMILIES.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    letterSpacing: 0.1,
  },
  monoValue: {
    fontFamily: FONT_FAMILIES.monoMedium,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: -0.1,
    tabular: true,
  },
  caption: {
    fontFamily: FONT_FAMILIES.sansRegular,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "400",
    letterSpacing: 0.15,
  },
  captionMono: {
    fontFamily: FONT_FAMILIES.monoRegular,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "400",
    letterSpacing: 0.1,
    tabular: true,
  },
};

export const ELEVATION = {
  flat: {
    borderWidth: 1,
  },
} as const;

export const CHART_STYLE = {
  strokeWidthPrimary: 2,
  strokeWidthSecondary: 1.5,
  gridStrokeWidth: 1,
  axisFontSize: 11,
  secondaryDashArray: "4 4",
} as const;

export const TOKENS = {
  colors: COLOR_PALETTES,
  spacing: SPACING,
  radius: RADIUS,
  icon: ICON_SIZE,
  layout: LAYOUT,
  fonts: FONT_FAMILIES,
  typography: TYPOGRAPHY,
  elevation: ELEVATION,
  chart: CHART_STYLE,
} as const;
