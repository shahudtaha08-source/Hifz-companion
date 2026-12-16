"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "hifz-accent-color";
const DEFAULT_ACCENT = "#3a6342";
const SHADE_STEPS: Array<[number, number, "white" | "black" | "accent"]> = [
  [50, 0.94, "white"], [100, 0.88, "white"], [200, 0.75, "white"],
  [300, 0.62, "white"], [400, 0.48, "white"], [500, 0.35, "white"],
  [600, 0, "accent"], [700, 0.15, "black"], [800, 0.30, "black"],
  [900, 0.45, "black"], [950, 0.65, "black"],
];

function applyAccent(hex: string) {
  const normalized = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return;
  const rgb = [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16));
  const root = document.documentElement;
  for (const [shade, mix, direction] of SHADE_STEPS) {
    const channels = rgb.map((channel) => {
      if (direction === "white") return Math.round(channel * (1 - mix) + 255 * mix);
      if (direction === "black") return Math.round(channel * (1 - mix));
      return channel;
    });
    root.style.setProperty(`--brand-${shade}`, channels.join(" "));
  }
  root.style.setProperty("--brand-600-solid", hex);
}

export function ThemeCustomizer() {
  const [accent, setAccent] = useState(DEFAULT_ACCENT);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) {
        setAccent(saved);
        applyAccent(saved);
      }
    } catch {
      // Customization remains available for this session if storage is blocked.
    }
  }, []);

  function changeAccent(value: string) {
    setAccent(value);
    applyAccent(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // The selected accent still applies until the page is closed.
    }
  }

  return (
    <label className="inline-flex min-h-10 items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 px-3 text-xs text-ink-light/80 dark:text-ink-dark/80">
      <span>Accent</span>
      <input
        type="color"
        aria-label="Choose accent colour"
        value={accent}
        onChange={(event) => changeAccent(event.target.value)}
        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
      />
    </label>
  );
}
