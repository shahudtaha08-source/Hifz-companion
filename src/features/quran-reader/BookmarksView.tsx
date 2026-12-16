"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getQuranBookmarks,
  removeQuranBookmark,
  QURAN_BOOKMARKS_CHANGE_EVENT,
  type QuranBookmark,
} from "@/features/quran-reader/bookmarks";

export function BookmarksView() {
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);

  useEffect(() => {
    const refresh = () => setBookmarks(getQuranBookmarks());
    refresh();
    window.addEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(QURAN_BOOKMARKS_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const pages = bookmarks.filter((bookmark) => bookmark.type === "page");
  const ayahs = bookmarks.filter((bookmark) => bookmark.type === "ayah");

  function renderBookmark(bookmark: QuranBookmark) {
    const href = bookmark.type === "page"
      ? `/reader/page/${bookmark.page}`
      : `/reader/${bookmark.surahId}?ayah=${bookmark.ayahNumber}`;
    return (
      <article key={bookmark.id} className="flex items-center justify-between gap-3 rounded-xl border border-brand-100 dark:border-brand-900 p-3">
        <Link href={href} className="min-w-0 flex-1 hover:text-brand-700 dark:hover:text-brand-200">
          <span className="block text-sm font-medium">{bookmark.type === "page" ? `Mushaf Page ${bookmark.page}` : `${bookmark.surahName} · Ayah ${bookmark.ayahNumber}`}</span>
          <span className="mt-1 block text-[11px] text-ink-light/50 dark:text-ink-dark/50">{bookmark.type === "page" ? "Open saved Quran page" : `Page ${bookmark.page} · Open saved Ayah`}</span>
        </Link>
        <button type="button" onClick={() => removeQuranBookmark(bookmark.id)} aria-label={`Remove bookmark ${bookmark.type === "page" ? `page ${bookmark.page}` : `Ayah ${bookmark.ayahNumber}`}`} className="min-h-9 rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs hover:bg-brand-50 dark:hover:bg-brand-950">Remove</button>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-300">Your saved places</p>
        <h1 className="mt-1 text-2xl font-semibold">Bookmarks</h1>
        <p className="mt-2 text-sm text-ink-light/60 dark:text-ink-dark/60">Page bookmarks save a complete Mushaf page. Ayah bookmarks save one specific verse.</p>
      </div>
      <section className="mb-7">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Bookmarked Pages</h2><span className="text-xs text-ink-light/50 dark:text-ink-dark/50">{pages.length}</span></div>
        {pages.length ? <div className="space-y-2">{pages.map(renderBookmark)}</div> : <p className="rounded-xl border border-dashed border-brand-200 dark:border-brand-800 p-4 text-sm text-ink-light/50 dark:text-ink-dark/50">No page bookmarks yet.</p>}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Bookmarked Ayahs</h2><span className="text-xs text-ink-light/50 dark:text-ink-dark/50">{ayahs.length}</span></div>
        {ayahs.length ? <div className="space-y-2">{ayahs.map(renderBookmark)}</div> : <p className="rounded-xl border border-dashed border-brand-200 dark:border-brand-800 p-4 text-sm text-ink-light/50 dark:text-ink-dark/50">No Ayah bookmarks yet.</p>}
      </section>
      <p className="mt-7 text-[11px] text-ink-light/45 dark:text-ink-dark/45">Bookmarks are currently stored in this browser on this device. Account sync will require user authentication and a persistent backend.</p>
    </div>
  );
}
