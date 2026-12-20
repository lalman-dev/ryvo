import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { api, login as apiLogin, logout as apiLogout } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthContextValue = { user: User | null; loading: boolean; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void>; setUser: (user: User | null) => void };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api<{ user: User }>("/api/mobile/auth/me").then((data) => { if (active) setUser(data.user); }).catch(() => undefined).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const value = useMemo<AuthContextValue>(() => ({
    user, loading, setUser,
    signIn: async (email, password) => setUser(await apiLogin(email, password)),
    signOut: async () => { await apiLogout(); setUser(null); },
  }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error("useAuth must be used inside AuthProvider"); return value; }
