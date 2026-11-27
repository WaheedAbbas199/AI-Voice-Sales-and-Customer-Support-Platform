"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, tokens, RANK, type Role, type User } from "./api";

type Ctx = { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>; register: (b: any) => Promise<void>; logout: () => void; can: (r: Role) => boolean };
const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  useEffect(() => {
    if (!tokens.access()) { setLoading(false); return; }
    api<User>("/auth/me").then(setUser).catch(() => tokens.clear()).finally(() => setLoading(false));
  }, []);
  const finish = (d: any) => { tokens.save(d.access_token, d.refresh_token); return api<User>("/auth/me").then(setUser); };
  const login = useCallback(async (email: string, password: string) => { await finish(await api("/auth/login", { body: { email, password } })); }, []);
  const register = useCallback(async (b: any) => { await finish(await api("/auth/register", { body: b })); }, []);
  const logout = useCallback(() => { tokens.clear(); setUser(null); router.push("/login"); }, [router]);
  const can = useCallback((r: Role) => !!user && RANK[user.role] >= RANK[r], [user]);
  return <AuthCtx.Provider value={{ user, loading, login, register, logout, can }}>{children}</AuthCtx.Provider>;
}
