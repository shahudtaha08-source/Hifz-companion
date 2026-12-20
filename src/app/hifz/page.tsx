import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import {
  getJuzProgress,
  getOverallProgress,
  getSurahProgress,
  getWeakAyahs,
} from "@/services/hifzProgressService";
import { getActiveRevisionSession, getStreakSummary } from "@/services/hifzWorkflowService";
import { ProgressBar } from "@/components/ui/ProgressBar";

// Personal progress/session data must be read per request, not frozen at build time.
export const dynamic = "force-dynamic";

export default async function HifzPage() {
  const userId = await getCurrentUserId();
  const [overall, juzProgress, surahProgress, weakAyahs, streak, activeSession] = await Promise.all([
    getOverallProgress(userId),
    getJuzProgress(userId),
    getSurahProgress(userId),
    getWeakAyahs(userId, 20),
    getStreakSummary(userId),
    getActiveRevisionSession(userId),
  ]);

  // Only show Surahs/Juz the user has actually touched, so this page stays
  // useful (not 114 mostly-empty rows) while remaining fully data-driven.
  const touchedSurahs = surahProgress.filter((s) => s.total - s.notStarted > 0);
  const touchedJuz = juzProgress.filter((j) => j.total - j.notStarted > 0);

  return (
    <div className="max-w-reader mx-auto px-4 py-10">
      <h1 className="text-lg font-medium text-brand-800 dark:text-brand-200 mb-1">My Hifz</h1>
      <p className="text-sm text-ink-light/60 dark:text-ink-dark/60 mb-6">
        Progress across the whole Quran, based on the status you&apos;ve set for each ayah.
      </p>

      {!overall.hasAnyProgress && (
        <div className="mb-5 rounded-lg border border-brand-100 dark:border-brand-900 bg-brand-50/50 dark:bg-brand-950/30 p-4 text-sm">
          Your progress is currently at zero. Mark an Ayah as Learning, Memorized, Weak, or Needs Revision in the Quran reader and this dashboard will update.
        </div>
      )}

      <section className="rounded-lg border border-brand-100 dark:border-brand-900 p-5">
        <div className="flex items-baseline justify-between mb-2">
          <p className="text-sm font-medium">Overall Progress</p>
          <p className="text-xl font-semibold text-brand-700 dark:text-brand-300">
            {overall.percentage}%
          </p>
        </div>
        <ProgressBar percentage={overall.percentage} />
        <div className="flex flex-wrap gap-2 mt-4">
          <Link href="/hifz/continue" className="rounded-md bg-brand-600 text-white px-3 py-2 text-xs hover:bg-brand-700">
            Continue
          </Link>
          <Link href="/reader" className="rounded-md border border-brand-300 dark:border-brand-700 px-3 py-2 text-xs hover:bg-brand-50 dark:hover:bg-brand-950">
            Open Quran Reader
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5 text-xs">
          <Stat label="To Memorize" value={overall.notStarted} />
          <Stat label="Learning" value={overall.learning} />
          <Stat label="Memorized" value={overall.memorized} />
          <Stat label="Weak" value={overall.weak} />
          <Stat label="Needs Revision" value={overall.needsRevision} />
          <Stat label="Re-memorizing" value={overall.reMemorizing} />
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-brand-100 dark:border-brand-900 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <p className="text-sm font-medium">Revision &amp; memorization</p>
          <p className="text-xs text-ink-light/55 dark:text-ink-dark/55">
            {streak.activeToday ? "Revised today" : streak.activeYesterday ? "Revised yesterday" : "No revision yet"}
            {" · "}current streak {streak.currentStreak} · best {streak.longestStreak}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/hifz/revision" className="rounded-md bg-brand-600 px-3 py-2 text-xs text-white hover:bg-brand-700">
            Revise ayahs
          </Link>
          <Link href="/hifz/memorize" className="rounded-md border border-brand-300 dark:border-brand-700 px-3 py-2 text-xs hover:bg-brand-50 dark:hover:bg-brand-950">
            Memorization workflow
          </Link>
          <Link href="/hifz/notes" className="rounded-md border border-brand-300 dark:border-brand-700 px-3 py-2 text-xs hover:bg-brand-50 dark:hover:bg-brand-950">
            Ayah notes
          </Link>
        </div>
        {activeSession && (
          <p className="mt-3 text-xs text-ink-light/60 dark:text-ink-dark/60">
            You have an unfinished revision session with {activeSession.entries.length}{" "}
            {activeSession.entries.length === 1 ? "entry" : "entries"}. It will be treated as
            interrupted until you resume or complete it.
          </p>
        )}
      </section>

      {touchedJuz.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs uppercase tracking-wide text-ink-light/50 dark:text-ink-dark/50 mb-3">
            By Juz
          </h2>
          <div className="space-y-3">
            {touchedJuz.map((j) => (
              <div key={j.juz}>
                <div className="flex items-baseline justify-between text-sm mb-1">
                  <span>Juz {j.juz}</span>
                  <span className="text-ink-light/50 dark:text-ink-dark/50">{j.percentage}%</span>
                </div>
                <ProgressBar percentage={j.percentage} />
              </div>
            ))}
          </div>
        </section>
      )}

      {touchedSurahs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs uppercase tracking-wide text-ink-light/50 dark:text-ink-dark/50 mb-3">
            By Surah
          </h2>
          <div className="space-y-3">
            {touchedSurahs.map((s) => (
              <Link
                key={s.surahId}
                href={`/reader/${s.surahId}`}
                className="block rounded-md hover:bg-brand-50/60 dark:hover:bg-brand-950/60 -mx-2 px-2 py-1"
              >
                <div className="flex items-baseline justify-between text-sm mb-1">
                  <span>{s.nameTransliterated}</span>
                  <span className="text-ink-light/50 dark:text-ink-dark/50">{s.percentage}%</span>
                </div>
                <ProgressBar percentage={s.percentage} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-xs uppercase tracking-wide text-ink-light/50 dark:text-ink-dark/50 mb-3">
          Weak Ayahs
        </h2>
        {weakAyahs.length === 0 ? (
          <p className="text-sm text-ink-light/50 dark:text-ink-dark/50">
            No weak Ayahs recorded.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {weakAyahs.map((w) => (
              <li
                key={w.ayahId}
                className="flex items-center justify-between rounded-md border border-brand-100 dark:border-brand-900 px-3 py-2 text-sm"
              >
                <span>
                  {w.surahNameTransliterated} {w.surahId}:{w.numberInSurah}
                  <span className="ml-2 text-xs text-ink-light/50 dark:text-ink-dark/50">
                    {STATUS_LABEL[w.status] ?? w.status}
                  </span>
                </span>
                <Link
                  href={`/reader/${w.surahId}?ayah=${w.numberInSurah}`}
                  className="text-xs text-brand-600 dark:text-brand-300 underline"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = {
  WEAK: "Weak",
  NEEDS_REVISION: "Needs Revision",
  RE_MEMORIZING: "Re-memorizing",
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-base font-semibold text-ink-light dark:text-ink-dark">{value}</div>
      <div className="text-ink-light/50 dark:text-ink-dark/50">{label}</div>
    </div>
  );
}
