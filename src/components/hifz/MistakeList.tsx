"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveMistakeAction } from "@/features/hifz-tracking/actions";
import { mistakeTypeLabel } from "@/features/hifz-tracking/hifzTypes";
export interface MistakeItem {
  id: string;
  type: string;
  note: string | null;
  createdAt: Date | string;
  surahName: string;
  surahId: number;
  numberInSurah: number;
}

const subscribeToNoChanges = () => () => {};

function LocalDate({ value }: { value: Date | string }) {
  const date = new Date(value);
  const timestamp = date.getTime();
  const label = useSyncExternalStore(
    subscribeToNoChanges,
    () => (Number.isNaN(timestamp) ? "Unknown date" : date.toLocaleDateString()),
    () => "—"
  );

  return (
    <time dateTime={Number.isNaN(timestamp) ? undefined : date.toISOString()}>
      {label}
    </time>
  );
}

export function MistakeList({ mistakes }: { mistakes: MistakeItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);

  const visible = mistakes.filter((mistake) => !hidden.includes(mistake.id));

  function resolve(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await resolveMistakeAction(id);
      if (result.ok) {
        setHidden((current) => [...current, id]);
        router.refresh();
      } else {
        setError(result.error ?? "Could not update the mistake.");
      }
    });
  }

  return (
    <section className="rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
      <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
        Mistake tracking
      </h2>
      <p className="mt-2 text-xs leading-5 text-ink-light/60 dark:text-ink-dark/60">
        Marking a mistake resolved removes it from this list and deletes its record. Resolved mistakes are not retained in history.
      </p>
      {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
      {visible.length === 0 ? (
        <p className="mt-2 text-xs leading-5 text-ink-light/60 dark:text-ink-dark/60">
          No open mistakes. Mistakes you record during revision will appear here until you mark them resolved.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {visible.map((mistake) => (
            <li key={mistake.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-rosewood/10 bg-white/40 p-3 dark:border-blush/10 dark:bg-white/[0.03]">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-rosewood dark:text-blush">
                  {mistakeTypeLabel(mistake.type)}
                </p>
                <p className="text-[11px] text-ink-light/60 dark:text-ink-dark/60">
                  {mistake.surahName} {mistake.surahId}:{mistake.numberInSurah} ·{" "}
                  <LocalDate value={mistake.createdAt} />
                </p>
                {mistake.note && (
                  <p className="mt-1 break-words text-xs text-ink-light/75 dark:text-ink-dark/75">{mistake.note}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={`/reader/${mistake.surahId}?ayah=${mistake.numberInSurah}`}
                  className="text-[11px] text-rosewood underline underline-offset-2 dark:text-blush"
                >
                  Open ayah
                </a>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => resolve(mistake.id)}
                  className="min-h-11 rounded-full border border-rosewood/15 px-3 text-[11px] font-medium text-rosewood transition hover:bg-champagne/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:text-blush"
                >
                  {isPending ? "Saving…" : "Mark resolved (delete)"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
