import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../api/client";
import type { AuthUser } from "../types/futsal";
type AuthValue = {
  user: AuthUser | null;
  loading: boolean;
  showLogin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (p: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};
const Context = createContext<AuthValue | undefined>(undefined);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove(["token", "user"]);
    setUser(null);
    setShowLogin(true);
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem("user");
        const token = await AsyncStorage.getItem("token");
        if (raw && token) {
          const saved = JSON.parse(raw) as AuthUser;
          if (saved.role === "customer") {
            const current = await api.profile.get();
            if (current.role === "customer") setUser(current);
            else await AsyncStorage.multiRemove(["token", "user"]);
          } else await AsyncStorage.multiRemove(["token", "user"]);
        }
      } catch {
        await AsyncStorage.multiRemove(["token", "user"]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    const result = await api.auth.login(email.trim(), password);
    if (result.user.role !== "customer")
      throw new Error(
        "Akun owner/admin digunakan pada web pengelola. Mobile hanya untuk akun pelanggan.",
      );
    await AsyncStorage.multiSet([
      ["token", result.token],
      ["user", JSON.stringify(result.user)],
    ]);
    setUser(result.user);
    setShowLogin(false);
  }, []);
  const register = useCallback(
    async (p: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }) => {
      await api.auth.register(p);
    },
    [],
  );
  const refreshUser = useCallback(async () => {
    const u = await api.profile.get();
    setUser(u);
    await AsyncStorage.setItem("user", JSON.stringify(u));
  }, []);
  const value = useMemo(
    () => ({ user, loading, showLogin, login, register, logout, refreshUser }),
    [user, loading, showLogin, login, register, logout, refreshUser],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() {
  const v = useContext(Context);
  if (!v) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return v;
}
