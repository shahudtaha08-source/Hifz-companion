
import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import {
  getActiveRevisionSession,
  getAyahById,
  getRevisionHistory,
  getRevisionQueue,
  getStreakSummary,
  listMistakes,
  listRevisionSessions,
} from "@/services/hifzWorkflowService";
import { recallLabel } from "@/features/hifz-tracking/hifzTypes";
import {
  RevisionSessionPanel,
  type RevisionQueueCard,
} from "@/components/hifz/RevisionSessionPanel";
import {
  MistakeList,
  type MistakeItem,
} from "@/components/hifz/MistakeList";

export const metadata = { title: "Revision · Tilawa" };
export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ ayah?: string | string[] }>;
};

export default async function RevisionPage({ searchParams }: PageProps) {
  const userId = await getCurrentUserId();
  const params = await searchParams;
  const requestedId =
    typeof params.ayah === "string" ? params.ayah : undefined;

  const [activeSession, queue, sessions, history, mistakes, streak, requestedAyah] =
    await Promise.all([
      getActiveRevisionSession(userId),
      getRevisionQueue(userId),
      listRevisionSessions(userId),
      getRevisionHistory(userId),
      listMistakes(userId),
      getStreakSummary(userId),
      requestedId ? getAyahById(requestedId) : Promise.resolve(null),
    ]);

  // Keep the database-backed queue unchanged. A directly linked Ayah is
  // added only to this display queue and is never assigned a fabricated status.
  const displayQueue: RevisionQueueCard[] = queue.map((item) => ({
    ayahId: item.ayahId,
    surahId: item.surahId,
    numberInSurah: item.numberInSurah,
    surahName: item.surahName,
    arabicPreview: item.arabicPreview,
    status: item.status,
  }));

  if (requestedAyah && !displayQueue.some((item) => item.ayahId === requestedAyah.id)) {
    displayQueue.unshift({
      ayahId: requestedAyah.id,
      surahId: requestedAyah.surahId,
      numberInSurah: requestedAyah.numberInSurah,
      surahName: requestedAyah.surah.nameTransliterated,
      arabicPreview: requestedAyah.textUthmani.slice(0, 90),
      status: "DIRECT_LINK",
    });
  }

  const mistakeItems: MistakeItem[] = mistakes.map((mistake) => ({
    id: mistake.id,
    type: mistake.type,
    note: mistake.note,
    createdAt: mistake.createdAt,
    surahName: mistake.ayah.surah.nameTransliterated,
    surahId: mistake.ayah.surahId,
    numberInSurah: mistake.ayah.numberInSurah,
  }));

  const sessionLabel = (date: Date) =>
    new Date(date).toLocaleString();
  const previousSessions = sessions.filter(
    (session) => session.id !== activeSession?.id
  );
  const lastActivityLabel = streak.lastActiveDay
    ? `Last revised ${new Date(streak.lastActiveDay).toLocaleDateString()}${
        streak.activeToday ? " · today" : streak.activeYesterday ? " · yesterday" : ""
      }`
    : "No revision activity";

  return (
    <div className="mx-auto max-w-reader px-4 py-10">
      <nav className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <Link href="/hifz" className="text-rosewood underline underline-offset-2 dark:text-blush">
          ← Hifz
        </Link>
        <Link href="/hifz/memorize" className="text-rosewood underline underline-offset-2 dark:text-blush">
          Memorization
        </Link>
        <Link href="/hifz/notes" className="text-rosewood underline underline-offset-2 dark:text-blush">
          Notes
        </Link>
      </nav>

      <header className="mb-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rosewood/70 dark:text-blush/70">
          Hifz workflow
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-ink-light dark:text-ink-dark">
          Revision
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-light/65 dark:text-ink-dark/65">
          Review flagged Ayahs, record recall quality, and track revision progress.
        </p>
      </header>

      {requestedId && !requestedAyah && (
        <p role="status" className="mb-4 text-sm text-rosewood dark:text-blush">
          The requested Ayah could not be found. Your regular revision queue is shown.
        </p>
      )}

      <section className="mb-5 rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          Revision streak
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <p className="text-2xl font-semibold text-ink-light dark:text-ink-dark">
              {streak.currentStreak}
            </p>
            <p className="text-xs text-ink-light/60 dark:text-ink-dark/60">
              Current streak
            </p>
          </div>
          <div>
            <p className="text-2xl font-semibold text-ink-light dark:text-ink-dark">
              {streak.longestStreak}
            </p>
            <p className="text-xs text-ink-light/60 dark:text-ink-dark/60">
              Longest streak
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-sm font-semibold text-ink-light dark:text-ink-dark">
              {lastActivityLabel}
            </p>
            <p className="text-xs text-ink-light/60 dark:text-ink-dark/60">
              Latest activity
            </p>
          </div>
        </div>
      </section>

      <RevisionSessionPanel
        key={requestedAyah?.id ?? "revision-default"}
        sessionId={activeSession?.id ?? null}
        queue={displayQueue}
        entryCount={activeSession?.entries.length ?? 0}
        initialAyahId={requestedAyah?.id}
      />

      <div className="mt-6">
        <MistakeList mistakes={mistakeItems} />
      </div>

      <section className="mt-6 rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          Revision history
        </h2>

        {history.length === 0 ? (
          <p className="mt-3 text-xs text-ink-light/60 dark:text-ink-dark/60">
            No revision entries yet. Your saved revision records will appear here.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-rosewood/10 dark:divide-blush/10">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-xs font-semibold text-ink-light dark:text-ink-dark">
                    Ayah {entry.surahId}:{entry.numberInSurah}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-light/55 dark:text-ink-dark/55">
                    {sessionLabel(entry.revisedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-rosewood dark:text-blush">
                    {recallLabel(entry.recallQuality)}
                  </p>
                  <p className="text-[11px] text-ink-light/55 dark:text-ink-dark/55">
                    Confidence {entry.confidence}/5 · {entry.mistakeCount} mistakes
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          Previous revision sessions
        </h2>

        {previousSessions.length === 0 ? (
          <p className="mt-3 text-xs text-ink-light/60 dark:text-ink-dark/60">
            No previous revision sessions.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {previousSessions.map((session) => (
              <li key={session.id} className="rounded-xl border border-rosewood/10 bg-white/40 p-3 dark:border-blush/10 dark:bg-white/[0.03]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-light dark:text-ink-dark">
                    {sessionLabel(session.startedAt)}
                  </p>
                  <span className="text-[10px] text-rosewood dark:text-blush">
                    {session.status === "completed" ? "Completed" : "Interrupted"}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-light/60 dark:text-ink-dark/60">
                  <span>{session.entryCount} Ayahs</span>
                  <span>{session.good} good</span>
                  <span>{session.hesitant} hesitant</span>
                  <span>{session.poor} poor</span>
                  <span>{session.mistakes} mistakes</span>
                  {session.durationMinutes !== null && (
                    <span>{session.durationMinutes} min</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
