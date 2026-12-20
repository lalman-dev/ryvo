import type { PropsWithChildren } from "react";
import { ScrollView, View, type ScrollViewProps, type ViewStyle } from "react-native";
import { colors, space } from "@/theme/tokens";

export function Screen({ children, scroll = true, contentStyle }: PropsWithChildren<{ scroll?: boolean; contentStyle?: ViewStyle }>) {
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg }, contentStyle]}>{children}</View>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={[{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 112 }, contentStyle]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}
