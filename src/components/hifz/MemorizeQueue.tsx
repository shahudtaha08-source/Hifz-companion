"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAyahStatus } from "@/features/hifz-tracking/actions";

export interface MemorizeCard {
  ayahId: string;
  surahId: number;
  numberInSurah: number;
  surahName: string;
  arabicPreview: string;
  status?: string;
}

export function MemorizeQueue({
  learning,
  next,
}: {
  learning: MemorizeCard[];
  next: MemorizeCard[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function mark(ayahId: string, status: "LEARNING" | "MEMORIZED") {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await setAyahStatus(ayahId, status);
      if (result.ok) {
        setMessage(status === "LEARNING" ? "Added to learning." : "Marked as memorized.");
        router.refresh();
      } else {
        setError(result.error ?? "Could not update the ayah.");
      }
    });
  }

  const buttonClass =
    "inline-flex min-h-11 items-center rounded-full border border-rosewood/15 bg-white/50 px-3 text-[11px] font-medium text-rosewood transition hover:bg-champagne/45 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]";

  function renderCard(item: MemorizeCard, actionLabel: string) {
    return (
      <li
        key={item.ayahId}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rosewood/10 bg-white/40 p-3 dark:border-blush/10 dark:bg-white/[0.03]"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-light dark:text-ink-dark">
            {item.surahName} {item.surahId}:{item.numberInSurah}
            {item.status && (
              <span className="ms-2 text-[10px] font-normal text-rosewood/70 dark:text-blush/70">
                {item.status.replaceAll("_", " ").toLowerCase()}
              </span>
            )}
          </p>
          <p dir="rtl" lang="ar" className="ayah-text mt-1 truncate text-sm text-ink-light/60 dark:text-ink-dark/60">
            {item.arabicPreview}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/reader/${item.surahId}?ayah=${item.numberInSurah}`} className={buttonClass}>
            Open in reader
          </Link>
          <button type="button" disabled={isPending} onClick={() => mark(item.ayahId, "LEARNING")} className={buttonClass}>
            {isPending ? "Saving…" : actionLabel}
          </button>
          {item.status && (
            <button type="button" disabled={isPending} onClick={() => mark(item.ayahId, "MEMORIZED")} className={buttonClass}>
              Mark memorized
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-5">
      {message && <p role="status" className="text-xs text-rosewood dark:text-blush">{message}</p>}
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}

      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          In progress ({learning.length})
        </h2>
        {learning.length === 0 ? (
          <p className="mt-2 text-xs text-ink-light/55 dark:text-ink-dark/55">
            No ayahs marked Learning or Re-memorizing yet. Start with the next ayahs below, or mark one in the reader.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">{learning.map((item) => renderCard(item, "Keep learning"))}</ul>
        )}
      </section>

      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          Next ayahs ({next.length})
        </h2>
        {next.length === 0 ? (
          <p className="mt-2 text-xs text-ink-light/55 dark:text-ink-dark/55">
            Every ayah already has a status. You can revisit any ayah in the reader.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">{next.map((item) => renderCard(item, "Start learning"))}</ul>
        )}
      </section>
    </div>
  );
}
