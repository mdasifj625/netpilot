import React from "react";
import { ScrollView, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme";

export interface ScreenShellProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: ("top" | "bottom" | "left" | "right")[];
  contentStyle?: ViewStyle;
  refreshControl?: React.ReactElement;
}

export function ScreenShell({
  children,
  scroll = true,
  edges = ["left", "right"],
  contentStyle,
  refreshControl,
}: ScreenShellProps) {
  const { colors, spacing, layout } = useTheme();
  const insets = useSafeAreaInsets();

  const safePadding: ViewStyle = {
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingBottom: edges.includes("bottom") ? insets.bottom : 0,
    paddingLeft: edges.includes("left") ? insets.left : 0,
    paddingRight: edges.includes("right") ? insets.right : 0,
  };

  if (!scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: colors.bgCanvas }, safePadding]}>
        <View
          style={[
            {
              flex: 1,
              width: "100%",
              maxWidth: layout.screenMaxWidth,
              alignSelf: "center",
              paddingHorizontal: spacing.lg,
            },
            contentStyle,
          ]}
        >
          {children}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[{ flex: 1, backgroundColor: colors.bgCanvas }, safePadding]}
      contentContainerStyle={[
        {
          width: "100%",
          maxWidth: layout.screenMaxWidth,
          alignSelf: "center",
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: spacing.xxxl,
          gap: spacing.xl,
        },
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}
