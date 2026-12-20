import { db } from "@/lib/db";
import type { HifzStatus, RecallQuality } from "@/types/quran";
import { previousLocalDayKey, toLocalDayKey } from "@/features/hifz-tracking/hifzTypes";

/** Shared shape for the ayah cards rendered by the revision/memorization queues. */
interface QueueAyah {
  id: string;
  surahId: number;
  numberInSurah: number;
  globalAyahNumber: number;
  textUthmani: string;
  surah: { nameTransliterated: string; nameArabic: string };
}

function toQueueItem(ayah: QueueAyah) {
  return {
    ayahId: ayah.id,
    surahId: ayah.surahId,
    numberInSurah: ayah.numberInSurah,
    globalAyahNumber: ayah.globalAyahNumber,
    surahName: ayah.surah.nameTransliterated,
    arabicPreview: ayah.textUthmani.slice(0, 90),
  };
}

/** Ayahs the user has flagged for revision, weakest first. */
export async function getRevisionQueue(userId: string, limit = 25) {
  const rows = await db.ayahStatus.findMany({
    where: { userId, status: { in: ["WEAK", "NEEDS_REVISION", "RE_MEMORIZING"] } },
    include: {
      ayah: {
        select: {
          id: true,
          surahId: true,
          numberInSurah: true,
          globalAyahNumber: true,
          textUthmani: true,
          surah: { select: { nameTransliterated: true, nameArabic: true } },
        },
      },
    },
    orderBy: [{ status: "asc" }, { ayah: { globalAyahNumber: "asc" } }],
    take: limit,
  });

  return rows.map((row) => ({
    ...toQueueItem(row.ayah),
    status: row.status as HifzStatus,
    recallQuality: (row.status === "WEAK"
      ? "COULD_NOT_RECALL"
      : row.status === "NEEDS_REVISION"
        ? "MAJOR_MISTAKE"
        : "MINOR_MISTAKE") as RecallQuality,
  }));
}

/** In-progress ayahs followed by the next not-yet-touched ayahs in Quran order. */
export async function getMemorizationQueue(userId: string, limit = 25) {
  const learning = await db.ayahStatus.findMany({
    where: { userId, status: { in: ["LEARNING", "RE_MEMORIZING"] } },
    include: {
      ayah: {
        select: {
          id: true,
          surahId: true,
          numberInSurah: true,
          globalAyahNumber: true,
          textUthmani: true,
          surah: { select: { nameTransliterated: true, nameArabic: true } },
        },
      },
    },
    orderBy: { ayah: { globalAyahNumber: "asc" } },
    take: limit,
  });

  const furthest = await db.ayahStatus.findFirst({
    where: { userId },
    orderBy: { ayah: { globalAyahNumber: "desc" } },
    select: { ayah: { select: { globalAyahNumber: true } } },
  });

  const next = await db.ayah.findMany({
    where: {
      globalAyahNumber: { gt: furthest?.ayah.globalAyahNumber ?? 0 },
      ayahStatuses: { none: { userId } },
    },
    select: {
      id: true,
      surahId: true,
      numberInSurah: true,
      globalAyahNumber: true,
      textUthmani: true,
      surah: { select: { nameTransliterated: true, nameArabic: true } },
    },
    orderBy: { globalAyahNumber: "asc" },
    take: Math.max(0, limit - learning.length),
  });

  return {
    learning: learning.map((row) => ({ ...toQueueItem(row.ayah), status: row.status as HifzStatus })),
    next: next.map(toQueueItem),
  };
}

export async function getActiveRevisionSession(userId: string) {
  return db.revisionSession.findFirst({
    where: { userId, endedAt: null },
    orderBy: { startedAt: "desc" },
    include: {
      entries: {
        orderBy: { revisedAt: "desc" },
        include: { ayah: { select: { surahId: true, numberInSurah: true, globalAyahNumber: true } } },
      },
    },
  });
}

export async function listRevisionSessions(userId: string, limit = 20) {
  const sessions = await db.revisionSession.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take: limit,
    include: { entries: { select: { recallQuality: true, mistakeCount: true } } },
  });

  return sessions.map((session) => {
    const good = session.entries.filter((e) => e.recallQuality === "PERFECT").length;
    const hesitant = session.entries.filter((e) => e.recallQuality === "MINOR_MISTAKE").length;
    const poor = session.entries.filter((e) =>
      e.recallQuality === "MAJOR_MISTAKE" || e.recallQuality === "COULD_NOT_RECALL"
    ).length;
    const mistakes = session.entries.reduce((sum, e) => sum + e.mistakeCount, 0);
    const durationMinutes = session.endedAt
      ? Math.max(0, Math.round((session.endedAt.getTime() - session.startedAt.getTime()) / 60000))
      : null;
    return {
      id: session.id,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationMinutes,
      status: session.endedAt ? ("completed" as const) : ("interrupted" as const),
      entryCount: session.entries.length,
      good,
      hesitant,
      poor,
      mistakes,
    };
  });
}

export async function getRevisionHistory(userId: string, limit = 50) {
  const entries = await db.revisionEntry.findMany({
    where: { userId },
    orderBy: { revisedAt: "desc" },
    take: limit,
    include: {
      ayah: { select: { surahId: true, numberInSurah: true, globalAyahNumber: true } },
    },
  });
  return entries.map((entry) => ({
    id: entry.id,
    ayahId: entry.ayahId,
    surahId: entry.ayah.surahId,
    numberInSurah: entry.ayah.numberInSurah,
    globalAyahNumber: entry.ayah.globalAyahNumber,
    recallQuality: entry.recallQuality as RecallQuality,
    confidence: entry.confidence,
    recalledWithoutLooking: entry.recalledWithoutLooking,
    mistakeCount: entry.mistakeCount,
    revisedAt: entry.revisedAt,
    sessionId: entry.sessionId,
  }));
}

export async function getNotesForAyah(userId: string, ayahId: string) {
  return db.note.findMany({
    where: { userId, ayahId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, body: true, createdAt: true, updatedAt: true },
  });
}

export async function getAyahById(ayahId: string) {
  if (!ayahId) return null;
  return db.ayah.findUnique({
    where: { id: ayahId },
    select: {
      id: true,
      surahId: true,
      numberInSurah: true,
      globalAyahNumber: true,
      textUthmani: true,
      surah: { select: { nameTransliterated: true, nameArabic: true, totalAyahs: true } },
    },
  });
}

export async function listNotes(userId: string, limit = 50) {
  return db.note.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: {
      ayah: {
        select: {
          surahId: true,
          numberInSurah: true,
          globalAyahNumber: true,
          surah: { select: { nameTransliterated: true } },
        },
      },
    },
  });
}

export async function listMistakes(userId: string, limit = 50) {
  return db.mistake.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      ayah: {
        select: {
          surahId: true,
          numberInSurah: true,
          globalAyahNumber: true,
          surah: { select: { nameTransliterated: true } },
        },
      },
    },
  });
}

/** Streak summary for the dashboard, derived from stored streak + last entry. */
export async function getStreakSummary(userId: string) {
  const [streak, lastActivity] = await Promise.all([
    db.revisionStreak.findUnique({ where: { userId } }),
    db.revisionEntry.findFirst({
      where: { userId },
      orderBy: { revisedAt: "desc" },
      select: { revisedAt: true },
    }),
  ]);

  const today = toLocalDayKey(new Date());
  const lastDay = lastActivity ? toLocalDayKey(lastActivity.revisedAt) : null;

  return {
    currentStreak: streak?.currentStreak ?? 0,
    longestStreak: streak?.longestStreak ?? 0,
    lastActiveDay: lastActivity?.revisedAt ?? null,
    activeToday: lastDay === today,
    activeYesterday: lastDay !== null && lastDay === previousLocalDayKey(today),
  };
}

export type RevisionQueueItem = Awaited<ReturnType<typeof getRevisionQueue>>[number];
export type MemorizationQueueItem =
  | Awaited<ReturnType<typeof getMemorizationQueue>>["learning"][number]
  | Awaited<ReturnType<typeof getMemorizationQueue>>["next"][number];
