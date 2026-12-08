// Auth state for the mobile app. Tokens are kept in the platform secure store
// (iOS Keychain / Android Keystore) via expo-secure-store, per the security
// design. Refreshes once on a 401.

import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, authApi, type UserResponse } from "./api";
import { registerForPush } from "./push";

const ACCESS_KEY = "ajoring.accessToken";
const REFRESH_KEY = "ajoring.refreshToken";

interface AuthState {
  user: UserResponse | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  register: (email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  authFetch: <T>(fn: (accessToken: string) => Promise<T>) => Promise<T>;
}

const AuthContext = createContext<AuthState | null>(null);

async function storeTokens(accessToken: string, refreshToken: string) {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

async function clearTokens() {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const access = await SecureStore.getItemAsync(ACCESS_KEY);
    if (!access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await authApi.me(access));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
        if (refresh) {
          try {
            const tokens = await authApi.refresh(refresh);
            await storeTokens(tokens.accessToken, tokens.refreshToken);
            setUser(await authApi.me(tokens.accessToken));
            setLoading(false);
            return;
          } catch {
            // fall through to clearing
          }
        }
      }
      await clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  // Once signed in, register this device for push (best-effort, keyless).
  useEffect(() => {
    if (user) void registerForPush(authFetch);
    // authFetch is stable; depend only on the signed-in user id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** Run an API call with the access token, refreshing once on 401. */
  const authFetch = useCallback(async <T,>(fn: (accessToken: string) => Promise<T>): Promise<T> => {
    const access = await SecureStore.getItemAsync(ACCESS_KEY);
    if (!access) throw new ApiError(401, "UNAUTHENTICATED", "Not signed in");
    try {
      return await fn(access);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
        if (!refresh) throw err;
        const tokens = await authApi.refresh(refresh);
        await storeTokens(tokens.accessToken, tokens.refreshToken);
        return await fn(tokens.accessToken);
      }
      throw err;
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await authApi.login(email, password);
    await storeTokens(tokens.accessToken, tokens.refreshToken);
    setUser(await authApi.me(tokens.accessToken));
  }, []);

  const googleLogin = useCallback(async (idToken: string) => {
    const tokens = await authApi.google(idToken);
    await storeTokens(tokens.accessToken, tokens.refreshToken);
    setUser(await authApi.me(tokens.accessToken));
  }, []);

  const register = useCallback(async (email: string, password: string, phone?: string) => {
    await authApi.register(email, password, phone);
    await login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // ignore; clear locally regardless
      }
    }
    await clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, googleLogin, register, logout, authFetch }),
    [user, loading, login, googleLogin, register, logout, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
