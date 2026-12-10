import type { AuthResponse } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";
const TOKEN_KEY = "token";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  if (USE_MOCK) return true;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = tokenStorage.get();
  const isAuthEndpoint = path.startsWith("/auth/");

  if (!isAuthEndpoint && token && !isTokenValid(token)) {
    tokenStorage.clear();
    unauthorizedHandler?.();
    throw new ApiError(401, "Session expired. Please log in again.");
  }

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && !isAuthEndpoint) {
      tokenStorage.clear();
      unauthorizedHandler?.();
    }
    throw new ApiError(res.status, data?.message ?? "Something went wrong");
  }
  return data as T;
}

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export const authApi = {
  login: async (identifier: string, password: string): Promise<AuthResponse> => {
    if (USE_MOCK) {
      await wait();
      return {
        token: "mock-token",
        user: { id: "1", name: identifier.split("@")[0], email: identifier },
      };
    }
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, email: identifier, password }),
    });
  },

  register: async (
    name: string,
    username: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> => {
    if (USE_MOCK) {
      await wait();
      return { token: "mock-token", user: { id: "1", name, username, email } };
    }
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, username, email, password }),
    });
  },
};