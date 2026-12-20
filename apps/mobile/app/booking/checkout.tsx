import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStripe } from "@stripe/stripe-react-native";
import { useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, ShieldCheck } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { PrimaryButton } from "@/components/PrimaryButton";
import { api } from "@/lib/api";
import { colors, radius } from "@/theme/tokens";

export default function CheckoutScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>(); const router = useRouter(); const { initPaymentSheet, presentPaymentSheet } = useStripe(); const queryClient = useQueryClient();
  const [ready, setReady] = useState(false); const [busy, setBusy] = useState(false); const [amount, setAmount] = useState<number | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api<{ paymentIntentClientSecret: string; amount: number }>("/api/mobile/payments/intent", { method: "POST", body: JSON.stringify({ bookingId }) });
        if (!data.paymentIntentClientSecret) throw new Error("Payment setup did not return a payment secret.");
        const result = await initPaymentSheet({ paymentIntentClientSecret: data.paymentIntentClientSecret, merchantDisplayName: "Ryvo Vehicle Rentals", returnURL: "ryvo://stripe-redirect", allowsDelayedPaymentMethods: false, defaultBillingDetails: {} });
        if (result.error) throw new Error(result.error.message);
        if (active) { setAmount(data.amount); setReady(true); }
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Unable to prepare payment."); }
    })();
    return () => { active = false; };
  }, [bookingId, initPaymentSheet]);
  const pay = async () => {
    setBusy(true);
    const result = await presentPaymentSheet();
    if (result.error) {
      if (result.error.code !== "Canceled") Alert.alert("Payment not completed", result.error.message);
      setBusy(false); return;
    }
    await queryClient.invalidateQueries({ queryKey: ["bookings"] });
    Alert.alert("Payment submitted", "Your payment was submitted securely. Ryvo will confirm your booking after Stripe verifies the payment.", [{ text: "View bookings", onPress: () => router.replace("/(tabs)/bookings") }]);
    setBusy(false);
  };
  return <Screen><Text style={{ color: colors.accent, fontSize: 10, letterSpacing: 2, fontWeight: "800", marginTop: 8 }}>SECURE CHECKOUT</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "900", marginTop: 8 }}>Complete your booking.</Text>
    <View style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.lg, padding: 20, marginTop: 25 }}><View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><LockKeyhole size={18} color={colors.accent} /><Text style={{ color: colors.text, fontWeight: "800", fontSize: 15 }}>Payment protected by Stripe</Text></View><Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 11 }}>Your card details are handled by Stripe's native payment sheet. Ryvo does not store your card number.</Text><View style={{ height: 1, backgroundColor: colors.line, marginVertical: 18 }} /><Text style={{ color: colors.muted, fontSize: 11 }}>TOTAL DUE</Text><Text style={{ color: colors.accent, fontSize: 29, fontWeight: "900", marginTop: 5 }}>{amount === null ? "—" : `AED ${amount.toLocaleString("en-AE", { minimumFractionDigits: 2 })}`}</Text></View>
    {error ? <Text style={{ color: colors.danger, marginTop: 18, lineHeight: 20 }}>{error}</Text> : !ready ? <View style={{ flexDirection: "row", gap: 10, alignItems: "center", marginTop: 22 }}><ActivityIndicator color={colors.accent} /><Text style={{ color: colors.muted, fontSize: 12 }}>Preparing secure payment…</Text></View> : <PrimaryButton title="PAY SECURELY" onPress={pay} loading={busy} style={{ marginTop: 22 }} />}
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 19 }}><ShieldCheck color={colors.success} size={16} /><Text style={{ color: colors.muted, fontSize: 10 }}>Your booking is confirmed only after verified payment.</Text></View>
  </Screen>;
}
