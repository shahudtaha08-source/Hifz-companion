"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { findAyahByReferenceAction } from "@/features/hifz-tracking/actions";

export function AyahPicker() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [surahId, setSurahId] = useState("1");
  const [numberInSurah, setNumberInSurah] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "min-h-11 w-full rounded-xl border border-rosewood/15 bg-white/55 px-2.5 py-2 text-xs text-ink-light outline-none focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark";

  function load() {
    setError(null);
    startTransition(async () => {
      const result = await findAyahByReferenceAction(Number(surahId), Number(numberInSurah));
      if (result.ok) router.push(`/hifz/notes?ayah=${result.ayahId}`);
      else setError(result.error ?? "Could not find that ayah.");
    });
  }

  return (
    <div className="rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
      <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
        Choose an ayah
      </h2>
      <p className="mt-1 text-[11px] text-ink-light/55 dark:text-ink-dark/55">
        Enter a surah and ayah number, or open Notes from the Ayah Tools panel in the reader.
      </p>
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(event) => { event.preventDefault(); load(); }}
      >
        <div className="w-24">
          <label htmlFor="note-surah" className="mb-1 block text-[10px] text-ink-light/60 dark:text-ink-dark/60">Surah</label>
          <input id="note-surah" type="number" min={1} max={114} value={surahId} onChange={(e) => setSurahId(e.target.value)} className={inputClass} />
        </div>
        <div className="w-24">
          <label htmlFor="note-ayah" className="mb-1 block text-[10px] text-ink-light/60 dark:text-ink-dark/60">Ayah</label>
          <input id="note-ayah" type="number" min={1} value={numberInSurah} onChange={(e) => setNumberInSurah(e.target.value)} className={inputClass} />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 items-center rounded-full bg-rosewood px-4 text-xs font-semibold text-white transition hover:bg-[#80574f] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood"
        >
          {isPending ? "Loading…" : "Load notes"}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
