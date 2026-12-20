"use client";

import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";

export function DailyAyahActions({
  surahId,
  ayahNumber,
}: {
  surahId: number;
  ayahNumber: number;
}) {
  const { play, pause, resume, isCurrent, status, currentAyahRef } = useAudioPlayer();
  const active = isCurrent(surahId, ayahNumber);
  const busy = active && status === "loading";
  const playing = active && status === "playing";
  const paused = active && status === "paused";

  function handlePlayback() {
    if (playing) {
      pause();
      return;
    }
    if (paused) {
      resume();
      return;
    }
    play(surahId, ayahNumber);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePlayback}
        disabled={busy}
        aria-label={playing ? "Pause this Ayah" : "Listen to this Ayah"}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rosewood px-5 text-sm font-medium text-white shadow-tilawa transition hover:bg-[#80574f] disabled:cursor-wait disabled:opacity-70"
      >
        <span aria-hidden="true">{busy ? "…" : playing ? "Ⅱ" : "▶"}</span>
        {busy ? "Loading audio" : playing ? "Pause Ayah" : paused ? "Resume Ayah" : "Listen to Ayah"}
      </button>
      {active && status === "error" && currentAyahRef?.surahId === surahId && currentAyahRef.numberInSurah === ayahNumber && (
        <span role="status" className="text-xs text-rosewood dark:text-blush">
          Audio unavailable. Try again or choose another reciter.
        </span>
      )}
    </div>
  );
}
