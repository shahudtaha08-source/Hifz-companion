"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, TouchEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AyahWithSurah, HifzStatus, SurahSummary } from "@/types/quran";
import { AyahToolsPanel, type AyahTranslations } from "@/components/quran/AyahToolsPanel";
import { AyahToolsDrawer } from "@/components/quran/AyahToolsDrawer";
import { AyahQuickActions } from "@/components/quran/AyahQuickActions";
import { ReciterSelector } from "@/components/quran/ReciterSelector";
import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";
import { ReaderNavigation } from "@/features/quran-reader/ReaderNavigation";
import { useTheme } from "@/components/layout/ThemeProvider";
import { saveQuranBookmark } from "@/features/quran-reader/bookmarks";

const STATUS_DOT_CLASS: Record<HifzStatus | "NOT_STARTED", string> = {
  NOT_STARTED: "bg-transparent", LEARNING: "bg-gold-500", MEMORIZED: "bg-brand-500", NEEDS_REVISION: "bg-orange-400", WEAK: "bg-red-400", RE_MEMORIZING: "bg-purple-400", FORGOTTEN: "bg-ink-light/30 dark:bg-ink-dark/30",
};

type ReaderMenuTab = "navigate" | "mushaf" | "ayah";

const MENU_TABS: ReaderMenuTab[] = ["navigate", "mushaf", "ayah"];
const MENU_BUTTON_SIZE = 48;
const MENU_EDGE_MARGIN = 8;
const STATUS_LABEL: Record<HifzStatus | "NOT_STARTED", string> = {
  NOT_STARTED: "Not started",
  LEARNING: "Learning",
  MEMORIZED: "Memorized",
  NEEDS_REVISION: "Needs revision",
  WEAK: "Weak",
  RE_MEMORIZING: "Re-memorizing",
  FORGOTTEN: "Forgotten",
};

function clampMenuPosition(x: number, y: number) {
  const width = document.documentElement.clientWidth || window.innerWidth;
  const height = document.documentElement.clientHeight || window.innerHeight;
  return {
    x: Math.min(Math.max(MENU_EDGE_MARGIN, x), Math.max(MENU_EDGE_MARGIN, width - MENU_BUTTON_SIZE - MENU_EDGE_MARGIN)),
    y: Math.min(Math.max(MENU_EDGE_MARGIN, y), Math.max(MENU_EDGE_MARGIN, height - MENU_BUTTON_SIZE - MENU_EDGE_MARGIN)),
  };
}

const SECTION_LABEL = "text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70";
const QUIET_BUTTON = "inline-flex min-h-11 items-center justify-center rounded-full border border-rosewood/15 bg-white/50 px-3 text-xs font-medium text-rosewood transition hover:bg-champagne/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]";
const QUIET_PANEL = "rounded-2xl border border-rosewood/12 bg-white/45 p-3 dark:border-blush/10 dark:bg-white/[0.03]";
const SELECT_CLASS = "min-h-11 w-full rounded-xl border border-rosewood/15 bg-white/55 px-2.5 py-2 text-xs text-ink-light outline-none transition focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark";

export function ReaderView({ ayahs, surahs, statusByAyahId, translationsByAyahId, initialSelectedAyahId = null, initialJuzNumber = null, initialPageNumber = null }: {
  ayahs: AyahWithSurah[];
  surahs: SurahSummary[];
  statusByAyahId: Record<string, HifzStatus>;
  translationsByAyahId: Record<string, AyahTranslations>;
  initialSelectedAyahId?: string | null;
  initialJuzNumber?: number | null;
  initialPageNumber?: number | null;
}) {
  const router = useRouter();
  const { isDark, setMode: setThemeMode } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedAyahId);
  const [readingMode, setReadingMode] = useState(false);
  const pageLayout = initialPageNumber !== null;
  const [fontScale, setFontScale] = useState<number | null>(null);
  const displayedFontScale = fontScale ?? 1.65;
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState<string | null>(null);
  const [readerMenuOpen, setReaderMenuOpen] = useState(false);
  const [readerMenuTab, setReaderMenuTab] = useState<ReaderMenuTab>("mushaf");
  const [verticalSwipeEnabled, setVerticalSwipeEnabled] = useState(true);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const menuDragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const suppressMenuClickRef = useRef(false);
  const readerMenuContainerRef = useRef<HTMLDivElement>(null);
  const readerMenuPanelRef = useRef<HTMLElement>(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const [showUrdu, setShowUrdu] = useState(false);
  const [compactLayout, setCompactLayout] = useState(false);
  const [noDiacritics, setNoDiacritics] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const statusNoticeTimerRef = useRef<number | null>(null);
  const readerMenuButtonRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<ReaderMenuTab, HTMLButtonElement | null>>({ navigate: null, mushaf: null, ayah: null });
  const [statuses, setStatuses] = useState<Record<string, HifzStatus | "NOT_STARTED">>(statusByAyahId);
  const surah = ayahs[0]?.surah;
  const { currentAyahRef, status: playStatus } = useAudioPlayer();
  const isAudioActive = playStatus === "playing" || playStatus === "loading";
  const playbackSelectionActive = playStatus !== "idle" && playStatus !== "error";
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
  const ayahTextStyle = {
    "--ayah-font-size": `${displayedFontScale}rem`,
    "--ayah-line-height": `${displayedFontScale * (compactLayout ? 1.55 : 1.85)}rem`,
  } as CSSProperties;

  const pageSurahIds = Array.from(new Set(ayahs.map((ayah) => ayah.surahId)));
  const pageJuz = ayahs[0]?.juz ?? null;
  const pageLastJuz = ayahs[ayahs.length - 1]?.juz ?? null;
  const previousHref = pageLayout
    ? initialPageNumber !== null && initialPageNumber > 1 ? `/reader/page/${initialPageNumber - 1}` : null
    : surah && surah.id > 1 ? `/reader/${surah.id - 1}` : null;
  const nextHref = pageLayout
    ? initialPageNumber !== null && initialPageNumber < 604 ? `/reader/page/${initialPageNumber + 1}` : null
    : surah && surah.id < 114 ? `/reader/${surah.id + 1}` : null;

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
    /* eslint-disable react-hooks/set-state-in-effect -- sync selection and tools with URL Ayah parameter */
    setSelectedId(initialSelectedAyahId);
    setDrawerOpen(Boolean(initialSelectedAyahId));
    if (initialSelectedAyahId) setReaderMenuOpen(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!initialSelectedAyahId) return;
    const element = ayahElementsRef.current.get(initialSelectedAyahId);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [initialSelectedAyahId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- restore saved reader preferences after hydration */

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
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- restore saved floating menu position after hydration */
    try {
      const saved = window.localStorage.getItem("hifz-reader-menu-position");
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: number; y?: number };
        if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          setMenuPosition(clampMenuPosition(parsed.x as number, parsed.y as number));
        }
      }
    } catch {
      // Keep the default floating position when saved positioning is unavailable.
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    function handleViewportChange() {
      setMenuPosition((previous) => {
        if (!previous) return previous;
        const next = clampMenuPosition(previous.x, previous.y);
        return next.x === previous.x && next.y === previous.y ? previous : next;
      });
    }

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("orientationchange", handleViewportChange);
    window.visualViewport?.addEventListener("resize", handleViewportChange);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("orientationchange", handleViewportChange);
      window.visualViewport?.removeEventListener("resize", handleViewportChange);
    };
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
    return () => {
      if (statusNoticeTimerRef.current !== null) {
        window.clearTimeout(statusNoticeTimerRef.current);
        statusNoticeTimerRef.current = null;
      }
    };
  }, []);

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
      const panel = readerMenuPanelRef.current;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (container?.contains(target) || panel?.contains(target)) return;
      setReaderMenuOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setReaderMenuOpen(false);
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      document.removeEventListener("keydown", handleEscape);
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
    setMenuPosition(clampMenuPosition(drag.originX + dx, drag.originY + dy));
  }
  function handleMenuPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = menuDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressMenuClickRef.current = drag.moved;
    menuDragRef.current = null;
  }

  function showStatusNotice(message: string) {
    setStatusNotice(message);
    if (statusNoticeTimerRef.current !== null) {
      window.clearTimeout(statusNoticeTimerRef.current);
    }
    statusNoticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      statusNoticeTimerRef.current = null;
    }, 4000);
  }

  function handleStatusChange(ayahId: string, status: HifzStatus | "NOT_STARTED") {
    setStatuses((prev) => ({ ...prev, [ayahId]: status }));
    const ayah = ayahs.find((item) => item.id === ayahId);
    const prefix = ayah ? `${ayah.surah.nameTransliterated} ${ayah.surah.id}:${ayah.numberInSurah} · ` : "";
    showStatusNotice(`${prefix}${status === "NOT_STARTED" ? "Status reset" : `Saved as ${STATUS_LABEL[status]}`}`);
  }

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  function selectReaderTab(tab: ReaderMenuTab, focus = false) {
    setReaderMenuTab(tab);
    if (focus) tabRefs.current[tab]?.focus();
  }

  function handleReaderTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % MENU_TABS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + MENU_TABS.length) % MENU_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = MENU_TABS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = MENU_TABS[nextIndex];
    if (!nextTab) return;
    selectReaderTab(nextTab, true);
  }
  function openReaderMenu(tab: ReaderMenuTab) {
    setReaderMenuTab(tab);
    setReaderMenuOpen(true);
  }
  function openTools() {
    setDrawerOpen(true);
    setReaderMenuOpen(false);
  }

  function selectAyah(id: string) {
    setSelectedId(id);
    setDrawerOpen(true);
    setReaderMenuOpen(false);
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
    setThemeMode(isDark ? "light" : "dark");
  }

  const panel = focused && <AyahToolsPanel key={focused.id} titleId="ayah-tools-title" ayah={focused} status={statuses[focused.id] ?? "NOT_STARTED"} onStatusChange={handleStatusChange} surahAyahs={ayahs} translations={translationsByAyahId[focused.id] ?? { en: null, ur: null }} onClose={closeDrawer} onActionComplete={closeDrawer} />;

  return (
    <div className={readingMode ? "quran-reading-mode" : undefined} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div className="mx-auto max-w-7xl px-3 pb-28 pt-4 sm:px-5 sm:pt-6 lg:pt-8">
        {/* Compact reader header */}
        <header className="relative overflow-hidden rounded-[1.75rem] border border-rosewood/12 bg-white/70 px-4 py-4 shadow-tilawa sm:px-6 sm:py-5 dark:border-blush/10 dark:bg-white/[0.045]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-44 w-44 rounded-full bg-champagne/50 dark:bg-white/[0.03]" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/reader" aria-label="All Surahs" className="grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-2xl border border-rosewood/15 bg-white/55 text-sm text-rosewood transition hover:bg-champagne/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]">
                ←
              </Link>
              <div className="min-w-0">
                {pageLayout ? (
                  <>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rosewood/75 dark:text-blush/75">Mushaf page</p>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Page {initialPageNumber}</h1>
                      {surah && <span className="ayah-text text-xl text-rosewood dark:text-blush" style={{ lineHeight: 1.2 }}>{surah.nameArabic}</span>}
                    </div>
                    <p className="mt-1 text-xs text-ink-light/55 dark:text-ink-dark/55">
                      {pageSurahIds.length > 1 ? `${pageSurahIds.length} Surahs` : surah?.nameTransliterated} · Juz {pageJuz}{pageLastJuz !== null && pageLastJuz !== pageJuz ? `–${pageLastJuz}` : ""} · {ayahs.length} Ayahs
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rosewood/75 dark:text-blush/75">
                      Surah {surah?.id} · <span className="capitalize">{surah?.revelationType}</span>
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{surah?.nameTransliterated}</h1>
                      {surah?.nameTranslated && <span className="text-sm text-ink-light/55 dark:text-ink-dark/55">{surah.nameTranslated}</span>}
                      <span className="ayah-text text-2xl text-rosewood sm:text-[1.75rem] dark:text-blush" style={{ lineHeight: 1.2 }}>{surah?.nameArabic}</span>
                    </div>
                    <p className="mt-1 text-xs text-ink-light/55 dark:text-ink-dark/55">
                      {surah?.totalAyahs} Ayahs · Arabic text with translation and listening tools
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {previousHref ? (
                <Link href={previousHref} aria-label={pageLayout ? "Previous mushaf page" : "Previous Surah"} className={QUIET_BUTTON}>← <span className="hidden sm:inline">{pageLayout ? "Prev page" : "Prev Surah"}</span><span className="sm:hidden">{pageLayout ? "Prev" : "Prev"}</span></Link>
              ) : (
                <span aria-disabled="true" className={`${QUIET_BUTTON} pointer-events-none opacity-40`}>← <span className="hidden sm:inline">{pageLayout ? "Prev page" : "Prev Surah"}</span><span className="sm:hidden">Prev</span></span>
              )}
              {nextHref ? (
                <Link href={nextHref} aria-label={pageLayout ? "Next mushaf page" : "Next Surah"} className={QUIET_BUTTON}><span className="hidden sm:inline">{pageLayout ? "Next page" : "Next Surah"}</span><span className="sm:hidden">Next</span> →</Link>
              ) : (
                <span aria-disabled="true" className={`${QUIET_BUTTON} pointer-events-none opacity-40`}><span className="hidden sm:inline">{pageLayout ? "Next page" : "Next Surah"}</span><span className="sm:hidden">Next</span> →</span>
              )}
              <button type="button" onClick={() => openReaderMenu("navigate")} aria-controls="reader-control-panel" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rosewood px-4 text-xs font-semibold text-white shadow-tilawa transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211D23]">
                <span aria-hidden="true">☰</span> Navigate
              </button>
            </div>
          </div>
        </header>

        {/* Reading surface */}
        <div className="relative mt-4 pe-14 sm:mt-5 lg:pe-0">
          {!pageLayout ? (
            <article className="mx-auto max-w-reader overflow-hidden rounded-[1.75rem] border border-rosewood/12 bg-white/65 shadow-tilawa dark:border-blush/10 dark:bg-white/[0.04]">
              <div className="flex items-center justify-between gap-3 border-b border-rosewood/10 bg-champagne/25 px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-rosewood/70 sm:px-6 dark:border-blush/10 dark:bg-white/[0.025] dark:text-blush/70">
                <span>{surah?.nameTransliterated} · {surah?.nameArabic}</span>
                <span>{ayahs.length} Ayahs</span>
              </div>
              <div>
                {ayahs.map((ayah) => {
                  const status = statuses[ayah.id] ?? "NOT_STARTED";
                  const ayahTranslations = translationsByAyahId[ayah.id];
                  const isSelected = ayah.id === focusId;
                  const isPlaying = isAudioActive && playingAyah?.id === ayah.id;
                  const isJuzStart = initialJuzNumber !== null && ayah.id === initialSelectedAyahId;
                  return (
                    <div key={ayah.id} className="border-b border-rosewood/10 last:border-b-0 dark:border-blush/10">
                      {isJuzStart && (
                        <div className="mx-3 mt-3 inline-flex rounded-full border border-rosewood/15 bg-white/60 px-3 py-1 text-[11px] font-semibold text-rosewood sm:mx-5 dark:border-blush/15 dark:bg-white/[0.05] dark:text-blush">
                          Juz {initialJuzNumber} starts here
                        </div>
                      )}
                      <button
                        type="button"
                        ref={(el) => { if (el) ayahElementsRef.current.set(ayah.id, el); else ayahElementsRef.current.delete(ayah.id); }}
                        onClick={() => selectAyah(ayah.id)}
                        aria-pressed={isSelected}
                        aria-label={`${ayah.surah.nameTransliterated}, Ayah ${ayah.numberInSurah}`}
                        className={`group relative flex w-full items-start gap-3 px-3 py-4 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rosewood sm:px-6 sm:py-5 ${
                          isSelected
                            ? "bg-champagne/40 ring-1 ring-inset ring-rosewood/20 dark:bg-white/[0.055] dark:ring-blush/15"
                            : "hover:bg-champagne/20 dark:hover:bg-white/[0.025]"
                        } ${isPlaying ? "shadow-[inset_3px_0_0_#986B62]" : ""}`}
                      >
                        {!readingMode && (
                          <span
                            aria-hidden="true"
                            title={status === "NOT_STARTED" ? undefined : status}
                            className={`mt-3 h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASS[status]}`}
                          />
                        )}
                        <span
                          className={`ayah-text reader-ayah-text min-w-0 flex-1 ${compactLayout ? "py-0" : "py-1"}`}
                          style={ayahTextStyle}
                        >
                          {noDiacritics ? ayah.textUthmani.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") : ayah.textUthmani}
                          <span className="mx-2 inline-block select-none align-middle text-[0.5em] font-semibold text-rosewood/75 dark:text-blush/75" style={{ fontFamily: "var(--font-arabic)", lineHeight: 1 }}>
                            ﴿{ayah.numberInSurah}﴾
                          </span>
                          {showEnglish && ayahTranslations?.en && (
                            <span dir="ltr" className="mt-3 block border-l-2 border-rosewood/20 pl-3 text-left font-ui text-sm leading-7 text-ink-light/70 dark:border-blush/15 dark:text-ink-dark/70">
                              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">Saheeh International</span>
                              {ayahTranslations.en}
                            </span>
                          )}
                          {showUrdu && ayahTranslations?.ur && (
                            <span dir="rtl" lang="ur" className="mt-3 block border-r-2 border-rosewood/20 pr-3 text-right font-ui text-sm leading-7 text-ink-light/70 dark:border-blush/15 dark:text-ink-dark/70">
                              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">Abul A&apos;la Maududi · Urdu</span>
                              {ayahTranslations.ur}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <span className="mt-1 hidden shrink-0 rounded-full border border-rosewood/20 bg-white/70 px-2 py-1 text-[10px] font-semibold text-rosewood sm:inline-flex dark:border-blush/20 dark:bg-white/10 dark:text-blush">
                            Selected
                          </span>
                        )}
                      </button>
                      {isSelected && (
                        <div className="px-3 pb-4 sm:px-5">
                          <AyahQuickActions
                            ayah={ayah}
                            onOpenTools={openTools}
                            className="rounded-2xl border border-rosewood/12 bg-white/60 p-2.5 shadow-[0_6px_20px_rgb(75_52_48_/_0.05)] dark:border-blush/10 dark:bg-white/[0.04]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          ) : (
            <>
              <div
                dir="rtl"
                className="mx-auto max-w-[820px] rounded-[1.75rem] border border-[#d7c9a7] bg-[#FFFDF6] px-4 py-7 text-right shadow-tilawa sm:px-9 sm:py-11 dark:border-blush/12 dark:bg-[#1C211C]"
              >
                <div className="mb-5 flex items-center justify-between border-b border-[#d7c9a7] pb-3 text-[10px] tracking-[0.16em] text-ink-light/45 dark:border-blush/12 dark:text-ink-dark/45">
                  <span>AL-QUR&apos;AN AL-KAREEM</span>
                  <span>MUSHAF PAGE {initialPageNumber}</span>
                </div>
                <div className="leading-[2.5]">
                  {ayahs.map((ayah) => {
                    const status = statuses[ayah.id] ?? "NOT_STARTED";
                    const ayahTranslations = translationsByAyahId[ayah.id];
                    const isSelected = ayah.id === focusId;
                    const isPlaying = isAudioActive && playingAyah?.id === ayah.id;
                    return (
                      <button
                        key={ayah.id}
                        type="button"
                        ref={(el) => { if (el) ayahElementsRef.current.set(ayah.id, el); else ayahElementsRef.current.delete(ayah.id); }}
                        onClick={() => selectAyah(ayah.id)}
                        aria-pressed={isSelected}
                        aria-label={`${ayah.surah.nameTransliterated}, Ayah ${ayah.numberInSurah}`}
                        title={status === "NOT_STARTED" ? undefined : status}
                        className={`mx-0.5 inline-flex items-center rounded-lg px-1.5 py-1 align-middle text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
                          isSelected
                            ? "bg-champagne/70 ring-1 ring-rosewood/25 dark:bg-white/[0.08] dark:ring-blush/20"
                            : "hover:bg-champagne/35 dark:hover:bg-white/[0.035]"
                        } ${isPlaying ? "outline outline-1 outline-rosewood/30" : ""}`}
                      >
                        <span
                          className="ayah-text reader-ayah-text inline"
                          style={ayahTextStyle}
                        >
                          {noDiacritics ? ayah.textUthmani.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") : ayah.textUthmani}
                          <span className="mx-1 inline-block select-none align-middle text-[0.5em] font-semibold text-rosewood/75 dark:text-blush/75" style={{ fontFamily: "var(--font-arabic)", lineHeight: 1 }}>
                            ﴿{ayah.numberInSurah}﴾
                          </span>
                          {showEnglish && ayahTranslations?.en && (
                            <span dir="ltr" className="mt-2 block text-left font-ui text-sm leading-7 text-ink-light/70 dark:text-ink-dark/70">
                              {ayahTranslations.en}
                              <span className="ms-1 text-[10px] opacity-50">— Saheeh International</span>
                            </span>
                          )}
                          {showUrdu && ayahTranslations?.ur && (
                            <span dir="rtl" lang="ur" className="mt-2 block text-right font-ui text-sm leading-7 text-ink-light/70 dark:text-ink-dark/70">
                              {ayahTranslations.ur}
                              <span className="ms-1 text-[10px] opacity-50">— Abul A&apos;la Maududi</span>
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedAyah && (
                <div className="mx-auto mt-3 max-w-[820px]">
                  <AyahQuickActions
                    ayah={selectedAyah}
                    onOpenTools={openTools}
                    className="rounded-2xl border border-rosewood/12 bg-white/60 p-2.5 shadow-tilawa dark:border-blush/10 dark:bg-white/[0.04]"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Floating reader menu button */}
      <div
        ref={readerMenuContainerRef}
        className="fixed z-[60]"
        style={menuPosition ? { left: menuPosition.x, top: menuPosition.y } : { right: 12, top: "50%", transform: "translateY(-50%)" }}
      >
        <button
          type="button"
          ref={readerMenuButtonRef}
          style={{ touchAction: "none" }}
          onPointerDown={handleMenuPointerDown}
          onPointerMove={handleMenuPointerMove}
          onPointerUp={handleMenuPointerUp}
          onPointerCancel={handleMenuPointerUp}
          onClick={() => {
            if (suppressMenuClickRef.current) { suppressMenuClickRef.current = false; return; }
            setReaderMenuOpen((open) => !open);
          }}
          aria-label={readerMenuOpen ? "Close reader menu" : "Open reader menu"}
          aria-expanded={readerMenuOpen}
          aria-controls="reader-control-panel"
          className={`flex h-12 min-h-12 w-12 flex-col items-center justify-center rounded-2xl border shadow-tilawa-float backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 ${
            readerMenuOpen
              ? "border-rosewood bg-rosewood text-white"
              : "border-rosewood/15 bg-paper-light/85 text-ink-light hover:bg-champagne/60 dark:border-blush/15 dark:bg-paper-dark/85 dark:text-ink-dark dark:hover:bg-white/[0.08]"
          }`}
        >
          <span className="text-xl leading-none" aria-hidden="true">{readerMenuOpen ? "✕" : "☰"}</span>
          <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wide">Menu</span>
        </button>
      </div>

      {/* Floating reader panel */}
      {readerMenuOpen && (
        <section
          ref={readerMenuPanelRef}
          id="reader-control-panel"
          aria-label="Reader controls"
          className="fixed inset-x-2 top-2 z-[70] flex max-h-[calc(100dvh-16px)] flex-col overflow-hidden rounded-[1.5rem] border border-rosewood/15 bg-paper-light/92 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:right-4 sm:top-4 sm:w-[352px] dark:border-blush/15 dark:bg-paper-dark/92"
        >
          <div className="flex items-center justify-between gap-2 border-b border-rosewood/10 px-4 py-3 dark:border-blush/10">
            <div>
              <h2 className="text-sm font-semibold">Reader controls</h2>
              <p className="text-[10px] text-ink-light/50 dark:text-ink-dark/50">
                {surah ? `${surah.nameTransliterated}${pageLayout ? ` · Page ${initialPageNumber}` : ""}` : "Reading tools"}
              </p>
            </div>
            <button type="button" onClick={() => setReaderMenuOpen(false)} aria-label="Close reader controls" className="grid h-11 min-h-11 w-11 min-w-11 place-items-center rounded-full border border-rosewood/15 text-sm text-rosewood transition hover:bg-champagne/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:text-blush dark:hover:bg-white/[0.06]">
              ✕
            </button>
          </div>

          <div role="tablist" aria-label="Reader control categories" className="mx-4 mt-3 grid grid-cols-3 gap-1 rounded-xl bg-champagne/45 p-1 dark:bg-white/[0.045]">
            {([
              ["navigate", "Navigate"],
              ["mushaf", "Mushaf"],
              ["ayah", "Ayah"],
            ] as [ReaderMenuTab, string][]).map(([value, label], index) => (
              <button
                key={value}
                ref={(element) => { tabRefs.current[value] = element; }}
                id={`reader-tab-${value}`}
                aria-controls={`reader-panel-${value}`}
                tabIndex={readerMenuTab === value ? 0 : -1}
                onKeyDown={(event) => handleReaderTabKeyDown(event, index)}
                type="button"
                role="tab"
                aria-selected={readerMenuTab === value}
                onClick={() => selectReaderTab(value)}
                className={`min-h-11 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood ${
                  readerMenuTab === value
                    ? "bg-white text-rosewood shadow-sm dark:bg-white/10 dark:text-blush"
                    : "text-ink-light/55 hover:text-rosewood dark:text-ink-dark/55 dark:hover:text-blush"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div id="reader-panel-navigate" role="tabpanel" aria-labelledby="reader-tab-navigate" tabIndex={0} hidden={readerMenuTab !== "navigate"} className="space-y-3">
                {pageLayout ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {previousHref ? <Link href={previousHref} onClick={() => setReaderMenuOpen(false)} className={QUIET_BUTTON}>← Previous page</Link> : <span aria-disabled="true" className={`${QUIET_BUTTON} pointer-events-none opacity-40`}>← Previous</span>}
                      {nextHref ? <Link href={nextHref} onClick={() => setReaderMenuOpen(false)} className={QUIET_BUTTON}>Next page →</Link> : <span aria-disabled="true" className={`${QUIET_BUTTON} pointer-events-none opacity-40`}>Next →</span>}
                    </div>
                    <div className={QUIET_PANEL}>
                      <p className="text-sm font-semibold">Page {initialPageNumber} / 604</p>
                      <p className="mt-1 text-xs text-ink-light/55 dark:text-ink-dark/55">{ayahs.length} Ayahs on this page · Juz {pageJuz}{pageLastJuz !== null && pageLastJuz !== pageJuz ? `–${pageLastJuz}` : ""}</p>
                    </div>
                    {surah && (
                      <Link href={`/reader/${surah.id}${focused ? `?ayah=${focused.numberInSurah}` : ""}`} onClick={() => setReaderMenuOpen(false)} className={`${QUIET_BUTTON} w-full`}>
                        Open Surah view{surah ? `: ${surah.nameTransliterated}` : ""} →
                      </Link>
                    )}
                  </div>
                ) : (
                  <ReaderNavigation
                    surahs={surahs}
                    currentSurahId={surah?.id ?? 1}
                    totalAyahs={surah?.totalAyahs ?? 0}
                    initialAyahNumber={ayahs.find((ayah) => ayah.id === initialSelectedAyahId)?.numberInSurah}
                  />
                )}
                <p className="text-[10px] leading-5 text-ink-light/45 dark:text-ink-dark/45">
                  Swipe left or right to change Surah/page. Enable edge swipes in Mushaf settings to move vertically.
                </p>
            </div>

            <div id="reader-panel-mushaf" role="tabpanel" aria-labelledby="reader-tab-mushaf" tabIndex={0} hidden={readerMenuTab !== "mushaf"} className="space-y-4">
                <section className="space-y-2">
                  <p className={SECTION_LABEL}>Recitation</p>
                  <ReciterSelector />
                </section>

                <section className="space-y-2 border-t border-rosewood/10 pt-3.5 dark:border-blush/10">
                  <p className={SECTION_LABEL}>Reading layout</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" aria-pressed={!pageLayout} onClick={() => { const target = focused ?? ayahs[0]; if (pageLayout && target) router.push(`/reader/${target.surahId}?ayah=${target.numberInSurah}`); setReaderMenuOpen(false); }} className={`min-h-11 rounded-xl border px-2 text-xs font-medium transition-colors ${!pageLayout ? "border-rosewood bg-rosewood text-white" : "border-rosewood/15 bg-white/45 text-ink-light hover:border-rosewood/35 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark"}`}>☷ List Layout</button>
                    <button type="button" aria-pressed={pageLayout} onClick={() => { const page = focused?.page ?? initialPageNumber ?? ayahs[0]?.page; if (page) router.push(`/reader/page/${page}`); setReaderMenuOpen(false); }} className={`min-h-11 rounded-xl border px-2 text-xs font-medium transition-colors ${pageLayout ? "border-rosewood bg-rosewood text-white" : "border-rosewood/15 bg-white/45 text-ink-light hover:border-rosewood/35 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark"}`}>▤ Page Layout</button>
                  </div>
                  <p className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">Page Layout follows the stored Madani Mushaf page numbers.</p>
                </section>

                <section className={`${QUIET_PANEL} space-y-2`}>
                  <p className={SECTION_LABEL}>Text size</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-ink-light/65 dark:text-ink-dark/65">Arabic scale</span>
                    <span className="text-xs font-semibold tabular-nums text-rosewood dark:text-blush">{Math.round(displayedFontScale * 100)}%</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setFontScale((size) => Math.max(1.25, Math.round(((size ?? 1.65) - 0.1) * 100) / 100))} className="min-h-11 flex-1 rounded-xl border border-rosewood/15 bg-white/55 text-sm font-medium transition hover:bg-champagne/40 dark:border-blush/15 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]" aria-label="Decrease Quran text size">A−</button>
                    <button type="button" onClick={() => setFontScale((size) => Math.min(3, Math.round(((size ?? 1.65) + 0.1) * 100) / 100))} className="min-h-11 flex-1 rounded-xl border border-rosewood/15 bg-white/55 text-sm font-medium transition hover:bg-champagne/40 dark:border-blush/15 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]" aria-label="Increase Quran text size">A+</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setReadingMode((mode) => !mode)} className="min-h-11 rounded-xl border border-rosewood/15 bg-white/45 px-2 text-xs font-medium transition hover:bg-champagne/40 dark:border-blush/15 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]">{readingMode ? "Exit reading mode" : "Reading mode"}</button>
                    <button type="button" onClick={toggleReaderTheme} className="min-h-11 rounded-xl border border-rosewood/15 bg-white/45 px-2 text-xs font-medium transition hover:bg-champagne/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]">{isDark ? "☀ Light theme" : "◐ Dark theme"}</button>
                  </div>
                </section>

                <section className="space-y-2 border-t border-rosewood/10 pt-3.5 dark:border-blush/10">
                  <p className={SECTION_LABEL}>Translations</p>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs dark:border-blush/10 dark:bg-white/[0.03]">
                    <input type="checkbox" className="h-4 w-4 accent-[#986B62]" checked={showEnglish} onChange={(event) => setShowEnglish(event.target.checked)} /> English translation
                  </label>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs dark:border-blush/10 dark:bg-white/[0.03]">
                    <input type="checkbox" className="h-4 w-4 accent-[#986B62]" checked={showUrdu} onChange={(event) => setShowUrdu(event.target.checked)} /> Urdu translation
                  </label>
                </section>

                <section className="space-y-2 border-t border-rosewood/10 pt-3.5 dark:border-blush/10">
                  <p className={SECTION_LABEL}>Mushaf display</p>
                  <div className="space-y-1.5">
                    <label htmlFor="reader-script" className="block text-xs text-ink-light/65 dark:text-ink-dark/65">Script</label>
                    <select id="reader-script" aria-label="Mushaf script" value="uthmani" disabled className={`${SELECT_CLASS} opacity-80`}>
                      <option value="uthmani">Uthmani (available)</option>
                      <option value="indopak" disabled>Indo-Pak (verified source pending)</option>
                    </select>
                    <span className="block text-[10px] text-ink-light/45 dark:text-ink-dark/45">Indo-Pak becomes selectable after verified text integration.</span>
                  </div>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs dark:border-blush/10 dark:bg-white/[0.03]">
                    <input type="checkbox" className="h-4 w-4 accent-[#986B62]" checked={compactLayout} onChange={(event) => setCompactLayout(event.target.checked)} /> Compact Ayah spacing
                  </label>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs dark:border-blush/10 dark:bg-white/[0.03]">
                    <input type="checkbox" className="h-4 w-4 accent-[#986B62]" checked={noDiacritics} onChange={(event) => setNoDiacritics(event.target.checked)} /> No diacritics (remove harakat)
                  </label>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs opacity-60 dark:border-blush/10 dark:bg-white/[0.03]" title="Verified character-level Tajweed annotations are not integrated yet.">
                    <input type="checkbox" className="h-4 w-4" disabled /> Tajweed colour coding (pending data)
                  </label>
                </section>

                <section className="space-y-2 border-t border-rosewood/10 pt-3.5 dark:border-blush/10">
                  <p className={SECTION_LABEL}>Navigation gestures</p>
                  <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-rosewood/12 bg-white/40 px-3 text-xs dark:border-blush/10 dark:bg-white/[0.03]">
                    <input type="checkbox" className="h-4 w-4 accent-[#986B62]" checked={verticalSwipeEnabled} onChange={(event) => setVerticalSwipeEnabled(event.target.checked)} /> Enable vertical swipe navigation
                  </label>
                  <p className="text-[10px] leading-5 text-ink-light/45 dark:text-ink-dark/45">Swipe up/down from the top or bottom edge to change page or Surah. Mid-page swipes remain normal scrolling.</p>
                </section>

                <section className="space-y-2 border-t border-rosewood/10 pt-3.5 dark:border-blush/10">
                  <p className={SECTION_LABEL}>Bookmarks</p>
                  <button type="button" onClick={() => addBookmark("page")} className={`${QUIET_BUTTON} w-full`}>☆ Bookmark Page {pageLayout ? initialPageNumber : (focused?.page ?? ayahs[0]?.page)}</button>
                  {bookmarkNotice && <p role="status" className="text-[10px] text-rosewood dark:text-blush">{bookmarkNotice}</p>}
                  <Link href="/bookmarks" onClick={() => setReaderMenuOpen(false)} className="inline-flex min-h-11 items-center text-xs font-medium text-rosewood underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:text-blush">View all bookmarks →</Link>
                </section>
            </div>

            <div id="reader-panel-ayah" role="tabpanel" aria-labelledby="reader-tab-ayah" tabIndex={0} hidden={readerMenuTab !== "ayah"} className="space-y-3">
                <p className="text-xs text-ink-light/60 dark:text-ink-dark/60">
                  Selected Ayah{selectedAyah ? ` · ${selectedAyah.surah.id}:${selectedAyah.numberInSurah}` : " · none selected"}
                </p>
                {selectedAyah ? (
                  <AyahQuickActions
                    ayah={selectedAyah}
                    onOpenTools={() => { setDrawerOpen(true); setReaderMenuOpen(false); }}
                    className="rounded-2xl border border-rosewood/12 bg-white/50 p-2.5 dark:border-blush/10 dark:bg-white/[0.03]"
                  />
                ) : (
                  <p className="rounded-2xl border border-dashed border-rosewood/20 bg-champagne/20 p-4 text-xs leading-5 text-ink-light/55 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark/55">
                    Tap an Ayah in the reading surface to select it and open its tools.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(true); setReaderMenuOpen(false); }}
                  disabled={!selectedAyah}
                  className={`${QUIET_BUTTON} w-full disabled:pointer-events-none disabled:opacity-40`}
                >
                  Open selected Ayah tools <span aria-hidden="true" className="ms-1">→</span>
                </button>
                <Link href="/bookmarks" onClick={() => setReaderMenuOpen(false)} className={`${QUIET_BUTTON} w-full justify-between`}>
                  View all bookmarks <span aria-hidden="true">→</span>
                </Link>
                {selectedAyah && (
                  <Link href={`/mutashabihat?ayahId=${selectedAyah.id}`} onClick={() => setReaderMenuOpen(false)} className={`${QUIET_BUTTON} w-full justify-between`}>
                    ✦ Mutashabihat <span aria-hidden="true">→</span>
                  </Link>
                )}
                <Link href="/under-development" onClick={() => setReaderMenuOpen(false)} className={`${QUIET_BUTTON} w-full justify-between`}>
                  Memorization tools <span aria-hidden="true">→</span>
                </Link>
                <Link href="/under-development" onClick={() => setReaderMenuOpen(false)} className={`${QUIET_BUTTON} w-full justify-between`}>
                  Revision tools <span aria-hidden="true">→</span>
                </Link>
            </div>
          </div>
        </section>
      )}

      {/* Ayah tools panel: right sidebar on desktop, bottom sheet on mobile */}
      {drawerOpen && focused && (
        <>


          <AyahToolsDrawer open={drawerOpen} onClose={closeDrawer} fallbackFocusRef={readerMenuButtonRef} labelledBy="ayah-tools-title">{panel}</AyahToolsDrawer>
        </>
      )}

      {statusNotice && (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex justify-center px-4">
          <p className="rounded-full border border-rosewood/15 bg-paper-light/95 px-4 py-2 text-xs font-medium text-ink-light shadow-tilawa backdrop-blur-xl dark:border-blush/15 dark:bg-paper-dark/95 dark:text-ink-dark">
            {statusNotice}
          </p>
        </div>
      )}
    </div>
  );
}
