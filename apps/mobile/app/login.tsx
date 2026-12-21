import { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { PrimaryButton } from "@/components/PrimaryButton";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { colors, radius } from "@/theme/tokens";

export default function LoginScreen() {
  const router = useRouter(); const { signIn } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password || (mode === "register" && !name.trim())) { Alert.alert("Missing details", "Please complete all fields."); return; }
    setBusy(true);
    try {
      if (mode === "register") await api("/api/auth/register", { method: "POST", body: JSON.stringify({ name: name.trim(), email: email.trim(), password }) }, false);
      await signIn(email.trim(), password); router.back();
    } catch (error) { Alert.alert(mode === "login" ? "Sign in failed" : "Account creation failed", error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  };
  return <Screen><Pressable onPress={() => router.back()} style={{ paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 8 }}><ArrowLeft size={18} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Back</Text></Pressable>
    <Text style={{ color: colors.accent, fontSize: 10, letterSpacing: 2.5, fontWeight: "800", marginTop: 35 }}>WELCOME TO RYVO</Text><Text style={{ color: colors.text, fontSize: 32, fontWeight: "900", marginTop: 10 }}>{mode === "login" ? "Your next drive\nstarts here." : "Create your\nRyvo account."}</Text><Text style={{ color: colors.muted, fontSize: 13, marginTop: 12, marginBottom: 30 }}>A more considered way to move.</Text>
    <View style={{ gap: 14 }}>{mode === "register" && <TextInput value={name} onChangeText={setName} placeholder="Full name" placeholderTextColor={colors.muted} autoCapitalize="words" style={field} />}<TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={field} /><TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry style={field} /></View>
    <PrimaryButton title={mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"} onPress={submit} loading={busy} style={{ marginTop: 22 }} />
    <Pressable onPress={() => setMode(mode === "login" ? "register" : "login")} style={{ alignItems: "center", marginTop: 23 }}><Text style={{ color: colors.muted, fontSize: 12 }}>{mode === "login" ? "New to Ryvo? " : "Already have an account? "}<Text style={{ color: colors.accent, fontWeight: "800" }}>{mode === "login" ? "Create an account" : "Sign in"}</Text></Text></Pressable>
    <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center", marginTop: 38, lineHeight: 16 }}>By continuing, you agree to Ryvo's terms and privacy policy.</Text>
  </Screen>;
}
const field = { height: 54, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, color: colors.text, fontSize: 14 } as const;
