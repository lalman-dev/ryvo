import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ArrowRight, MapPin, Search, SlidersHorizontal } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "@/components/Screen";
import { VehicleCard } from "@/components/VehicleCard";
import { api } from "@/lib/api";
import type { Vehicle } from "@/lib/types";
import { colors, radius } from "@/theme/tokens";

const categories = ["all", "luxury", "suv", "sedan", "hatchback", "van", "bike"];
export default function HomeScreen() {
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["vehicles"], queryFn: () => api<{ vehicles: Vehicle[] }>("/api/vehicles") });
  const vehicles = useMemo(() => (data?.vehicles ?? []).filter(v => (category === "all" || v.type === category) && v.name.toLowerCase().includes(search.toLowerCase())), [data, category, search]);
  return <Screen>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, marginBottom: 25 }}>
      <View><Text style={{ color: colors.muted, fontSize: 11, letterSpacing: 2, fontWeight: "700" }}>RYVO / UAE</Text><View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 5 }}><MapPin size={13} color={colors.accent} /><Text style={{ color: colors.text, fontSize: 12 }}>Dubai, United Arab Emirates</Text></View></View>
      <View style={{ width: 42, height: 42, borderRadius: 21, borderColor: colors.line, borderWidth: 1, alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.accent, fontWeight: "900", fontSize: 17 }}>R.</Text></View>
    </View>
    <LinearGradient colors={["#28231B", "#171614", "#141416"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.xl, padding: 23, minHeight: 206, overflow: "hidden", marginBottom: 26 }}>
      <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2.4 }}>THE ART OF ARRIVING</Text>
      <Text style={{ color: colors.text, fontSize: 31, lineHeight: 37, fontWeight: "800", marginTop: 14, maxWidth: 260 }}>Drive beyond{`\n`}the ordinary.</Text>
      <Text style={{ color: "#B8B0A3", fontSize: 12, marginTop: 9 }}>A considered collection. An effortless journey.</Text>
      <Pressable onPress={() => router.push("/(tabs)/explore")} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 20 }}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "800" }}>EXPLORE THE FLEET</Text><ArrowRight color={colors.accent} size={15} /></Pressable>
      <Text style={{ position: "absolute", right: -7, bottom: -45, fontSize: 140, color: "rgba(199,165,106,0.08)", fontWeight: "900" }}>R</Text>
    </LinearGradient>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 15, height: 52, borderWidth: 1, borderColor: colors.line, marginBottom: 21 }}>
      <Search color={colors.muted} size={18} /><TextInput value={search} onChangeText={setSearch} placeholder="Search your next drive" placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, fontSize: 13 }} /><SlidersHorizontal color={colors.accent} size={17} />
    </View>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 13 }}><Text style={{ color: colors.text, fontSize: 21, fontWeight: "800" }}>Curated for you</Text><Text style={{ color: colors.muted, fontSize: 11 }}>{vehicles.length} vehicles</Text></View>
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 19, flexWrap: "wrap" }}>{categories.map(item => <Pressable key={item} onPress={() => setCategory(item)} style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 30, backgroundColor: category === item ? colors.accent : colors.surface, borderWidth: 1, borderColor: category === item ? colors.accent : colors.line }}><Text style={{ color: category === item ? colors.bg : colors.muted, fontSize: 10, fontWeight: "800", textTransform: "capitalize" }}>{item}</Text></Pressable>)}</View>
    {isLoading ? <ActivityIndicator color={colors.accent} style={{ marginTop: 35 }} /> : isError ? <Pressable onPress={() => refetch()}><Text style={{ color: colors.danger }}>Could not load vehicles. Tap to retry.</Text></Pressable> : vehicles.length ? vehicles.map(vehicle => <VehicleCard key={vehicle._id} vehicle={vehicle} onPress={() => router.push(`/vehicle/${vehicle._id}`)} />) : <Text style={{ color: colors.muted, paddingVertical: 30 }}>No vehicles match your search.</Text>}
  </Screen>;
}
