"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { User } from "@/types/auth";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  login: (payload: { name: string; email: string }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data?.user) {
          setUser({ ...data.user, companyName: data.user.companyName ?? "Startup" });
        } else {
          setUser(null);
        }
      } catch (e) {
        console.error("Auth hydrate failed", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, []);

  const login = async ({ name, email }: { name: string; email: string }) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email }),
    });
    const data = await res.json();
    setUser({ ...data, companyName: "Startup" });
  };

  const logout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
