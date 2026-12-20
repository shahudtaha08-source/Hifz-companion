"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeCustomizer } from "@/components/layout/ThemeCustomizer";

type ThemeMode = "light" | "dark" | "system";
const THEME_KEY = "tilawa-theme-mode";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/reader", label: "Read Quran" },
  { href: "/bookmarks", label: "Bookmarks" },
  { href: "/hifz", label: "My Hifz" },
  { href: "/mutashabihat", label: "Similar Ayahs" },
  { href: "/search", label: "Search" },
  { href: "/daily", label: "Daily Ayah" },
  { href: "/tasbih", label: "Tasbih" },
];

export function AppHeader() {
  const [mode, setMode] = useState<ThemeMode>("system");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(THEME_KEY);
      if (!saved) {
        const legacy = window.localStorage.getItem("hifz-theme");
        saved = legacy === "dark" || legacy === "light" ? legacy : "system";
      }
    } catch {
      saved = "system";
    }

    const initial: ThemeMode =
      saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = (nextMode: ThemeMode) => {
      const shouldUseDark = nextMode === "dark" || (nextMode === "system" && media.matches);
      document.documentElement.classList.toggle("dark", shouldUseDark);
      document.documentElement.dataset.theme = nextMode;
    };

    setMode(initial);
    apply(initial);

    const onSystemChange = () => {
      let currentMode: string | null = null;
      try { currentMode = window.localStorage.getItem(THEME_KEY); } catch { currentMode = "system"; }
      if (!currentMode || currentMode === "system") apply("system");
    };
    media.addEventListener("change", onSystemChange);
    return () => media.removeEventListener("change", onSystemChange);
  }, []);

  function changeMode(nextMode: ThemeMode) {
    setMode(nextMode);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const shouldUseDark = nextMode === "dark" || (nextMode === "system" && media.matches);
    document.documentElement.classList.toggle("dark", shouldUseDark);
    document.documentElement.dataset.theme = nextMode;
    window.dispatchEvent(new CustomEvent("hifz-theme-change", { detail: { dark: shouldUseDark, mode: nextMode } }));
    try {
      window.localStorage.setItem(THEME_KEY, nextMode);
      window.localStorage.setItem("hifz-theme", shouldUseDark ? "dark" : "light");
    } catch {
      // The chosen mode remains active for this session.
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-rosewood/15 bg-paper-light/90 backdrop-blur-xl dark:border-blush/10 dark:bg-paper-dark/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Tilawa home">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rosewood text-lg font-semibold text-white shadow-tilawa">ت</span>
          <span className="min-w-0">
            <span className="block text-lg font-semibold tracking-tight text-rosewood dark:text-blush">Tilawa</span>
            <span className="hidden text-[10px] uppercase tracking-[0.2em] text-ink-light/50 dark:text-ink-dark/50 sm:block">Read · Listen · Reflect</span>
          </span>
        </Link>

        <nav className="hidden xl:flex items-center gap-5 text-sm" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="whitespace-nowrap text-ink-light/75 transition-colors hover:text-rosewood dark:text-ink-dark/75 dark:hover:text-blush">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <label className="sr-only" htmlFor="tilawa-theme-mode">Appearance mode</label>
          <select
            id="tilawa-theme-mode"
            value={mode}
            onChange={(event) => changeMode(event.target.value as ThemeMode)}
            className="min-h-11 max-w-[112px] rounded-full border border-rosewood/20 bg-transparent px-2 text-xs font-medium text-rosewood outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/20 dark:text-blush sm:px-3"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <div className="hidden sm:block"><ThemeCustomizer /></div>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="grid min-h-11 min-w-11 place-items-center rounded-xl border border-rosewood/20 text-lg text-rosewood transition hover:bg-champagne/50 dark:border-blush/20 dark:text-blush dark:hover:bg-white/5 xl:hidden"
          >
            {menuOpen ? "×" : "☰"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="xl:hidden border-t border-rosewood/10 bg-paper-light/95 px-4 py-4 dark:border-blush/10 dark:bg-paper-dark/95" aria-label="Mobile navigation">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-xl border border-rosewood/10 bg-white/50 px-3 py-2.5 text-sm text-ink-light transition hover:border-rosewood/30 hover:bg-champagne/40 dark:border-white/10 dark:bg-white/5 dark:text-ink-dark">
                {link.label}
              </Link>
            ))}
            <div className="col-span-2 flex flex-wrap items-center gap-3 px-1 sm:col-span-3">
              <label className="text-xs font-medium text-ink-light/70 dark:text-ink-dark/70" htmlFor="tilawa-theme-mode-mobile">Appearance</label>
              <select id="tilawa-theme-mode-mobile" value={mode} onChange={(event) => changeMode(event.target.value as ThemeMode)} className="min-h-11 rounded-xl border border-rosewood/20 bg-transparent px-3 text-sm text-rosewood dark:border-blush/20 dark:text-blush">
                <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
              </select>
              <ThemeCustomizer />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
