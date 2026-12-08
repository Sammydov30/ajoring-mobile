// Light/dark theme for the mobile app, mirroring the web/admin design language
// (teal brand). Components read colours from useTheme() so the whole app flips
// with one toggle. The choice is persisted; the default follows the OS.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance } from "react-native";
import * as SecureStore from "expo-secure-store";

export type Scheme = "light" | "dark";

export interface ThemeColors {
  scheme: Scheme;
  brand: string;
  brandDark: string;
  brandText: string; // links / accents, legible on the current surface
  onBrand: string; // text on a brand-filled surface
  bg: string;
  card: string;
  surface2: string;
  border: string;
  inputBorder: string;
  text: string;
  muted: string;
  danger: string;
}

const light: ThemeColors = {
  scheme: "light",
  brand: "#0d9488",
  brandDark: "#115e59",
  brandText: "#0f766e",
  onBrand: "#ffffff",
  bg: "#f3f6fa",
  card: "#ffffff",
  surface2: "#eef2f7",
  border: "#e3e9f1",
  inputBorder: "#cbd5e1",
  text: "#0f1b2d",
  muted: "#5e6b7e",
  danger: "#dc2626",
};

const dark: ThemeColors = {
  scheme: "dark",
  brand: "#0d9488",
  brandDark: "#0b7f75",
  brandText: "#5eead4",
  onBrand: "#ffffff",
  bg: "#080f1d",
  card: "#0f1a2d",
  surface2: "#16233b",
  border: "#22314b",
  inputBorder: "#2b3a54",
  text: "#e7eef8",
  muted: "#90a1ba",
  danger: "#f87171",
};

const PALETTES: Record<Scheme, ThemeColors> = { light, dark };
const STORAGE_KEY = "ajoring.theme";

interface ThemeState {
  colors: ThemeColors;
  scheme: Scheme;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setScheme] = useState<Scheme>(() => Appearance.getColorScheme() ?? "light");

  // Load the persisted preference once; overrides the OS default if present.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (active && (stored === "light" || stored === "dark")) setScheme(stored);
      } catch {
        // ignore - keep the OS-derived default
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggle = useCallback(() => {
    setScheme((prev) => {
      const next: Scheme = prev === "dark" ? "light" : "dark";
      void SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeState>(() => ({ colors: PALETTES[scheme], scheme, toggle }), [scheme, toggle]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
