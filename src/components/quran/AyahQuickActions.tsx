"use client";

import { useState, useSyncExternalStore } from "react";
import type { AyahWithSurah } from "@/types/quran";
import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";
import {
  getQuranBookmarks,
  removeQuranBookmark,
  saveQuranBookmark,
  QURAN_BOOKMARKS_CHANGE_EVENT,
} from "@/features/quran-reader/bookmarks";

function subscribeToBookmarks(callback: () => void) {
  window.addEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function AyahQuickActions({
  ayah,
  onOpenTools,
  className = "",
}: {
  ayah: AyahWithSurah;
  onOpenTools?: () => void;
  className?: string;
}) {
  const { play, pause, resume, isCurrent, status } = useAudioPlayer();
  const [notice, setNotice] = useState<string | null>(null);
  const bookmarkId = `ayah:${ayah.id}`;
  const bookmarked = useSyncExternalStore(
    subscribeToBookmarks,
    () => getQuranBookmarks().some((bookmark) => bookmark.id === bookmarkId),
    () => false
  );

  const active = isCurrent(ayah.surahId, ayah.numberInSurah);
  const busy = active && status === "loading";
  const playing = active && status === "playing";
  const paused = active && status === "paused";
  const playbackName = `${ayah.surah.nameTransliterated} ${ayah.surahId}:${ayah.numberInSurah}`;
  const playbackLabel = busy
    ? `Loading ${playbackName}`
    : playing
      ? `Pause ${playbackName}`
      : paused
        ? `Resume ${playbackName}`
        : `Listen to ${playbackName}`;

  function handlePlayback() {
    if (playing) {
      pause();
      return;
    }
    if (paused) {
      resume();
      return;
    }
    play(ayah.surahId, ayah.numberInSurah);
  }

  function handleBookmark() {
    if (!ayah.page) {
      setNotice("Page information is unavailable for this Ayah.");
      return;
    }
    try {
      if (bookmarked) {
        removeQuranBookmark(bookmarkId);
        setNotice("Bookmark removed.");
      } else {
        saveQuranBookmark({
          id: bookmarkId,
          type: "ayah",
          page: ayah.page,
          surahId: ayah.surahId,
          surahName: ayah.surah.nameTransliterated,
          ayahNumber: ayah.numberInSurah,
          createdAt: new Date().toISOString(),
        });
        setNotice("Ayah bookmarked.");
      }
    } catch {
      setNotice("Could not save this bookmark in this browser.");
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handlePlayback}
        disabled={busy}
        aria-label={playbackLabel}
        aria-busy={busy}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rosewood px-4 text-xs font-semibold text-white shadow-tilawa transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 dark:focus-visible:ring-offset-[#211D23]"
      >
        <span aria-hidden="true">{busy ? "..." : playing ? "||" : ">"}</span>
        {busy ? "Loading" : playing ? "Pause" : paused ? "Resume" : "Listen"}
      </button>
      <button
        type="button"
        onClick={handleBookmark}
        aria-pressed={bookmarked}
        aria-label={bookmarked ? "Remove bookmark for this Ayah" : "Bookmark this Ayah"}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
          bookmarked
            ? "border-rosewood/35 bg-blush/30 text-rosewood dark:border-blush/25 dark:bg-white/10 dark:text-blush"
            : "border-rosewood/20 bg-white/55 text-rosewood hover:bg-champagne/45 dark:border-blush/20 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]"
        }`}
      >
        <span aria-hidden="true">{bookmarked ? "★" : "☆"}</span>
        {bookmarked ? "Saved" : "Bookmark"}
      </button>
      {onOpenTools && (
        <button
          type="button"
          onClick={onOpenTools}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rosewood/20 bg-white/40 px-3.5 text-xs font-medium text-rosewood transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/20 dark:bg-white/[0.03] dark:text-blush dark:hover:bg-white/[0.07]"
        >
          Ayah tools <span aria-hidden="true">→</span>
        </button>
      )}
      {notice && (
        <span role="status" aria-live="polite" className="text-[11px] text-ink-light/60 dark:text-ink-dark/60">
          {notice}
        </span>
      )}
    </div>
  );
}
