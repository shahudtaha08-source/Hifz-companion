"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getQuranBookmarks,
  QURAN_BOOKMARKS_CHANGE_EVENT,
  type QuranBookmark,
} from "@/features/quran-reader/bookmarks";

function subscribeToBookmarks(callback: () => void) {
  window.addEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function bookmarkHref(bookmark: QuranBookmark) {
  return bookmark.type === "page"
    ? `/reader/page/${bookmark.page}`
    : `/reader/${bookmark.surahId}?ayah=${bookmark.ayahNumber}`;
}

function bookmarkTitle(bookmark: QuranBookmark) {
  return bookmark.type === "page"
    ? `Mushaf Page ${bookmark.page}`
    : `${bookmark.surahName} · Ayah ${bookmark.ayahNumber}`;
}

export function DashboardReadingShelf() {
  const snapshot = useSyncExternalStore(
    subscribeToBookmarks,
    () => JSON.stringify(getQuranBookmarks()),
    () => "[]"
  );
  const bookmarks = useMemo<QuranBookmark[]>(() => {
    try {
      const parsed: unknown = JSON.parse(snapshot);
      return Array.isArray(parsed) ? (parsed as QuranBookmark[]) : [];
    } catch {
      return [];
    }
  }, [snapshot]);
  const recent = useMemo(
    () =>
      [...bookmarks]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
        .slice(0, 3),
    [bookmarks]
  );
  const latest = recent[0];

  return (
    <article className="flex h-full flex-col rounded-[1.75rem] border border-rosewood/12 bg-champagne/35 p-5 shadow-tilawa sm:p-6 dark:border-blush/10 dark:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood dark:text-blush">
            Reading
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Your reading shelf</h2>
        </div>
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blush/45 text-lg text-rosewood dark:bg-white/10 dark:text-blush"
        >
          ☆
        </span>
      </div>

      {bookmarks.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col justify-between rounded-2xl border border-dashed border-rosewood/25 bg-white/35 p-5 dark:border-blush/20 dark:bg-white/[0.03]">
          <div>
            <p className="text-sm font-semibold">No saved places yet.</p>
            <p className="mt-1 text-sm leading-6 text-ink-light/70 dark:text-ink-dark/70">
              Bookmark a page or an Ayah while you read. It will appear here so you can return to it quickly.
            </p>
          </div>
          <Link
            href="/reader/1?ayah=1"
            className="mt-4 inline-flex min-h-11 w-fit items-center rounded-full bg-rosewood px-4 text-sm font-medium text-white transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211D23]"
          >
            Start reading
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-4xl font-semibold tabular-nums text-rosewood dark:text-blush">
              {bookmarks.length}
            </span>
            <span className="text-sm text-ink-light/65 dark:text-ink-dark/65">
              saved {bookmarks.length === 1 ? "place" : "places"} on this device
            </span>
          </div>
          {latest && (
            <Link
              href={bookmarkHref(latest)}
              className="group mt-4 block rounded-2xl border border-rosewood/15 bg-white/55 p-4 transition hover:border-rosewood/35 hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/10 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/75 dark:text-blush/75">
                Last saved
              </p>
              <p className="mt-1 flex items-center justify-between gap-2 text-sm font-semibold">
                <span className="truncate">{bookmarkTitle(latest)}</span>
                <span aria-hidden="true" className="text-rosewood transition-transform group-hover:translate-x-0.5 dark:text-blush">→</span>
              </p>
            </Link>
          )}
          {recent.length > 1 && (
            <ul className="mt-3 space-y-1.5">
              {recent.slice(1).map((bookmark) => (
                <li key={bookmark.id}>
                  <Link
                    href={bookmarkHref(bookmark)}
                    className="flex min-h-10 items-center justify-between gap-2 rounded-xl px-2 text-xs text-ink-light/75 transition hover:bg-white/45 hover:text-rosewood dark:text-ink-dark/75 dark:hover:bg-white/[0.05] dark:hover:text-blush"
                  >
                    <span className="truncate">{bookmarkTitle(bookmark)}</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
            <Link
              href="/bookmarks"
              className="inline-flex min-h-10 items-center text-sm font-medium text-rosewood underline underline-offset-4 hover:text-[#704842] dark:text-blush"
            >
              View all bookmarks
            </Link>
            <span className="text-[11px] text-ink-light/50 dark:text-ink-dark/50">Saved in this browser</span>
          </div>
        </>
      )}
    </article>
  );
}
