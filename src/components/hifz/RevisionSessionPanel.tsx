"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  completeRevisionSessionAction,
  recordRevisionEntryAction,
  startRevisionSessionAction,
} from "@/features/hifz-tracking/actions";
import {
  MISTAKE_TYPE_OPTIONS,
  RECALL_OPTIONS,
  recallLabel,
} from "@/features/hifz-tracking/hifzTypes";
import type { MistakeType, RecallQuality } from "@/types/quran";

export interface RevisionQueueCard {
  ayahId: string;
  surahName: string;
  surahId: number;
  numberInSurah: number;
  arabicPreview: string;
  status: string;
}

export function RevisionSessionPanel({
  sessionId,
  queue,
  entryCount,
  initialAyahId,
}: {
  sessionId: string | null;
  queue: RevisionQueueCard[];
  entryCount: number;
  initialAyahId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const actionPending = useRef(false);
  const initialAyah =
    queue.find((item) => item.ayahId === initialAyahId) ?? queue[0];
  const [ayahId, setAyahId] = useState(initialAyah?.ayahId ?? "");
  const [recall, setRecall] = useState<RecallQuality | "">(
    initialAyah?.status === "DIRECT_LINK" ? "" : "PERFECT"
  );
  const [confidence, setConfidence] = useState(3);
  const [mistakeType, setMistakeType] = useState<MistakeType | "">("");
  const [mistakeNote, setMistakeNote] = useState("");
  const [note, setNote] = useState("");
  const [withoutLooking, setWithoutLooking] = useState(false);
  const [applyStatus, setApplyStatus] = useState(
    initialAyah?.status !== "DIRECT_LINK"
  );
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedAyah = queue.find((item) => item.ayahId === ayahId);
  const previousInitialAyahId = useRef(initialAyahId);
  const previousSelectedAyah = useRef(
    initialAyah
      ? { ayahId: initialAyah.ayahId, status: initialAyah.status }
      : null
  );

  useEffect(() => {
    const linkedAyahChanged = previousInitialAyahId.current !== initialAyahId;
    previousInitialAyahId.current = initialAyahId;

    const nextAyah =
      (linkedAyahChanged && initialAyahId
        ? queue.find((item) => item.ayahId === initialAyahId)
        : undefined) ??
      queue.find((item) => item.ayahId === ayahId) ??
      queue[0];

    if (nextAyah?.ayahId !== ayahId) {
      setAyahId(nextAyah?.ayahId ?? "");
      setRecall(nextAyah?.status === "DIRECT_LINK" ? "" : "PERFECT");
      setApplyStatus(nextAyah?.status !== "DIRECT_LINK");
    } else if (
      nextAyah?.status === "DIRECT_LINK" &&
      previousSelectedAyah.current?.ayahId === nextAyah.ayahId &&
      previousSelectedAyah.current.status !== "DIRECT_LINK"
    ) {
      setRecall("");
      setApplyStatus(false);
    }

    previousSelectedAyah.current = nextAyah
      ? { ayahId: nextAyah.ayahId, status: nextAyah.status }
      : null;
  }, [ayahId, initialAyahId, queue]);

  const inputClass =
    "min-h-11 w-full rounded-xl border border-rosewood/15 bg-white/55 px-2.5 py-2 text-xs text-ink-light outline-none focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark";
  const buttonClass =
    "inline-flex min-h-11 items-center rounded-full border border-rosewood/15 bg-white/50 px-4 text-xs font-medium text-rosewood transition hover:bg-champagne/45 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]";
  const primaryClass =
    "inline-flex min-h-11 items-center rounded-full bg-rosewood px-4 text-xs font-semibold text-white transition hover:bg-[#80574f] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood";

  function runAction(
    action: () => Promise<{ ok: boolean; error?: string }>,
    success: () => string,
    afterSuccess?: () => void
  ) {
    if (actionPending.current) return;
    actionPending.current = true;
    setError(null);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          setMessage(success());
          afterSuccess?.();
          router.refresh();
        } else {
          setError(result.error ?? "Something went wrong. Please try again.");
        }
      } finally {
        actionPending.current = false;
      }
    });
  }

  return (
    <section className="rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
            Revision session
          </h2>
          <p className="mt-1 text-xs text-ink-light/60 dark:text-ink-dark/60">
            {sessionId
              ? `Active · ${entryCount} ${entryCount === 1 ? "ayah" : "ayahs"} revised so far`
              : "No active session. Start one when you are ready to revise."}
          </p>
        </div>
        {sessionId ? (
          <button
            type="button"
            disabled={isPending}
            className={buttonClass}
            onClick={() =>
              runAction(
                () => completeRevisionSessionAction(sessionId),
                () => "Session completed. Your summary is saved below."
              )
            }
          >
            {isPending ? "Saving…" : "Complete session"}
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending}
            className={primaryClass}
            onClick={() =>
              runAction(
                () => startRevisionSessionAction(),
                () => "Session started. Record your first ayah below."
              )
            }
          >
            {isPending ? "Starting…" : "Start revision session"}
          </button>
        )}
      </div>

      {message && (
        <p role="status" className="mt-3 rounded-lg bg-champagne/35 px-3 py-2 text-xs text-rosewood dark:bg-white/[0.05] dark:text-blush">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      {queue.length === 0 ? (
        <p className="mt-4 text-xs leading-5 text-ink-light/60 dark:text-ink-dark/60">
          Nothing to revise yet. Set an ayah to Weak, Needs Revision or Re-memorizing in the reader and it will appear here.
        </p>
      ) : (
        <form
          className="mt-5 space-y-4 border-t border-rosewood/10 pt-4 dark:border-blush/10"
          onSubmit={(event) => {
            event.preventDefault();
            if (!sessionId) {
              setError("Start a revision session first.");
              return;
            }
            if (!ayahId) {
              setError("Choose an ayah to revise.");
              return;
            }
            if (!recall) {
              setError("Choose a recall quality before saving.");
              return;
            }
            runAction(
              () =>
                recordRevisionEntryAction({
                  sessionId,
                  ayahId,
                  recallQuality: recall,
                  confidence,
                  recalledWithoutLooking: withoutLooking,
                  applySuggestedStatus: applyStatus,
                  note,
                  mistakeType: mistakeType || null,
                  mistakeNote: mistakeNote || undefined,
                }),
              () => `Saved. Suggested status: ${recallLabel(recall)}.`,
              () => {
                setNote("");
                setMistakeNote("");
                setMistakeType("");
                setWithoutLooking(false);
              }
            );
          }}
        >
          <div>
            <label htmlFor="revision-ayah" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
              Ayah
            </label>
            <select
              id="revision-ayah"
              value={ayahId}
              disabled={isPending}
              onChange={(event) => {
                const nextAyah = queue.find(
                  (item) => item.ayahId === event.target.value
                );
                setAyahId(event.target.value);
                if (nextAyah?.status === "DIRECT_LINK") {
                  setRecall("");
                  setApplyStatus(false);
                } else {
                  setRecall((current) => current || "PERFECT");
                  setApplyStatus(true);
                }
              }}
              className={inputClass}
            >
              {queue.map((item) => (
                <option key={item.ayahId} value={item.ayahId}>
                  {item.surahName} {item.surahId}:{item.numberInSurah} —{" "}
                  {item.status === "DIRECT_LINK"
                    ? "DIRECT_LINK (not in revision queue)"
                    : item.status.replaceAll("_", " ").toLowerCase()}
                </option>
              ))}
            </select>
            {selectedAyah?.status === "DIRECT_LINK" && (
              <p className="mt-2 text-[11px] leading-relaxed text-rosewood dark:text-blush">
                DIRECT_LINK: this Ayah is not in the loaded revision queue. No
                Hifz status or recall quality is inferred. Choose a recall
                quality to record it; status updates are off by default.
              </p>
            )}
            <p dir="rtl" lang="ar" className="ayah-text mt-2 rounded-lg bg-champagne/25 px-3 py-2 text-sm leading-relaxed text-ink-light/70 dark:bg-white/[0.04] dark:text-ink-dark/70">
              {selectedAyah?.arabicPreview}
            </p>
          </div>

          <fieldset disabled={isPending}>
            <legend className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
              How was the recall?
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {RECALL_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                    recall === option.value
                      ? "border-rosewood bg-champagne/35 text-rosewood dark:border-blush/40 dark:bg-white/[0.06] dark:text-blush"
                      : "border-rosewood/12 bg-white/40 text-ink-light/75 hover:border-rosewood/30 dark:border-blush/10 dark:bg-white/[0.03] dark:text-ink-dark/75"
                  }`}
                >
                  <input
                    type="radio"
                    name="recall-quality"
                    value={option.value}
                    checked={recall === option.value}
                    onChange={() => setRecall(option.value)}
                    className="mt-0.5 accent-rosewood"
                  />
                  <span>
                    <span className="block font-semibold">{option.label}</span>
                    <span className="block text-[11px] opacity-70">{option.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="revision-confidence" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
                Confidence ({confidence}/5)
              </label>
              <input
                id="revision-confidence"
                type="range"
                min={1}
                max={5}
                disabled={isPending}
                value={confidence}
                onChange={(event) => setConfidence(Number(event.target.value))}
                className="w-full accent-rosewood"
              />
            </div>
            <div>
              <label htmlFor="revision-mistake-type" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
                Mistake type (optional)
              </label>
              <select
                id="revision-mistake-type"
                value={mistakeType}
                disabled={isPending}
                onChange={(event) => setMistakeType(event.target.value as MistakeType | "")}
                className={inputClass}
              >
                <option value="">No specific mistake</option>
                {MISTAKE_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="revision-mistake-note" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
              What went wrong? (optional)
            </label>
            <input
              id="revision-mistake-note"
              value={mistakeNote}
              disabled={isPending}
              onChange={(event) => setMistakeNote(event.target.value)}
              maxLength={4000}
              placeholder="e.g. mixed up the ending of the ayah"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="revision-note" className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
              Note for this ayah (optional)
            </label>
            <textarea
              id="revision-note"
              value={note}
              disabled={isPending}
              onChange={(event) => setNote(event.target.value)}
              maxLength={4000}
              rows={2}
              placeholder="Saved with your personal notes."
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex min-h-11 items-center gap-2 text-xs text-ink-light/75 dark:text-ink-dark/75">
              <input type="checkbox" checked={withoutLooking} disabled={isPending} onChange={(e) => setWithoutLooking(e.target.checked)} className="accent-rosewood" />
              Recalled without looking
            </label>
            <label className="flex min-h-11 items-center gap-2 text-xs text-ink-light/75 dark:text-ink-dark/75">
              <input type="checkbox" checked={applyStatus} disabled={isPending} onChange={(e) => setApplyStatus(e.target.checked)} className="accent-rosewood" />
              Update ayah status from recall
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-rosewood/10 pt-3 dark:border-blush/10">
            <span aria-live="polite" className="text-[11px] text-ink-light/55 dark:text-ink-dark/55">
              {isPending ? "Saving revision…" : ""}
            </span>
            <button type="submit" disabled={isPending || !sessionId} className={primaryClass}>
              {isPending ? "Saving…" : "Save revision"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
