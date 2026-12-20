import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { ArrowUpRight, Users, Zap } from "lucide-react-native";
import type { Vehicle } from "@/lib/types";
import { colors, radius, space } from "@/theme/tokens";

export function VehicleCard({ vehicle, onPress }: { vehicle: Vehicle; onPress: () => void }) {
  return <Pressable onPress={onPress} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, overflow: "hidden", marginBottom: space.md, borderWidth: 1, borderColor: colors.line }}>
    <View style={{ height: 184, backgroundColor: colors.surfaceRaised }}>
      <Image source={{ uri: vehicle.image }} contentFit="cover" transition={250} style={{ width: "100%", height: "100%" }} />
      <View style={{ position: "absolute", top: 14, left: 14, backgroundColor: "rgba(11,11,12,0.78)", paddingHorizontal: 11, paddingVertical: 7, borderRadius: 30 }}><Text style={{ color: colors.text, fontSize: 10, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" }}>{vehicle.type}</Text></View>
      <View style={{ position: "absolute", right: 14, bottom: 14, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><ArrowUpRight color={colors.bg} size={18} /></View>
    </View>
    <View style={{ padding: space.md, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 19, fontWeight: "700", flex: 1, marginRight: 8 }}>{vehicle.name}</Text>
        <Text style={{ color: colors.accent, fontWeight: "800", fontSize: 17 }}>AED {vehicle.pricePerDay}<Text style={{ color: colors.muted, fontWeight: "500", fontSize: 11 }}>/day</Text></Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><Users size={14} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{vehicle.seats} seats</Text></View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><Zap size={14} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{vehicle.transmission}</Text></View>
        <Text style={{ color: colors.muted, fontSize: 12, textTransform: "capitalize" }}>{vehicle.fuel}</Text>
      </View>
    </View>
  </Pressable>;
}
