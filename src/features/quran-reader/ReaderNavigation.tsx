"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SurahSummary } from "@/types/quran";

export function ReaderNavigation({ surahs, currentSurahId, onSwipeStart, onSwipeEnd }: {
  surahs: SurahSummary[];
  currentSurahId: number;
  onSwipeStart: (x: number, y: number) => void;
  onSwipeEnd: (x: number, y: number) => void;
}) {
  const router = useRouter();
  const previous = currentSurahId > 1 ? currentSurahId - 1 : null;
  const next = currentSurahId < 114 ? currentSurahId + 1 : null;

  return (
    <nav aria-label="Quran navigation" className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 dark:border-brand-900 p-2">
      {previous ? (
        <Link href={`/reader/${previous}`} className="min-h-10 inline-flex items-center rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs hover:border-brand-500">← Previous Surah</Link>
      ) : <span className="min-h-10 inline-flex items-center rounded-lg border border-brand-100 dark:border-brand-950 px-3 text-xs opacity-40">← Previous Surah</span>}
      <label className="flex min-h-10 flex-1 items-center gap-2 rounded-lg bg-brand-50/70 dark:bg-brand-950/50 px-2 text-xs">
        <span className="shrink-0">Surah</span>
        <select aria-label="Go to Surah" className="min-w-0 flex-1 bg-transparent py-2 outline-none" value={String(currentSurahId)} onChange={(event) => router.push(`/reader/${event.target.value}`)}>
          {surahs.map((surah) => <option key={surah.id} value={surah.id}>{surah.id}. {surah.nameTransliterated}</option>)}
        </select>
      </label>
      <label className="flex min-h-10 items-center gap-2 rounded-lg bg-brand-50/70 dark:bg-brand-950/50 px-2 text-xs">
        <span className="shrink-0">Juz / Para</span>
        <select aria-label="Go to Juz or Para" className="bg-transparent py-2 outline-none" defaultValue="" onChange={(event) => { if (event.target.value) router.push(`/reader/juz/${event.target.value}`); }}>
          <option value="">Select</option>
          {Array.from({ length: 30 }, (_, index) => <option key={index + 1} value={index + 1}>Juz {index + 1}</option>)}
        </select>
      </label>
      {next ? (
        <Link href={`/reader/${next}`} className="min-h-10 inline-flex items-center rounded-lg border border-brand-200 dark:border-brand-800 px-3 text-xs hover:border-brand-500">Next Surah →</Link>
      ) : <span className="min-h-10 inline-flex items-center rounded-lg border border-brand-100 dark:border-brand-950 px-3 text-xs opacity-40">Next Surah →</span>}
      <span className="sr-only">On mobile, swipe left for the next Surah or right for the previous Surah.</span>
    </nav>
  );
}
