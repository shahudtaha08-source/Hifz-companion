"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeCustomizer } from "@/components/layout/ThemeCustomizer";
import { useTheme } from "@/components/layout/ThemeProvider";
import type { ThemeMode } from "@/lib/theme";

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

function isCurrentPath(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppHeader() {
  const pathname = usePathname();
  const { mode, setMode } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  function changeMode(nextMode: ThemeMode) {
    setMode(nextMode);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-rosewood/12 bg-paper-light/85 shadow-[0_1px_0_rgb(152_107_98_/_0.06)] backdrop-blur-xl dark:border-blush/10 dark:bg-paper-dark/85">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-10 focus:items-center focus:rounded-full focus:bg-rosewood focus:px-4 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2"
          aria-label="Tilawa home"
        >
          <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/60 bg-gradient-to-br from-[#E9DCC7] to-[#DDBBB5] shadow-tilawa dark:border-white/10 dark:from-white/10 dark:to-white/[0.04]">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-rosewood text-base font-semibold text-white">۞</span>
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-semibold leading-tight tracking-tight text-rosewood dark:text-blush">
              Tilawa
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-ink-light/50 sm:block dark:text-ink-dark/50">
              Read · Listen · Reflect
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-rosewood/10 bg-white/40 p-1 text-sm xl:flex dark:border-blush/10 dark:bg-white/[0.03]" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => {
            const active = isCurrentPath(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
                  active
                    ? "bg-champagne/80 text-rosewood shadow-[inset_0_1px_0_rgb(255_255_255_/_0.5)] dark:bg-white/10 dark:text-blush"
                    : "text-ink-light/70 hover:bg-white/60 hover:text-rosewood dark:text-ink-dark/70 dark:hover:bg-white/[0.06] dark:hover:text-blush"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <label className="sr-only" htmlFor="tilawa-theme-mode">Appearance mode</label>
          <select
            id="tilawa-theme-mode"
            value={mode}
            onChange={(event) => changeMode(event.target.value as ThemeMode)}
            className="min-h-11 max-w-[112px] rounded-full border border-rosewood/20 bg-white/40 px-2 text-xs font-medium text-rosewood outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/20 dark:bg-white/[0.04] dark:text-blush sm:px-3"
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
            className="grid min-h-11 min-w-11 place-items-center rounded-xl border border-rosewood/20 bg-white/35 text-lg text-rosewood transition hover:bg-champagne/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/20 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08] xl:hidden"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-rosewood/10 bg-paper-light/95 px-4 py-4 backdrop-blur-xl xl:hidden dark:border-blush/10 dark:bg-paper-dark/95" aria-label="Mobile navigation">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_LINKS.map((link) => {
              const active = isCurrentPath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
                    active
                      ? "border-rosewood/30 bg-champagne/55 font-medium text-rosewood dark:border-blush/20 dark:bg-white/10 dark:text-blush"
                      : "border-rosewood/10 bg-white/50 text-ink-light hover:border-rosewood/30 hover:bg-champagne/40 dark:border-white/10 dark:bg-white/5 dark:text-ink-dark dark:hover:bg-white/[0.08]"
                  }`}
                >
                  {link.label}
                  {active && <span aria-hidden="true" className="text-xs">●</span>}
                </Link>
              );
            })}
            <div className="col-span-2 flex flex-wrap items-center gap-3 px-1 pt-1 sm:col-span-3">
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
