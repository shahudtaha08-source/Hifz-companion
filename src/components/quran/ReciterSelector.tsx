"use client";

import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";

export function ReciterSelector({ translation = false }: { translation?: boolean }) {
  const { reciterId, translationReciterId, reciters, setReciterId, setTranslationReciterId } = useAudioPlayer();
  const options = reciters.filter((r) => translation ? r.kind === "translation" : r.kind !== "translation");
  const value = translation ? translationReciterId : reciterId;
  const selectedReciter = options.find((r) => r.id === value);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-ink-light/65 dark:text-ink-dark/65">
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <span className="shrink-0 font-medium text-rosewood/80 dark:text-blush/80">{translation ? "Urdu voice" : "Reciter"}</span>
        <select
          value={value}
          onChange={(event) => translation ? setTranslationReciterId(event.target.value) : setReciterId(event.target.value)}
          className="min-h-11 min-w-0 flex-1 truncate rounded-xl border border-rosewood/15 bg-white/55 px-2.5 py-2 text-xs text-ink-light outline-none transition focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark"
        >
          {options.map((r) => (
            <option key={r.id} value={r.id}>
              {r.displayName}{r.provider === "unavailable" ? " (direct audio not integrated)" : ""}
            </option>
          ))}
        </select>
      </label>
      {selectedReciter?.externalUrl && (
        <a href={selectedReciter.externalUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center px-1 text-rosewood underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood hover:text-[#704842] dark:text-blush">
          Official channel
        </a>
      )}
    </div>
  );
}
