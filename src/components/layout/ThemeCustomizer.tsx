"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "hifz-accent-color";
const DEFAULT_ACCENT = "#3a6342";
const SHADE_STEPS: Array<[number, number]> = [
  [50, 0.94], [100, 0.88], [200, 0.75], [300, 0.62], [400, 0.48],
  [500, 0.35], [600, 0.24], [700, 0.15], [800, 0.10], [900, 0.06], [950, 0.025],
];

function applyAccent(hex: string) {
  const normalized = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return;
  const rgb = [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16));
  const root = document.documentElement;
  for (const [shade, whiteMix] of SHADE_STEPS) {
    const channels = rgb.map((channel) => Math.round(channel * (1 - whiteMix) + 255 * whiteMix));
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
