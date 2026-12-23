"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, TouchEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AyahWithSurah, HifzStatus, SurahSummary } from "@/types/quran";
import { AyahToolsPanel, type AyahTranslations } from "@/components/quran/AyahToolsPanel";
import { AyahToolsDrawer } from "@/components/quran/AyahToolsDrawer";
import { ReciterSelector } from "@/components/quran/ReciterSelector";
import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";
import { ReaderNavigation } from "@/features/quran-reader/ReaderNavigation";
import { saveQuranBookmark } from "@/features/quran-reader/bookmarks";

const STATUS_DOT_CLASS: Record<HifzStatus | "NOT_STARTED", string> = {
  NOT_STARTED: "bg-transparent", LEARNING: "bg-gold-500", MEMORIZED: "bg-brand-500", NEEDS_REVISION: "bg-orange-400", WEAK: "bg-red-400", RE_MEMORIZING: "bg-purple-400", FORGOTTEN: "bg-ink-light/30 dark:bg-ink-dark/30",
};

export function ReaderView({ ayahs, surahs, allAyahRefs, statusByAyahId, translationsByAyahId, initialSelectedAyahId = null, initialJuzNumber = null, initialPageNumber = null }: {
  ayahs: AyahWithSurah[];
  surahs: SurahSummary[];
  allAyahRefs: Array<{ surahId: number; numberInSurah: number; juz: number }>;
  statusByAyahId: Record<string, HifzStatus>;
  translationsByAyahId: Record<string, AyahTranslations>;
  initialSelectedAyahId?: string | null;
  initialJuzNumber?: number | null;
  initialPageNumber?: number | null;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedAyahId);
  const [readingMode, setReadingMode] = useState(false);
  const pageLayout = initialPageNumber !== null;
  const [fontScale, setFontScale] = useState<number | null>(null);
  const displayedFontScale = fontScale ?? 1.65;
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState<string | null>(null);
  const [readerMenuOpen, setReaderMenuOpen] = useState(true);
  const [readerMenuTab, setReaderMenuTab] = useState<"mushaf" | "ai">("mushaf");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [verticalSwipeEnabled, setVerticalSwipeEnabled] = useState(true);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const menuDragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const suppressMenuClickRef = useRef(false);
  const readerMenuContainerRef = useRef<HTMLDivElement>(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const [showUrdu, setShowUrdu] = useState(false);
  const [compactLayout, setCompactLayout] = useState(false);
  const [noDiacritics, setNoDiacritics] = useState(false);
  const [darkTheme, setDarkTheme] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, HifzStatus | "NOT_STARTED">>(statusByAyahId);
  const surah = ayahs[0]?.surah;
  const { currentAyahRef, status: playStatus } = useAudioPlayer();
  const isAudioActive = playStatus === "playing" || playStatus === "loading";
  // Keep the active Ayah focused in error state too, so a preserved queue can be retried.
  const playbackSelectionActive = playStatus !== "idle";
  const playingAyah = currentAyahRef && surah && currentAyahRef.surahId === surah.id ? ayahs.find((a) => a.numberInSurah === currentAyahRef.numberInSurah) ?? null : null;
  const playingAyahId = playingAyah?.id;
  // Keep the tools attached to the actual playback Ayah even while paused.
  // Otherwise the panel falls back to the originally clicked Ayah and Resume
  // appears to restart the lesson from that earlier position.
  const focusId = playbackSelectionActive && playingAyah ? playingAyah.id : selectedId;
  const focused = ayahs.find((a) => a.id === focusId) ?? null;
  const selectedAyah = ayahs.find((a) => a.id === selectedId) ?? null;
  const ayahElementsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !surah) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (verticalSwipeEnabled && Math.abs(dy) >= 110 && Math.abs(dx) < 70) {
      // Edge-only vertical gestures preserve ordinary mid-page reading scroll.
      const startedAtEdge = start.y <= 88 || start.y >= window.innerHeight - 88;
      if (startedAtEdge) {
        const direction = dy < 0 ? 1 : -1;
        if (pageLayout && initialPageNumber !== null) {
          const page = initialPageNumber + direction;
          if (page >= 1 && page <= 604) router.push(`/reader/page/${page}`);
        } else {
          const nextSurah = surah.id + direction;
          if (nextSurah >= 1 && nextSurah <= 114) router.push(`/reader/${nextSurah}`);
        }
        return;
      }
    }
    if (Math.abs(dx) < 90 || Math.abs(dy) > 75) return;
    if (pageLayout && initialPageNumber !== null) {
      const destinationPage = dx < 0 ? initialPageNumber + 1 : initialPageNumber - 1;
      if (destinationPage >= 1 && destinationPage <= 604) router.push(`/reader/page/${destinationPage}`);
      return;
    }
    const destination = dx < 0 ? surah.id + 1 : surah.id - 1;
    if (destination >= 1 && destination <= 114) router.push(`/reader/${destination}`);
  }

  useEffect(() => {
    setSelectedId(initialSelectedAyahId);
    setDrawerOpen(Boolean(initialSelectedAyahId));
    if (!initialSelectedAyahId) return;
    const element = ayahElementsRef.current.get(initialSelectedAyahId);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [initialSelectedAyahId]);

  useEffect(() => {
    setDarkTheme(document.documentElement.classList.contains("dark"));
    let savedValue: string | null = null;
    try {
      savedValue = window.localStorage.getItem("hifz-reader-font-scale");
    } catch {
      // Fall back to a same-origin cookie if localStorage is unavailable.
    }
    if (!savedValue) {
      const cookie = document.cookie.split("; ").find((part) => part.startsWith("hifz-reader-font-scale="));
      savedValue = cookie?.slice("hifz-reader-font-scale=".length) ?? null;
    }
    const savedScale = Number(savedValue);
    setFontScale(Number.isFinite(savedScale) && savedScale >= 1.25 && savedScale <= 3 ? savedScale : 1.65);
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("hifz-reader-menu-position");
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: number; y?: number };
        if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          setMenuPosition({ x: Math.max(8, Math.min(window.innerWidth - 64, parsed.x as number)), y: Math.max(8, Math.min(window.innerHeight - 64, parsed.y as number)) });
        }
      }
    } catch {
      // Keep the default floating position when saved positioning is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!menuPosition) return;
    try { window.localStorage.setItem("hifz-reader-menu-position", JSON.stringify(menuPosition)); } catch {
      // Dragging remains available for the current session.
    }
  }, [menuPosition]);

  useEffect(() => {
    if (!preferencesLoaded || fontScale === null) return;
    try {
      window.localStorage.setItem("hifz-reader-font-scale", String(fontScale));
    } catch {
      // Cookie persistence below is a fallback when localStorage is blocked.
    }
    try {
      document.cookie = `hifz-reader-font-scale=${fontScale}; Max-Age=31536000; Path=/; SameSite=Lax`;
    } catch {
      // Text size still works for the current session when browser storage is blocked.
    }
  }, [fontScale, preferencesLoaded]);

  useEffect(() => {
    if (!isAudioActive || !playingAyahId) return;

    const el = ayahElementsRef.current.get(playingAyahId);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const buffer = 96;

    if (!(rect.top >= buffer && rect.bottom <= window.innerHeight - buffer)) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [playingAyahId, isAudioActive]);
    useEffect(() => {
    if (!readerMenuOpen) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const container = readerMenuContainerRef.current;

      if (
        container &&
        event.target instanceof Node &&
        !container.contains(event.target)
      ) {
        setReaderMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [readerMenuOpen]);
  function handleMenuPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    menuDragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: menuPosition?.x ?? rect.left, originY: menuPosition?.y ?? rect.top, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handleMenuPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = menuDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    setMenuPosition({
      x: Math.min(Math.max(8, window.innerWidth - 64), Math.max(8, drag.originX + dx)),
      y: Math.min(Math.max(8, window.innerHeight - 64), Math.max(8, drag.originY + dy)),
    });
  }
  function handleMenuPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = menuDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressMenuClickRef.current = drag.moved;
    menuDragRef.current = null;
  }

  function handleStatusChange(ayahId: string, status: HifzStatus | "NOT_STARTED") { setStatuses((prev) => ({ ...prev, [ayahId]: status })); }
  function selectAyah(id: string) {
    setSelectedId(id);
    setDrawerOpen(true);
  }

  function addBookmark(type: "page" | "ayah") {
    const target = type === "ayah" ? selectedAyah : focused;
    if (type === "ayah" && !target) {
      setBookmarkNotice("Select an Ayah first.");
      return;
    }
    const ayah = target ?? ayahs[0];
    if (!ayah?.page) {
      setBookmarkNotice("Page information is unavailable for this selection.");
      return;
    }
    try {
      saveQuranBookmark({
        id: type === "page" ? `page:${ayah.page}` : `ayah:${ayah.id}`,
        type,
        page: ayah.page,
        surahId: ayah.surahId,
        surahName: ayah.surah.nameTransliterated,
        ...(type === "ayah" ? { ayahNumber: ayah.numberInSurah } : {}),
        createdAt: new Date().toISOString(),
      });
      setBookmarkNotice(type === "page" ? `Page ${ayah.page} bookmarked.` : `${ayah.surah.nameTransliterated} · Ayah ${ayah.numberInSurah} bookmarked.`);
    } catch {
      setBookmarkNotice("Could not save bookmark in this browser.");
    }
  }

  function toggleReaderTheme() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    window.dispatchEvent(new CustomEvent("hifz-theme-change", { detail: { dark: next } }));
    setDarkTheme(next);
    try { window.localStorage.setItem("hifz-theme", next ? "dark" : "light"); } catch { /* theme still applies for this session */ }
  }

  const panel = focused && <AyahToolsPanel key={focused.id} ayah={focused} status={statuses[focused.id] ?? "NOT_STARTED"} onStatusChange={handleStatusChange} surahAyahs={ayahs} allAyahRefs={allAyahRefs} translations={translationsByAyahId[focused.id] ?? { en: null, ur: null }} onClose={() => setDrawerOpen(false)} onActionComplete={() => setDrawerOpen(false)} />;

  return (
    <div className={readingMode ? "quran-reading-mode" : undefined} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Link href="/reader" className="text-xs text-ink-light/50 dark:text-ink-dark/50 hover:text-brand-600">← All Surahs</Link>
            <h1 className="text-lg sm:text-xl font-medium mt-1 break-words">{pageLayout ? `Mushaf Page ${initialPageNumber}` : surah?.nameTransliterated}<span className="ayah-text ms-2 sm:ms-3 text-xl sm:text-2xl text-ink-light/80 dark:text-ink-dark/80">{!pageLayout && surah?.nameArabic}</span></h1>
            <p className="text-xs text-ink-light/50 dark:text-ink-dark/50 mt-0.5 capitalize">{pageLayout ? `Page ${initialPageNumber} · ${ayahs.length} Ayahs` : `${surah?.revelationType} · ${surah?.totalAyahs} ayahs`}</p>
          </div>

        </div>
<div
  ref={readerMenuContainerRef}
  className="fixed z-[60] flex items-center gap-2"
  style={
    menuPosition
      ? { left: menuPosition.x, top: menuPosition.y }
      : { right: 12, top: "50%", transform: "translateY(-50%)" }
  }
>

          <button
            type="button"
            style={{ touchAction: "none" }}
            onPointerDown={handleMenuPointerDown}
            onPointerMove={handleMenuPointerMove}
            onPointerUp={handleMenuPointerUp}
            onPointerCancel={handleMenuPointerUp}
            onClick={() => { if (suppressMenuClickRef.current) { suppressMenuClickRef.current = false; return; } setReaderMenuTab("mushaf"); setReaderMenuOpen((open) => !open); }}
            aria-label="Open reader menu"
            aria-expanded={readerMenuOpen}
            aria-controls="reader-control-panel"
            className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-brand-200 dark:border-brand-800 shadow-xl backdrop-blur transition-colors ${readerMenuOpen ? "bg-brand-600 text-white" : "bg-paper-light/95 dark:bg-paper-dark/95 text-ink-light dark:text-ink-dark hover:bg-brand-50 dark:hover:bg-brand-950"}`}
          >
            <span className="text-2xl leading-none" aria-hidden="true">{readerMenuOpen ? "✕" : "☰"}</span>
            <span className="mt-0.5 text-[9px] font-semibold">MENU</span>
          </button>
          {readerMenuOpen && (
            <section id="reader-control-panel" aria-label="Reader controls" className="fixed right-3 top-3 z-[59] max-h-[calc(100dvh-24px)] w-[min(380px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-brand-200 dark:border-brand-800 bg-paper-light dark:bg-paper-dark p-4 shadow-2xl sm:right-5 sm:top-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">Reader Controls</h2>
                  <p className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">Quick access while reading</p>
                </div>
                <button type="button" onClick={() => setReaderMenuOpen(false)} aria-label="Close reader controls" className="rounded-lg px-2 py-1 text-sm text-ink-light/50 hover:bg-brand-50 dark:text-ink-dark/50 dark:hover:bg-brand-950">✕</button>
              </div>
              <div role="tablist" aria-label="Reader control categories" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-brand-50 dark:bg-brand-950 p-1">
                <button type="button" role="tab" aria-selected={readerMenuTab === "mushaf"} onClick={() => setReaderMenuTab("mushaf")} className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${readerMenuTab === "mushaf" ? "bg-white dark:bg-paper-dark text-brand-700 dark:text-brand-200 shadow-sm" : "text-ink-light/55 dark:text-ink-dark/55"}`}>Mushaf Settings</button>
                <button type="button" role="tab" aria-selected={readerMenuTab === "ai"} onClick={() => setReaderMenuTab("ai")} className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${readerMenuTab === "ai" ? "bg-white dark:bg-paper-dark text-brand-700 dark:text-brand-200 shadow-sm" : "text-ink-light/55 dark:text-ink-dark/55"}`}>Ayah / AI Tools</button>
              </div>
              {readerMenuTab === "mushaf" ? (
                <div className="space-y-4">
                  <section className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Recitation</p>
                    <ReciterSelector />
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Reading Layout</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" aria-pressed={!pageLayout} onClick={() => { const target = focused ?? ayahs[0]; if (pageLayout && target) router.push(`/reader/${target.surahId}?ayah=${target.numberInSurah}`); setReaderMenuOpen(false); }} className={`min-h-10 rounded-lg border px-2 text-xs font-medium ${!pageLayout ? "border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-200" : "border-brand-200 dark:border-brand-800"}`}>☷ List Layout</button>
                      <button type="button" aria-pressed={pageLayout} onClick={() => { const page = focused?.page ?? initialPageNumber ?? ayahs[0]?.page; if (page) router.push(`/reader/page/${page}`); setReaderMenuOpen(false); }} className={`min-h-10 rounded-lg border px-2 text-xs font-medium ${pageLayout ? "border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-200" : "border-brand-200 dark:border-brand-800"}`}>▤ Page Layout</button>
                    </div>
                    <p className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">Page Layout follows the stored Madani Mushaf page numbers.</p>
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Navigation Gestures</p>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={verticalSwipeEnabled} onChange={(event) => setVerticalSwipeEnabled(event.target.checked)} /> Enable vertical swipe navigation</label>
                    <p className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">Swipe up/down from the top or bottom edge to change page or Surah. Mid-page swipes remain normal scrolling.</p>
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Bookmarks</p>
                    <button type="button" onClick={() => addBookmark("page")} className="min-h-10 w-full rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-start text-xs hover:bg-brand-50 dark:hover:bg-brand-950">☆ Bookmark Page {pageLayout ? initialPageNumber : (focused?.page ?? ayahs[0]?.page)}</button>
                    {bookmarkNotice && <p role="status" className="text-[10px] text-brand-700 dark:text-brand-300">{bookmarkNotice}</p>}
                    <Link href="/bookmarks" onClick={() => setReaderMenuOpen(false)} className="block text-xs text-brand-700 underline underline-offset-2 dark:text-brand-300">View all bookmarks →</Link>
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Mushaf Display</p>
                    <div className="space-y-1.5">
                      <span className="text-xs">Script</span>
                      <select aria-label="Mushaf script" value="uthmani" disabled className="w-full rounded-lg border border-brand-200 dark:border-brand-800 bg-transparent px-2 py-2 text-xs opacity-80">
                        <option value="uthmani">Uthmani (available)</option>
                        <option value="indopak" disabled>Indo-Pak (verified source pending)</option>
                      </select>
                      <span className="block text-[10px] text-ink-light/45 dark:text-ink-dark/45">Indo-Pak becomes selectable after verified text integration.</span>
                    </div>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={compactLayout} onChange={(event) => setCompactLayout(event.target.checked)} /> Compact Ayah spacing</label>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={noDiacritics} onChange={(event) => setNoDiacritics(event.target.checked)} /> No diacritics (remove harakat)</label>
                    <label className="flex items-center gap-2 text-xs opacity-60" title="Verified character-level Tajweed annotations are not integrated yet."><input type="checkbox" disabled /> Tajweed colour coding (pending data)</label>
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light/45 dark:text-ink-dark/45">Translation</p>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={showEnglish} onChange={(event) => setShowEnglish(event.target.checked)} /> English translation</label>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={showUrdu} onChange={(event) => setShowUrdu(event.target.checked)} /> Urdu translation</label>
                  </section>
                  <section className="space-y-2 border-t border-brand-100 dark:border-brand-900 pt-3">
                    <div className="flex items-center justify-between gap-2"><span className="text-xs">Text size</span><span className="text-xs tabular-nums">{Math.round(displayedFontScale * 100)}%</span></div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setFontScale((size) => Math.max(1.25, Math.round(((size ?? 1.65) - 0.1) * 100) / 100))} className="min-h-9 flex-1 rounded-lg border border-brand-200 dark:border-brand-800 text-sm" aria-label="Decrease Quran text size">A−</button>
                      <button type="button" onClick={() => setFontScale((size) => Math.min(3, Math.round(((size ?? 1.65) + 0.1) * 100) / 100))} className="min-h-9 flex-1 rounded-lg border border-brand-200 dark:border-brand-800 text-sm" aria-label="Increase Quran text size">A+</button>
                    </div>
                    <button type="button" onClick={() => setReadingMode((mode) => !mode)} className="min-h-9 w-full rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs">{readingMode ? "Exit reading mode" : "Reading mode"}</button>
                    <button type="button" onClick={toggleReaderTheme} className="min-h-9 w-full rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs">{darkTheme ? "☀ Light theme" : "◐ Dark theme"}</button>
                  </section>
                </div>
              ) : (
                <div className="space-y-2">
  <p className="text-xs text-ink-light/55 dark:text-ink-dark/55">
    Selected Ayah
    {selectedAyah
      ? ` · ${selectedAyah.surah.id}:${selectedAyah.numberInSurah}`
      : " · none selected"}
  </p>

  <button
    type="button"
    onClick={() => addBookmark("ayah")}
    disabled={!selectedAyah}
    className="w-full rounded-xl border border-brand-200 dark:border-brand-800 px-3 py-3 text-start text-xs disabled:opacity-40"
  >
    ☆ Bookmark selected Ayah
  </button>

  {bookmarkNotice && (
    <p
      role="status"
      className="text-[10px] text-brand-700 dark:text-brand-300"
    >
      {bookmarkNotice}
    </p>
  )}

  <Link
    href="/bookmarks"
    onClick={() => setReaderMenuOpen(false)}
    className="block rounded-xl border border-brand-200 dark:border-brand-800 px-3 py-3 text-xs hover:bg-brand-50 dark:hover:bg-brand-950"
  >
    View all bookmarks <span className="float-right">→</span>
  </Link>

  <button
    type="button"
    onClick={() => {
      setDrawerOpen(true);
      setReaderMenuOpen(false);
    }}
    disabled={!selectedAyah}
    className="w-full rounded-xl border border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950 px-3 py-3 text-start text-xs font-semibold disabled:opacity-40"
  >
    Open selected Ayah tools <span className="float-right">→</span>
  </button>

  {selectedAyah && (
    <Link
      href={`/mutashabihat?ayahId=${selectedAyah.id}`}
      onClick={() => setReaderMenuOpen(false)}
      className="block rounded-xl border border-brand-200 dark:border-brand-800 px-3 py-3 text-xs hover:bg-brand-50 dark:hover:bg-brand-950"
    >
      ✦ Mutashabihat <span className="float-right">→</span>
    </Link>
  )}

  <Link
    href="/under-development"
    onClick={() => setReaderMenuOpen(false)}
    className="block rounded-xl border border-brand-200 dark:border-brand-800 px-3 py-3 text-xs hover:bg-brand-50 dark:hover:bg-brand-950"
  >
    🧠 Memorization tools <span className="float-right">→</span>
  </Link>

  <Link
    href="/under-development"
    onClick={() => setReaderMenuOpen(false)}
    className="block rounded-xl border border-brand-200 dark:border-brand-800 px-3 py-3 text-xs hover:bg-brand-50 dark:hover:bg-brand-950"
  >
    🔄 Revision tools <span className="float-right">→</span>
  </Link>
</div>
              )}
            </section>
          )}
        </div>

        <div className="relative z-30 mb-3">
          <button type="button" aria-expanded={navigationOpen} aria-controls="reader-navigation-drawer" onClick={() => setNavigationOpen((open) => !open)} className="flex min-h-10 w-full items-center justify-between rounded-xl border border-brand-200 dark:border-brand-800 bg-paper-light/95 dark:bg-paper-dark/95 px-3 text-xs font-semibold shadow-sm">
            <span>{navigationOpen ? "Hide navigation" : "Surah / Ayah / Juz navigation"}</span>
            <span aria-hidden="true" className={`transition-transform ${navigationOpen ? "rotate-180" : ""}`}>⌄</span>
          </button>
          {navigationOpen && <div id="reader-navigation-drawer" className="mt-2 rounded-xl border border-brand-200 dark:border-brand-800 bg-paper-light dark:bg-paper-dark p-2 shadow-lg">
            {pageLayout ? (
              <nav aria-label="Mushaf page navigation" className="flex items-center justify-between gap-2">
                <button type="button" disabled={initialPageNumber === 1} onClick={() => router.push(`/reader/page/${(initialPageNumber ?? 1) - 1}`)} className="min-h-10 rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs disabled:opacity-40">← Previous</button>
                <span className="text-xs font-semibold tabular-nums">Page {initialPageNumber} / 604</span>
                <button type="button" disabled={initialPageNumber === 604} onClick={() => router.push(`/reader/page/${(initialPageNumber ?? 1) + 1}`)} className="min-h-10 rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs disabled:opacity-40">Next →</button>
              </nav>
            ) : <ReaderNavigation surahs={surahs} currentSurahId={surah?.id ?? 1} totalAyahs={surah?.totalAyahs ?? 0} initialAyahNumber={ayahs.find((ayah) => ayah.id === initialSelectedAyahId)?.numberInSurah} />}
          </div>}
        </div>

        <div dir={pageLayout ? "rtl" : undefined} className={pageLayout ? "max-w-[760px] mx-auto min-h-[78vh] rounded-md border border-[#d7c9a7] dark:border-brand-800 bg-[#fffdf5] dark:bg-[#1c211c] px-5 py-8 sm:px-10 sm:py-12 shadow-sm pb-24 text-right leading-[2.5]" : "max-w-reader mx-auto space-y-1 pb-24"}>
          {pageLayout && <div className="mb-6 flex items-center justify-between border-b border-[#d7c9a7] dark:border-brand-800 pb-3 text-[10px] tracking-wide text-ink-light/45 dark:text-ink-dark/45"><span>AL-QUR’AN AL-KAREEM</span><span>MUSHAF PAGE {initialPageNumber}</span></div>}
            {ayahs.map((ayah) => {
              const status = statuses[ayah.id] ?? "NOT_STARTED";
              const ayahTranslations = translationsByAyahId[ayah.id];
              const isSelected = ayah.id === focusId;
              const isPlaying = isAudioActive && playingAyah?.id === ayah.id;
              const isJuzStart = initialJuzNumber !== null && ayah.id === initialSelectedAyahId;
              return <button key={ayah.id} ref={(el) => { if (el) ayahElementsRef.current.set(ayah.id, el); else ayahElementsRef.current.delete(ayah.id); }} onClick={() => selectAyah(ayah.id)} aria-pressed={isSelected} className={[pageLayout ? "inline-flex items-center align-middle text-right rounded-lg px-1.5 py-1 mx-0.5 transition-colors" : "flex items-start gap-2 w-full text-right rounded-xl px-2.5 sm:px-3 py-3 transition-colors", isSelected ? "bg-gold-400/10 dark:bg-gold-500/10 ring-2 ring-gold-400 dark:ring-gold-600 shadow-sm" : "hover:bg-brand-50/60 dark:hover:bg-brand-950/60", isPlaying ? "border-l-4 border-brand-500 bg-brand-400/5" : isSelected ? "border-l-4 border-gold-500" : "border-l-4 border-transparent"].join(" ")}>
                {!readingMode && !pageLayout && <span aria-hidden title={status === "NOT_STARTED" ? undefined : status} className={`mt-3 w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_CLASS[status]}`} />}
                {isSelected && !pageLayout && <span className="mt-1 shrink-0 rounded-full bg-gold-500 px-2 py-1 text-[10px] font-semibold text-white">Selected</span>}
                <span className={`ayah-text ${pageLayout ? "inline" : "flex-1"} ${compactLayout ? "py-0" : "py-1"}`} style={{ fontSize: `${displayedFontScale}rem`, lineHeight: `${displayedFontScale * (compactLayout ? 1.55 : 1.8)}rem` }}>
                  {isJuzStart && <span className="mb-1 block text-start text-[11px] font-semibold tracking-wide text-gold-600 dark:text-gold-400">Juz {initialJuzNumber} starts here</span>}
                  {noDiacritics ? ayah.textUthmani.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") : ayah.textUthmani}<span className="ayah-text mx-1.5 text-brand-500 text-base sm:text-lg align-middle select-none">﴿{ayah.numberInSurah}﴾</span>
                  {showEnglish && ayahTranslations?.en && <span dir="ltr" className="mt-2 block text-start text-sm leading-relaxed text-ink-light/70 dark:text-ink-dark/70">{ayahTranslations.en}<span className="ms-1 text-[10px] opacity-50">— Saheeh International</span></span>}
                  {showUrdu && ayahTranslations?.ur && <span dir="rtl" lang="ur" className="mt-2 block text-start text-sm leading-relaxed text-ink-light/70 dark:text-ink-dark/70">{ayahTranslations.ur}<span className="ms-1 text-[10px] opacity-50">— Urdu translation</span></span>}
                </span>
              </button>;
            })}
          </div>
        </div>
      {drawerOpen && focused && (
        <>
          <button type="button" aria-label="Close Ayah tools" onClick={() => setDrawerOpen(false)} className="fixed inset-0 z-40 bg-black/30" />
          <aside className="fixed inset-y-0 right-0 z-50 hidden w-[min(420px,92vw)] overflow-hidden border-l border-brand-100 dark:border-brand-900 bg-paper-light shadow-2xl dark:bg-paper-dark lg:flex lg:flex-col">
            {panel}
          </aside>
          <AyahToolsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>{panel}</AyahToolsDrawer>
        </>
      )}
    </div>
  );
}
