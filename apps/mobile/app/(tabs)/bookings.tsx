import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import type { Booking, Vehicle } from "@/lib/types";
import { colors, radius, space } from "@/theme/tokens";
export default function BookingsScreen() {
  const router = useRouter(); const { user, loading } = useAuth();
  const { data, isLoading, refetch } = useQuery({ queryKey: ["bookings"], queryFn: () => api<{ bookings: Booking[] }>("/api/bookings"), enabled: !!user });
  return <Screen><Text style={{ color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 8 }}>YOUR JOURNEYS</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "800", marginTop: 8, marginBottom: 23 }}>My bookings</Text>
    {loading || isLoading ? <ActivityIndicator color={colors.accent} /> : !user ? <View style={{ backgroundColor: colors.surface, padding: 22, borderRadius: radius.lg }}><Text style={{ color: colors.text, fontSize: 17, fontWeight: "700" }}>Sign in to see your bookings</Text><Text style={{ color: colors.muted, marginTop: 7, marginBottom: 17 }}>Your upcoming and past journeys will live here.</Text><Pressable onPress={() => router.push("/login")}><Text style={{ color: colors.accent, fontWeight: "800" }}>SIGN IN →</Text></Pressable></View> : (data?.bookings ?? []).length === 0 ? <View style={{ alignItems: "center", paddingVertical: 50 }}><CalendarDays color={colors.accent} size={34} /><Text style={{ color: colors.text, fontWeight: "700", fontSize: 17, marginTop: 15 }}>No journeys yet</Text><Text style={{ color: colors.muted, marginTop: 6 }}>Your next great drive starts here.</Text><Pressable onPress={() => router.push("/(tabs)/explore")} style={{ marginTop: 20 }}><Text style={{ color: colors.accent, fontWeight: "800" }}>EXPLORE VEHICLES</Text></Pressable></View> : (data?.bookings ?? []).map(booking => { const vehicle = booking.vehicleId as Vehicle; return <View key={booking._id} style={{ padding: 17, borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, marginBottom: space.md }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: colors.text, fontWeight: "800", fontSize: 16 }}>{vehicle?.name ?? "Vehicle"}</Text><Text style={{ color: booking.status === "confirmed" ? colors.success : colors.accent, textTransform: "capitalize", fontSize: 11, fontWeight: "800" }}>{booking.status}</Text></View><Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{new Date(booking.startDate).toLocaleDateString()} — {new Date(booking.endDate).toLocaleDateString()}</Text><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 15 }}><Text style={{ color: colors.accent, fontWeight: "800" }}>AED {booking.totalPrice.toLocaleString()}</Text><Text style={{ color: colors.muted, fontSize: 11 }}>{booking.paymentStatus ?? "pending"}</Text></View></View>; })}
    {!!user && <Pressable onPress={() => refetch()} style={{ padding: 12, alignItems: "center" }}><Text style={{ color: colors.muted, fontSize: 11 }}>Refresh bookings</Text></Pressable>}
  </Screen>;
}
