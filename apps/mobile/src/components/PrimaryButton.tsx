import { ActivityIndicator, Pressable, Text, type ViewStyle } from "react-native";
import { colors, radius } from "@/theme/tokens";

export function PrimaryButton({ title, onPress, loading = false, disabled = false, style }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; style?: ViewStyle }) {
  return <Pressable onPress={onPress} disabled={disabled || loading} style={[{ minHeight: 54, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, opacity: disabled ? 0.45 : 1 }, style]}>
    {loading ? <ActivityIndicator color={colors.bg} /> : <Text style={{ color: colors.bg, fontSize: 15, fontWeight: "800", letterSpacing: 0.2 }}>{title}</Text>}
  </Pressable>;
}
