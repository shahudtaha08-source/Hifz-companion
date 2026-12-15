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
    setAyahNumber(initialAyahNumber ? String(initialAyahNumber) : "");
  }, [currentSurahId, initialAyahNumber]);

  function goToAyah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = Number(ayahNumber);
    if (!Number.isInteger(number) || number < 1 || number > totalAyahs) return;
    router.push(`/reader/${currentSurahId}?ayah=${number}`);
  }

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
      <form onSubmit={goToAyah} className="flex min-h-10 items-center gap-1 rounded-lg bg-brand-50/70 dark:bg-brand-950/50 px-2 text-xs">
        <label htmlFor="reader-ayah-number" className="shrink-0">Ayah</label>
        <input id="reader-ayah-number" aria-label={`Go to Ayah in ${surahs[currentSurahId - 1]?.nameTransliterated ?? "current Surah"}`} type="number" min={1} max={totalAyahs} value={ayahNumber} onChange={(event) => setAyahNumber(event.target.value)} placeholder={`1–${totalAyahs}`} className="w-16 bg-transparent py-2 outline-none" />
        <button type="submit" className="rounded-md border border-brand-200 dark:border-brand-800 px-2 py-1.5 hover:border-brand-500">Go</button>
      </form>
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
