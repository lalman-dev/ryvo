import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Heart, Fuel, Users, Settings2 } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { PrimaryButton } from "@/components/PrimaryButton";
import { api } from "@/lib/api";
import type { Vehicle } from "@/lib/types";
import { useAuth } from "@/providers/AuthProvider";
import { colors, radius } from "@/theme/tokens";

const plusDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
export default function VehicleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const queryClient = useQueryClient(); const { user } = useAuth();
  const [startDate, setStartDate] = useState(plusDays(1)); const [endDate, setEndDate] = useState(plusDays(3)); const [pickupLocation, setPickupLocation] = useState("Dubai"); const [busy, setBusy] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ["vehicle", id], queryFn: () => api<{ vehicle: Vehicle }>(`/api/vehicles/${id}`) });
  const { data: favoriteData } = useQuery({ queryKey: ["favorites"], queryFn: () => api<{ vehicles: Vehicle[] }>("/api/favorites"), enabled: !!user });
  const vehicle = data?.vehicle;
  const saved = favoriteData?.vehicles.some((item) => item._id === id) ?? false;
  const toggleSaved = async () => {
    if (!user) { router.push("/login"); return; }
    try { await api("/api/favorites", { method: "POST", body: JSON.stringify({ vehicleId: id, action: saved ? "remove" : "add" }) }); queryClient.invalidateQueries({ queryKey: ["favorites"] }); }
    catch (e) { Alert.alert("Unable to save", e instanceof Error ? e.message : "Try again."); }
  };
  const book = async () => {
    if (!user) { router.push("/login"); return; }
    setBusy(true);
    try {
      const result = await api<{ booking: { _id: string } }>("/api/bookings", { method: "POST", body: JSON.stringify({ vehicleId: id, startDate, endDate, pickupLocation }) });
      router.push({ pathname: "/booking/checkout", params: { bookingId: result.booking._id } });
    } catch (e) { Alert.alert("Unable to reserve", e instanceof Error ? e.message : "Please try different dates."); }
    finally { setBusy(false); }
  };
  if (isLoading) return <Screen><ActivityIndicator color={colors.accent} style={{ marginTop: 70 }} /></Screen>;
  if (!vehicle) return <Screen><Text style={{ color: colors.text }}>Vehicle not found.</Text></Screen>;
  return <Screen contentStyle={{ paddingTop: 0 }}>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13 }}><Pressable onPress={() => router.back()}><ArrowLeft color={colors.text} size={22} /></Pressable><Text style={{ color: colors.muted, fontSize: 10, letterSpacing: 2, fontWeight: "800" }}>RYVO COLLECTION</Text><Pressable onPress={toggleSaved}><Heart color={saved ? colors.accent : colors.text} fill={saved ? colors.accent : "transparent"} size={21} /></Pressable></View>
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ height: 250, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface }}>
      {(vehicle.images?.length ? vehicle.images : [vehicle.image]).map((uri, index) => <Image key={`${uri}-${index}`} source={{ uri }} contentFit="cover" style={{ width: 340, height: 250, marginRight: 5 }} />)}
    </ScrollView>
    <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 23, textTransform: "uppercase" }}>{vehicle.type} / AVAILABLE</Text>
    <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginTop: 7 }}><Text style={{ color: colors.text, fontSize: 27, fontWeight: "900", flex: 1, marginRight: 10 }}>{vehicle.name}</Text><Text style={{ color: colors.accent, fontSize: 18, fontWeight: "900" }}>AED {vehicle.pricePerDay}<Text style={{ color: colors.muted, fontSize: 10, fontWeight: "500" }}>/day</Text></Text></View>
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 21, marginTop: 12 }}>{vehicle.description}</Text>
    <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.md, padding: 16, marginTop: 20 }}>
      {[[Users, `${vehicle.seats} seats`], [Settings2, vehicle.transmission], [Fuel, vehicle.fuel]] .map(([Icon, label], i) => { const I = Icon as typeof Users; return <View key={i} style={{ alignItems: "center", gap: 7 }}><I color={colors.accent} size={18} /><Text style={{ color: colors.muted, fontSize: 10, textTransform: "capitalize" }}>{label as string}</Text></View>; })}
    </View>
    <Text style={{ color: colors.text, fontSize: 17, fontWeight: "800", marginTop: 26, marginBottom: 13 }}>Included with your drive</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{vehicle.features.map(feature => <View key={feature} style={{ borderRadius: 30, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8 }}><Text style={{ color: colors.muted, fontSize: 11 }}>{feature}</Text></View>)}</View>
    <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 28, marginBottom: 14 }}>Reserve this vehicle</Text>
    <View style={{ gap: 12 }}><TextInput value={startDate} onChangeText={setStartDate} placeholder="Pickup date · YYYY-MM-DD" placeholderTextColor={colors.muted} style={field} /><TextInput value={endDate} onChangeText={setEndDate} placeholder="Return date · YYYY-MM-DD" placeholderTextColor={colors.muted} style={field} /><TextInput value={pickupLocation} onChangeText={setPickupLocation} placeholder="Pickup location" placeholderTextColor={colors.muted} style={field} /></View>
    <Text style={{ color: colors.muted, fontSize: 10, marginTop: 9 }}>Dates use YYYY-MM-DD. Final availability and pricing are verified securely by Ryvo.</Text>
    <PrimaryButton title="CONTINUE TO PAYMENT" onPress={book} loading={busy} style={{ marginTop: 17 }} />
  </Screen>;
}
const field = { height: 52, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, color: colors.text, fontSize: 13 } as const;
