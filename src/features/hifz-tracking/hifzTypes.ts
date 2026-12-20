import type { MistakeType, RecallQuality } from "@/types/quran";

/** Shared result shape for Hifz server actions. */
export type HifzActionError = { ok: false; error: string };
export type HifzActionOk<T extends object = Record<string, never>> = { ok: true } & T;
export type HifzActionResult<T extends object = Record<string, never>> = HifzActionOk<T> | HifzActionError;

/** Statuses that can be set directly from the reader / workflow controls. */
export const SETTABLE_HIFZ_STATUSES = [
  "LEARNING",
  "MEMORIZED",
  "NEEDS_REVISION",
  "WEAK",
  "RE_MEMORIZING",
] as const;
export type SettableHifzStatus = (typeof SETTABLE_HIFZ_STATUSES)[number];

export function isSettableHifzStatus(value: unknown): value is SettableHifzStatus {
  return typeof value === "string" && (SETTABLE_HIFZ_STATUSES as readonly string[]).includes(value);
}

/**
 * The stored `RecallQuality` enum is deliberately unchanged. These are only
 * friendlier labels for the UI — "PERFECT", for example, does not imply a
 * flawless recitation to a student, so it is shown as "Good recall".
 */
export const RECALL_QUALITY_VALUES = [
  "PERFECT",
  "MINOR_MISTAKE",
  "MAJOR_MISTAKE",
  "COULD_NOT_RECALL",
] as const;

export const RECALL_OPTIONS: Array<{
  value: RecallQuality;
  label: string;
  description: string;
}> = [
  { value: "PERFECT", label: "Good recall", description: "Recalled smoothly without help." },
  {
    value: "MINOR_MISTAKE",
    label: "Hesitant recall",
    description: "Recalled, but with hesitation or a small slip.",
  },
  {
    value: "MAJOR_MISTAKE",
    label: "Poor recall",
    description: "Needed correction or had a major mistake.",
  },
  { value: "COULD_NOT_RECALL", label: "Could not recall", description: "Could not recall the ayah." },
];

export function isRecallQuality(value: unknown): value is RecallQuality {
  return typeof value === "string" && (RECALL_QUALITY_VALUES as readonly string[]).includes(value);
}

export function recallLabel(value: RecallQuality): string {
  return RECALL_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

/** Suggested Hifz status after recording a recall quality (never applied silently). */
export function statusAfterRecall(quality: RecallQuality): SettableHifzStatus {
  switch (quality) {
    case "PERFECT":
      return "MEMORIZED";
    case "MINOR_MISTAKE":
      return "RE_MEMORIZING";
    case "MAJOR_MISTAKE":
      return "NEEDS_REVISION";
    case "COULD_NOT_RECALL":
      return "WEAK";
  }
}

export const MISTAKE_TYPE_VALUES = [
  "WORD_FORGOTTEN",
  "WORD_REPLACED",
  "WORD_ORDER",
  "SIMILAR_AYAH_CONFUSION",
  "ENDING_MISTAKE",
  "BEGINNING_MISTAKE",
  "PRONUNCIATION",
  "VERSE_CONTINUATION",
] as const;

export const MISTAKE_TYPE_OPTIONS: Array<{ value: MistakeType; label: string }> = [
  { value: "WORD_FORGOTTEN", label: "Word forgotten" },
  { value: "WORD_REPLACED", label: "Word replaced" },
  { value: "WORD_ORDER", label: "Word order" },
  { value: "SIMILAR_AYAH_CONFUSION", label: "Similar ayah confusion" },
  { value: "ENDING_MISTAKE", label: "Ending mistake" },
  { value: "BEGINNING_MISTAKE", label: "Beginning mistake" },
  { value: "PRONUNCIATION", label: "Pronunciation" },
  { value: "VERSE_CONTINUATION", label: "Verse continuation" },
];

export function isMistakeType(value: unknown): value is MistakeType {
  return typeof value === "string" && (MISTAKE_TYPE_VALUES as readonly string[]).includes(value);
}

export function mistakeTypeLabel(value: string): string {
  return MISTAKE_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

/** Trim, bound and normalise free text before it reaches the database. */
export function normalizeNoteBody(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 4000);
}

/** Local calendar-day key (the user's own day, not UTC) for streak grouping. */
export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Store a day-only streak marker as UTC midnight so comparisons stay stable. */
export function utcDateForLocalDayKey(dayKey: string): Date {
  return new Date(`${dayKey}T00:00:00.000Z`);
}

export function previousLocalDayKey(dayKey: string): string {
  const [y = 1970, m = 1, d = 1] = dayKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return toLocalDayKey(date);
}

export interface RecordRevisionInput {
  /** Omit to reuse the active session, or to start one automatically. */
  sessionId?: string | null;
  ayahId: string;
  recallQuality: RecallQuality;
  confidence?: number;
  recalledWithoutLooking?: boolean;
  mistakeCount?: number;
  /** When false, the ayah's Hifz status is left untouched. */
  applySuggestedStatus?: boolean;
  note?: string;
  mistakeType?: MistakeType | null;
  mistakeNote?: string;
}
