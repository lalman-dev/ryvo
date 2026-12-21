import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Search } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { VehicleCard } from "@/components/VehicleCard";
import { api } from "@/lib/api";
import type { Vehicle } from "@/lib/types";
import { colors, radius } from "@/theme/tokens";
export default function ExploreScreen() {
  const router = useRouter(); const [query, setQuery] = useState("");
  const { data, isLoading } = useQuery({ queryKey: ["vehicles"], queryFn: () => api<{ vehicles: Vehicle[] }>("/api/vehicles") });
  const list = (data?.vehicles ?? []).filter(v => `${v.name} ${v.type} ${v.fuel}`.toLowerCase().includes(query.toLowerCase()));
  return <Screen><Text style={{ color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 8 }}>DISCOVER</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "800", marginTop: 8, marginBottom: 18 }}>Find your drive.</Text>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 14, height: 52, borderWidth: 1, borderColor: colors.line, marginBottom: 20 }}><Search size={17} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Model, class or fuel" placeholderTextColor={colors.muted} style={{ color: colors.text, flex: 1 }} /></View>
    <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 14 }}>{isLoading ? "Loading fleet…" : `${list.length} vehicles available`}</Text>
    {list.map(vehicle => <VehicleCard key={vehicle._id} vehicle={vehicle} onPress={() => router.push(`/vehicle/${vehicle._id}`)} />)}
  </Screen>;
}
