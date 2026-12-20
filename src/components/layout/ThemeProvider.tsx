"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  LEGACY_THEME_STORAGE_KEY,
  applyThemeMode,
  isThemeMode,
  readStoredThemeMode,
  resolveThemeMode,
  storeThemeMode,
} from "@/lib/theme";
import type { ThemeMode } from "@/lib/theme";

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const initialSystemDark = media.matches;
    let initialMode: ThemeMode = "system";

    try {
      initialMode = readStoredThemeMode();
    } catch {
      initialMode = "system";
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved theme mode after hydration
    setSystemDark(initialSystemDark);
    setModeState(initialMode);
    applyThemeMode(initialMode, initialSystemDark, false);

    function handleSystemChange(event: MediaQueryListEvent) {
      setSystemDark(event.matches);
      const currentMode = readStoredThemeMode();
      if (currentMode === "system") {
        applyThemeMode("system", event.matches, true);
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY && event.key !== LEGACY_THEME_STORAGE_KEY) return;
      const nextMode = readStoredThemeMode();
      setModeState(nextMode);
      applyThemeMode(nextMode, media.matches, true);
    }

    function handleThemeChange(event: Event) {
      const detail = (event as CustomEvent<{ mode?: unknown }>).detail;
      if (isThemeMode(detail?.mode)) setModeState(detail.mode);
    }

    media.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);

    return () => {
      media.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    };
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = resolveThemeMode(nextMode, systemPrefersDark);
    setSystemDark(systemPrefersDark);
    setModeState(nextMode);
    storeThemeMode(nextMode, dark);
    applyThemeMode(nextMode, systemPrefersDark, true);
  }, []);

  const isDark = mode === "dark" || (mode === "system" && systemDark);
  const value = useMemo(() => ({ mode, isDark, setMode }), [mode, isDark, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
