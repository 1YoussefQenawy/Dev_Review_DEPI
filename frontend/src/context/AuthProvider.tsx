import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./auth-context";
import { authApi, isTokenValid, setUnauthorizedHandler, tokenStorage } from "../services/api";
import type { AuthResponse, User } from "../types";

const USER_KEY = "user";

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function getInitialAuthState(): { token: string | null; user: User | null; expired: boolean } {
  const storedToken = tokenStorage.get();
  if (!storedToken) {
    return { token: null, user: null, expired: false };
  }
  if (!isTokenValid(storedToken)) {
    tokenStorage.clear();
    localStorage.removeItem(USER_KEY);
    return { token: null, user: null, expired: true };
  }
  return { token: storedToken, user: loadUser(), expired: false };
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(getInitialAuthState);
  const [token, setToken] = useState<string | null>(initial.token);
  const [user, setUser] = useState<User | null>(initial.user);
  const [sessionExpired, setSessionExpired] = useState<boolean>(initial.expired);

  const save = (res: AuthResponse) => {
    tokenStorage.set(res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    setSessionExpired(false);
  };

  const clearAuth = useCallback((expired: boolean) => {
    tokenStorage.clear();
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setSessionExpired(expired);
  }, []);

  const login = async (identifier: string, password: string) => {
    save(await authApi.login(identifier, password));
  };

  const register = async (name: string, username: string, email: string, password: string) => {
    save(await authApi.register(name, username, email, password));
  };

  const logout = useCallback(() => {
    clearAuth(false);
  }, [clearAuth]);

  useEffect(() => {
    setUnauthorizedHandler(() => clearAuth(true));
    return () => setUnauthorizedHandler(null);
  }, [clearAuth]);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!token, sessionExpired, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}