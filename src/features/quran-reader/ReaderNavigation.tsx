"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import type { SurahSummary } from "@/types/quran";

export function ReaderNavigation({ surahs, currentSurahId, totalAyahs, initialAyahNumber }: {
  surahs: SurahSummary[];
  currentSurahId: number;
  totalAyahs: number;
  initialAyahNumber?: number;
}) {
  const router = useRouter();
  const [ayahNumber, setAyahNumber] = useState(initialAyahNumber ? String(initialAyahNumber) : "");
  const previous = currentSurahId > 1 ? currentSurahId - 1 : null;
  const next = currentSurahId < 114 ? currentSurahId + 1 : null;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep Ayah field in sync with the current URL selection
    setAyahNumber(initialAyahNumber ? String(initialAyahNumber) : "");
  }, [currentSurahId, initialAyahNumber]);

  function goToAyah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = Number(ayahNumber);
    if (!Number.isInteger(number) || number < 1 || number > totalAyahs) return;
    router.push(`/reader/${currentSurahId}?ayah=${number}`);
  }

  const fieldClass = "min-h-11 min-w-0 flex-1 rounded-xl border border-rosewood/15 bg-white/55 px-2.5 py-2 text-xs text-ink-light outline-none transition focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark";

  return (
    <nav aria-label="Quran navigation" className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {previous ? (
          <Link href={`/reader/${previous}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rosewood/15 bg-white/50 px-3 text-xs font-medium text-rosewood transition hover:bg-champagne/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]">
            ← Previous
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rosewood/10 px-3 text-xs opacity-40">← Previous</span>
        )}
        {next ? (
          <Link href={`/reader/${next}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rosewood/15 bg-white/50 px-3 text-xs font-medium text-rosewood transition hover:bg-champagne/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]">
            Next →
          </Link>
        ) : (
          <span aria-disabled="true" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rosewood/10 px-3 text-xs opacity-40">Next →</span>
        )}
      </div>

      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-rosewood/15 bg-white/50 px-3 text-xs dark:border-blush/15 dark:bg-white/[0.04]">
        <span className="shrink-0 font-medium text-rosewood/80 dark:text-blush/80">Surah</span>
        <select aria-label="Go to Surah" className={`${fieldClass} border-0 bg-transparent px-0 py-1.5`} value={String(currentSurahId)} onChange={(event) => router.push(`/reader/${event.target.value}`)}>
          {surahs.map((surah) => <option key={surah.id} value={surah.id}>{surah.id}. {surah.nameTransliterated}</option>)}
        </select>
      </label>

      <form onSubmit={goToAyah} className="flex min-h-11 items-center gap-2 rounded-xl border border-rosewood/15 bg-white/50 px-3 dark:border-blush/15 dark:bg-white/[0.04]">
        <label htmlFor="reader-ayah-number" className="shrink-0 text-xs font-medium text-rosewood/80 dark:text-blush/80">Ayah</label>
        <input
          id="reader-ayah-number"
          aria-label={`Go to Ayah in ${surahs[currentSurahId - 1]?.nameTransliterated ?? "current Surah"}`}
          type="number"
          min={1}
          max={totalAyahs}
          value={ayahNumber}
          onChange={(event) => setAyahNumber(event.target.value)}
          placeholder={`1–${totalAyahs}`}
          className={`${fieldClass} w-20 border-0 bg-transparent px-0 py-1.5`}
        />
        <button type="submit" className="min-h-11 min-w-11 rounded-lg bg-rosewood px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood">Go</button>
      </form>

      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-rosewood/15 bg-white/50 px-3 text-xs dark:border-blush/15 dark:bg-white/[0.04]">
        <span className="shrink-0 font-medium text-rosewood/80 dark:text-blush/80">Juz / Para</span>
        <select
          aria-label="Go to Juz or Para"
          className={`${fieldClass} border-0 bg-transparent px-0 py-1.5`}
          defaultValue=""
          onChange={(event) => { if (event.target.value) router.push(`/reader/juz/${event.target.value}`); }}
        >
          <option value="">Select Juz</option>
          {Array.from({ length: 30 }, (_, index) => <option key={index + 1} value={index + 1}>Juz {index + 1}</option>)}
        </select>
      </label>
      <span className="sr-only">On mobile, swipe left for the next Surah or right for the previous Surah.</span>
    </nav>
  );
}
