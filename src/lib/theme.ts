export type ThemeMode = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "tilawa-theme-mode";
export const LEGACY_THEME_STORAGE_KEY = "hifz-theme";
export const THEME_CHANGE_EVENT = "hifz-theme-change";

export const THEME_INIT_SCRIPT = `(function(){try{var mode=localStorage.getItem("tilawa-theme-mode");if(mode!=="light"&&mode!=="dark"&&mode!=="system"){var legacy=localStorage.getItem("hifz-theme");mode=legacy==="dark"||legacy==="light"?legacy:"system";}var dark=mode==="dark"||(mode==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var root=document.documentElement;root.classList.toggle("dark",dark);root.dataset.theme=mode;}catch(error){}})();`;

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeMode(saved)) return saved;
    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (legacy === "light" || legacy === "dark") return legacy;
  } catch {
    // Browser storage is unavailable; keep the system preference.
  }
  return "system";
}

export function resolveThemeMode(mode: ThemeMode, systemPrefersDark: boolean): boolean {
  return mode === "dark" || (mode === "system" && systemPrefersDark);
}

export function applyThemeMode(mode: ThemeMode, systemPrefersDark: boolean, notify = true): boolean {
  const dark = resolveThemeMode(mode, systemPrefersDark);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.dataset.theme = mode;
  if (notify) {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode, dark } }));
  }
  return dark;
}

export function storeThemeMode(mode: ThemeMode, dark: boolean): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    // Keep the legacy key in sync for older pages and bookmarks that still read it.
    window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    // The chosen mode still applies for this session.
  }
}
