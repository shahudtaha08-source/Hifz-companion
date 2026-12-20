"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "tilawa-accent-color";
const DEFAULT_ACCENT = "#986B62";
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
      const initial = saved && /^#[0-9a-fA-F]{6}$/.test(saved) ? saved : DEFAULT_ACCENT;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved accent after hydration
      setAccent(initial);
      applyAccent(initial);
    } catch {
      applyAccent(DEFAULT_ACCENT);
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

  function resetAccent() {
    changeAccent(DEFAULT_ACCENT);
  }

  return (
    <div className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rosewood/20 px-3 text-xs text-ink-light/80 dark:border-blush/20 dark:text-ink-dark/80">
      <label htmlFor="tilawa-accent" className="font-medium">Accent</label>
      <input
        id="tilawa-accent"
        type="color"
        aria-label="Choose accent colour"
        value={accent}
        onChange={(event) => changeAccent(event.target.value)}
        className="h-11 w-11 min-h-11 min-w-11 cursor-pointer rounded border-0 bg-transparent p-2"
      />
      <button type="button" onClick={resetAccent} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-1 underline underline-offset-2 hover:text-rosewood focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:hover:text-blush">
        Reset
      </button>
    </div>
  );
}
