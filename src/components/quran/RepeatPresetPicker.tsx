"use client";

import { REPEAT_PRESETS } from "@/types/audio";

export function RepeatPresetPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (count: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Repeat count">
      {REPEAT_PRESETS.map((count) => (
        <button
          type="button"
          key={count}
          onClick={() => onChange(count)}
          aria-pressed={value === count}
          className={`flex h-11 min-h-11 w-11 min-w-11 items-center justify-center rounded-full border text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
            value === count
              ? "border-rosewood bg-rosewood text-white shadow-sm"
              : "border-rosewood/15 bg-white/40 text-ink-light/75 hover:border-rosewood/40 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark/75"
          }`}
        >
          {count === 1 ? "1×" : count}
        </button>
      ))}
    </div>
  );
}
