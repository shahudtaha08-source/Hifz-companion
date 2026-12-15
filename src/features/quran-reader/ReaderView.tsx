"use client";

import { useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AyahWithSurah, HifzStatus, SurahSummary } from "@/types/quran";
import { AyahToolsPanel, type AyahTranslations } from "@/components/quran/AyahToolsPanel";
import { AyahToolsDrawer } from "@/components/quran/AyahToolsDrawer";
import { AyahToolsFloatingButton } from "@/components/quran/AyahToolsFloatingButton";
import { ReciterSelector } from "@/components/quran/ReciterSelector";
import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";
import { ReaderNavigation } from "@/features/quran-reader/ReaderNavigation";

const STATUS_DOT_CLASS: Record<HifzStatus | "NOT_STARTED", string> = {
  NOT_STARTED: "bg-transparent", LEARNING: "bg-gold-500", MEMORIZED: "bg-brand-500", NEEDS_REVISION: "bg-orange-400", WEAK: "bg-red-400", RE_MEMORIZING: "bg-purple-400", FORGOTTEN: "bg-ink-light/30 dark:bg-ink-dark/30",
};

export function ReaderView({ ayahs, surahs, statusByAyahId, translationsByAyahId, initialSelectedAyahId = null, initialJuzNumber = null }: {
  ayahs: AyahWithSurah[];
  surahs: SurahSummary[];
  statusByAyahId: Record<string, HifzStatus>;
  translationsByAyahId: Record<string, AyahTranslations>;
  initialSelectedAyahId?: string | null;
  initialJuzNumber?: number | null;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedAyahId);
  const [readingMode, setReadingMode] = useState(false);
  const [fontScale, setFontScale] = useState<number | null>(null);
  const displayedFontScale = fontScale ?? 1.65;
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(!!initialSelectedAyahId);
  const [statuses, setStatuses] = useState<Record<string, HifzStatus | "NOT_STARTED">>(statusByAyahId);
  const surah = ayahs[0]?.surah;
  const { currentAyahRef, status: playStatus } = useAudioPlayer();
  const isAudioActive = playStatus === "playing" || playStatus === "loading";
  const playingAyah = currentAyahRef && surah && currentAyahRef.surahId === surah.id ? ayahs.find((a) => a.numberInSurah === currentAyahRef.numberInSurah) ?? null : null;
  const focusId = isAudioActive && playingAyah ? playingAyah.id : selectedId;
  const focused = ayahs.find((a) => a.id === focusId) ?? null;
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
    if (Math.abs(dx) < 90 || Math.abs(dy) > 75) return;
    const destination = dx < 0 ? surah.id + 1 : surah.id - 1;
    if (destination >= 1 && destination <= 114) router.push(`/reader/${destination}`);
  }

  useEffect(() => {
    setSelectedId(initialSelectedAyahId);
    setDrawerOpen(!!initialSelectedAyahId);
    if (!initialSelectedAyahId) return;
    const element = ayahElementsRef.current.get(initialSelectedAyahId);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [initialSelectedAyahId]);

  useEffect(() => {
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
    if (!isAudioActive || !playingAyah) return;
    const el = ayahElementsRef.current.get(playingAyah.id);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const buffer = 96;
    if (!(rect.top >= buffer && rect.bottom <= window.innerHeight - buffer)) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [playingAyah?.id, isAudioActive]);

  function handleStatusChange(ayahId: string, status: HifzStatus | "NOT_STARTED") { setStatuses((prev) => ({ ...prev, [ayahId]: status })); }
  function selectAyah(id: string) {
    if (id === selectedId) { setSelectedId(null); setDrawerOpen(false); return; }
    setSelectedId(id); setDrawerOpen(true);
  }

  const panel = focused && <AyahToolsPanel key={focused.id} ayah={focused} status={statuses[focused.id] ?? "NOT_STARTED"} onStatusChange={handleStatusChange} surahAyahs={ayahs} translations={translationsByAyahId[focused.id] ?? { en: null, ur: null }} onClose={() => setDrawerOpen(false)} />;

  return (
    <div className={readingMode ? "quran-reading-mode" : undefined} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="mb-5 sm:mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Link href="/reader" className="text-xs text-ink-light/50 dark:text-ink-dark/50 hover:text-brand-600">← All Surahs</Link>
            <h1 className="text-lg sm:text-xl font-medium mt-1 break-words">{surah?.nameTransliterated}<span className="ayah-text ms-2 sm:ms-3 text-xl sm:text-2xl text-ink-light/80 dark:text-ink-dark/80">{surah?.nameArabic}</span></h1>
            <p className="text-xs text-ink-light/50 dark:text-ink-dark/50 mt-0.5 capitalize">{surah?.revelationType} · {surah?.totalAyahs} ayahs</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div className="min-w-0 flex-1 sm:flex-none"><ReciterSelector /></div>
            <div className="inline-flex items-center gap-1 rounded-full border border-brand-200 dark:border-brand-800 px-2 py-1" aria-label="Adjust Quran text size">
              <button type="button" onClick={() => setFontScale((size) => Math.max(1.25, Math.round(((size ?? 1.65) - 0.1) * 100) / 100))} className="min-h-8 min-w-8 text-sm" aria-label="Decrease Quran text size">A−</button>
              <span className="min-w-8 text-center text-[10px] tabular-nums">{Math.round(displayedFontScale * 100)}%</span>
              <button type="button" onClick={() => setFontScale((size) => Math.min(3, Math.round(((size ?? 1.65) + 0.1) * 100) / 100))} className="min-h-8 min-w-8 text-sm" aria-label="Increase Quran text size">A+</button>
            </div>
            <button onClick={() => setReadingMode((r) => !r)} className="min-h-10 text-xs rounded-full border border-brand-200 dark:border-brand-800 px-3 hover:border-brand-400 shrink-0">{readingMode ? "Exit Reading Mode" : "Reading Mode"}</button>
          </div>
        </div>

        <div className="mb-4"><ReaderNavigation surahs={surahs} currentSurahId={surah?.id ?? 1} totalAyahs={surah?.totalAyahs ?? 0} initialAyahNumber={ayahs.find((ayah) => ayah.id === initialSelectedAyahId)?.numberInSurah} /></div>

        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-8 xl:items-start">
          <div className="max-w-reader mx-auto xl:mx-0 space-y-1 pb-24 xl:pb-0">
            {ayahs.map((ayah) => {
              const status = statuses[ayah.id] ?? "NOT_STARTED";
              const isSelected = ayah.id === selectedId;
              const isPlaying = isAudioActive && playingAyah?.id === ayah.id;
              const isJuzStart = initialJuzNumber !== null && ayah.id === initialSelectedAyahId;
              return <button key={ayah.id} ref={(el) => { if (el) ayahElementsRef.current.set(ayah.id, el); else ayahElementsRef.current.delete(ayah.id); }} onClick={() => selectAyah(ayah.id)} aria-pressed={isSelected} className={["flex items-start gap-2 w-full text-right rounded-xl px-2.5 sm:px-3 py-3 transition-colors", isSelected ? "bg-gold-400/10 dark:bg-gold-500/10 ring-2 ring-gold-400 dark:ring-gold-600 shadow-sm" : "hover:bg-brand-50/60 dark:hover:bg-brand-950/60", isPlaying ? "border-l-4 border-brand-500 bg-brand-400/5" : isSelected ? "border-l-4 border-gold-500" : "border-l-4 border-transparent"].join(" ")}>
                {!readingMode && <span aria-hidden title={status === "NOT_STARTED" ? undefined : status} className={`mt-3 w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_CLASS[status]}`} />}
                {isSelected && <span className="mt-1 shrink-0 rounded-full bg-gold-500 px-2 py-1 text-[10px] font-semibold text-white">Selected</span>}
                <span className="ayah-text flex-1" style={{ fontSize: `${displayedFontScale}rem`, lineHeight: `${displayedFontScale * 1.8}rem` }}>
                  {isJuzStart && <span className="mb-1 block text-start text-[11px] font-semibold tracking-wide text-gold-600 dark:text-gold-400">Juz {initialJuzNumber} starts here</span>}
                  {ayah.textUthmani}<span className="ayah-text mx-1.5 text-brand-500 text-base sm:text-lg align-middle select-none">﴿{ayah.numberInSurah}﴾</span>
                </span>
              </button>;
            })}
          </div>
          <aside className="hidden xl:block sticky top-20 max-h-[calc(100vh-6rem)] rounded-2xl border border-brand-100 dark:border-brand-900 bg-paper-light dark:bg-paper-dark overflow-hidden shadow-sm">
            {focused ? panel : <div className="p-5 text-sm text-ink-light/50 dark:text-ink-dark/50">Select an Ayah to see its Hifz status, audio, and translations here.</div>}
          </aside>
        </div>
      </div>
      {selectedId && !drawerOpen && <AyahToolsFloatingButton onClick={() => setDrawerOpen(true)} label="Ayah Tools" />}
      <AyahToolsDrawer open={drawerOpen && !!focused} onClose={() => setDrawerOpen(false)}>{panel}</AyahToolsDrawer>
    </div>
  );
}
