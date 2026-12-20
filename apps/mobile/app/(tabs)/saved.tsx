import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Heart } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { VehicleCard } from "@/components/VehicleCard";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import type { Vehicle } from "@/lib/types";
import { colors, radius } from "@/theme/tokens";
export default function SavedScreen() {
  const router = useRouter(); const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["favorites"], queryFn: () => api<{ vehicles: Vehicle[] }>("/api/favorites"), enabled: !!user });
  return <Screen><Text style={{ color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 8 }}>YOUR SHORTLIST</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "800", marginTop: 8, marginBottom: 23 }}>Saved vehicles</Text>
    {!user ? <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22 }}><Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Sign in to save vehicles</Text><Pressable onPress={() => router.push("/login")} style={{ marginTop: 14 }}><Text style={{ color: colors.accent, fontWeight: "800" }}>SIGN IN →</Text></Pressable></View> : isLoading ? <ActivityIndicator color={colors.accent} /> : (data?.vehicles ?? []).length ? data!.vehicles.map(v => <VehicleCard key={v._id} vehicle={v} onPress={() => router.push(`/vehicle/${v._id}`)} />) : <View style={{ alignItems: "center", paddingVertical: 45 }}><Heart color={colors.accent} size={34} /><Text style={{ color: colors.text, fontSize: 17, fontWeight: "700", marginTop: 14 }}>Nothing saved yet</Text><Text style={{ color: colors.muted, marginTop: 6 }}>Tap the heart on a vehicle to keep it close.</Text></View>}
  </Screen>;
}
