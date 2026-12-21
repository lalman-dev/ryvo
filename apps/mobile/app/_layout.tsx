import "react-native-gesture-handler";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StripeProvider } from "@stripe/stripe-react-native";
import { QueryProvider } from "@/providers/QueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import { colors } from "@/theme/tokens";

export default function RootLayout() {
  return <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || "pk_test_configure_me"} merchantIdentifier="merchant.com.lalman.ryvo">
    <QueryProvider><AuthProvider><StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: "fade_from_bottom" }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
        <Stack.Screen name="vehicle/[id]" />
        <Stack.Screen name="booking/checkout" />
      </Stack>
    </AuthProvider></QueryProvider>
  </StripeProvider>;
}
