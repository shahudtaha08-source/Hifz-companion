"use client";

import { useState, useSyncExternalStore } from "react";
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

export function DailyAyahActions({
  ayahId,
  surahId,
  ayahNumber,
  surahName,
  page,
}: {
  ayahId: string;
  surahId: number;
  ayahNumber: number;
  surahName: string;
  page: number | null;
}) {
  const { play, pause, resume, isCurrent, status, currentAyahRef } = useAudioPlayer();
  const [bookmarkNotice, setBookmarkNotice] = useState<string | null>(null);
  const bookmarkId = `ayah:${ayahId}`;
  const bookmarked = useSyncExternalStore(
    subscribeToBookmarks,
    () => getQuranBookmarks().some((bookmark) => bookmark.id === bookmarkId),
    () => false
  );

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

  function handleBookmark() {
    if (!page) {
      setBookmarkNotice("This Ayah cannot be bookmarked right now.");
      return;
    }
    try {
      if (bookmarked) {
        removeQuranBookmark(bookmarkId);
        setBookmarkNotice("Removed from your bookmarks.");
      } else {
        saveQuranBookmark({
          id: bookmarkId,
          type: "ayah",
          page,
          surahId,
          surahName,
          ayahNumber,
          createdAt: new Date().toISOString(),
        });
        setBookmarkNotice("Saved to your bookmarks.");
      }
    } catch {
      setBookmarkNotice("Could not save this bookmark in your browser.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePlayback}
          disabled={busy}
          aria-label={playing ? "Pause the Daily Ayah" : "Listen to the Daily Ayah"}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rosewood px-5 text-sm font-semibold text-white shadow-tilawa transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 dark:focus-visible:ring-offset-[#211D23]"
        >
          <span aria-hidden="true">{busy ? "…" : playing ? "Ⅱ" : "▶"}</span>
          {busy ? "Loading audio" : playing ? "Pause Ayah" : paused ? "Resume Ayah" : "Listen to Ayah"}
        </button>
        <button
          type="button"
          onClick={handleBookmark}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? "Remove bookmark for the Daily Ayah" : "Bookmark the Daily Ayah"}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211D23] ${
            bookmarked
              ? "border-rosewood/40 bg-blush/35 text-rosewood dark:border-blush/30 dark:bg-white/10 dark:text-blush"
              : "border-rosewood/20 bg-white/45 text-rosewood hover:bg-champagne/45 dark:border-blush/20 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]"
          }`}
        >
          <span aria-hidden="true">{bookmarked ? "★" : "☆"}</span>
          {bookmarked ? "Saved" : "Bookmark"}
        </button>
      </div>
      {active && status === "error" && currentAyahRef?.surahId === surahId && currentAyahRef.numberInSurah === ayahNumber && (
        <span role="status" className="text-xs text-rosewood dark:text-blush">
          Audio unavailable. Try again or choose another reciter in the reader.
        </span>
      )}
      {bookmarkNotice && (
        <span role="status" aria-live="polite" className="text-xs text-ink-light/65 dark:text-ink-dark/65">
          {bookmarkNotice}
        </span>
      )}
    </div>
  );
}
