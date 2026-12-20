"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { setAyahStatus } from "@/features/hifz-tracking/actions";
import type { HifzStatus } from "@/types/quran";

type SettableStatus = Extract<
  HifzStatus,
  "LEARNING" | "MEMORIZED" | "NEEDS_REVISION" | "WEAK" | "RE_MEMORIZING"
>;

const STATUS_OPTIONS: { value: SettableStatus; label: string }[] = [
  { value: "LEARNING", label: "Learning" },
  { value: "MEMORIZED", label: "Memorized" },
  { value: "NEEDS_REVISION", label: "Needs Revision" },
  { value: "WEAK", label: "Weak" },
  { value: "RE_MEMORIZING", label: "Re-memorizing" },
];

export function AyahStatusControls({
  ayahId,
  initialStatus,
  onStatusChange,
}: {
  ayahId: string;
  initialStatus: HifzStatus | "NOT_STARTED";
  /** Lets the parent (reader) update its own status map without a full reload. */
  onStatusChange?: (ayahId: string, status: HifzStatus | "NOT_STARTED") => void;
}) {
  const [status, setStatus] = useState<HifzStatus | "NOT_STARTED">(initialStatus);
  const [pendingValue, setPendingValue] = useState<HifzStatus | "NOT_STARTED" | null>(null);
  const [feedback, setFeedback] = useState<"success" | "error" | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isPending, startTransition] = useTransition();
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, []);

  function applyStatus(next: HifzStatus | "NOT_STARTED") {
    // Clicking the already-active status resets it (toggle behavior),
    // matching "the currently selected status should be visually obvious"
    // plus giving an easy undo without a separate confirmation step.
    const target = next === status ? "NOT_STARTED" : next;

    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setConfirmReset(false);
    setPendingValue(target);
    setFeedback(null);

    startTransition(async () => {
      const result = await setAyahStatus(ayahId, target);
      if (result.ok) {
        setStatus(result.status);
        setFeedback("success");
        onStatusChange?.(ayahId, result.status);
        if (feedbackTimerRef.current !== null) {
          window.clearTimeout(feedbackTimerRef.current);
        }
        feedbackTimerRef.current = window.setTimeout(() => {
          setFeedback((current) => (current === "success" ? null : current));
          feedbackTimerRef.current = null;
        }, 3000);
      } else {
        setFeedback("error");
      }
      setPendingValue(null);
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {STATUS_OPTIONS.map((opt) => {
          const isActive = status === opt.value;
          const isThisPending = isPending && pendingValue === opt.value;
          return (
            <button
              type="button"
              key={opt.value}
              onClick={() => applyStatus(opt.value)}
              disabled={isPending}
              aria-pressed={isActive}
              className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood disabled:opacity-60 ${
                isActive
                  ? "border-rosewood bg-rosewood text-white shadow-sm"
                  : "border-rosewood/15 bg-white/45 text-ink-light/80 hover:border-rosewood/35 hover:bg-champagne/35 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark/80 dark:hover:bg-white/[0.07]"
              }`}
            >
              {isThisPending ? "Saving…" : opt.label}
            </button>
          );
        })}
        {status !== "NOT_STARTED" && !confirmReset && (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            disabled={isPending}
            className="min-h-11 rounded-full border border-dashed border-rosewood/25 px-3 py-1.5 text-xs text-ink-light/55 transition-colors hover:border-rosewood/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood disabled:opacity-60 dark:border-blush/20 dark:text-ink-dark/55"
          >
            Reset Status
          </button>
        )}
      </div>
      {confirmReset && (
        <div
          role="group"
          aria-label="Confirm status reset"
          className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-rosewood/15 bg-champagne/25 p-2.5 dark:border-blush/15 dark:bg-white/[0.03]"
        >
          <p className="w-full text-[11px] text-ink-light/70 dark:text-ink-dark/70">
            Reset this Ayah to not started?
          </p>
          <button
            type="button"
            onClick={() => applyStatus("NOT_STARTED")}
            disabled={isPending}
            className="min-h-11 rounded-full bg-rosewood px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood disabled:opacity-60"
          >
            {isPending && pendingValue === "NOT_STARTED" ? "Resetting…" : "Confirm reset"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            disabled={isPending}
            className="min-h-11 rounded-full border border-rosewood/20 px-3 py-1.5 text-xs font-medium text-ink-light/70 transition hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood disabled:opacity-60 dark:border-blush/20 dark:text-ink-dark/70 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
        </div>
      )}
      <div className="mt-1 h-4" aria-live="polite">
        {feedback === "success" && (
          <p role="status" className="text-[11px] text-rosewood dark:text-blush">Saved.</p>
        )}
        {feedback === "error" && (
          <p role="status" className="text-[11px] text-red-600 dark:text-red-400">
            Couldn&apos;t save. Please try again.
          </p>
        )}
      </div>
    </div>
  );
}
