import type { PrismaClient } from "@prisma/client";
import {
  toLocalDayKey,
  utcDateForLocalDayKey,
  previousLocalDayKey,
} from "@/features/hifz-tracking/hifzTypes";

/** Accepts either the Prisma client or a transaction client. */
type StreakDb = Pick<PrismaClient, "revisionStreak">;

/**
 * Add revision activity for one local calendar day. At most one increment per
 * day, so repeated revisions on the same day can never inflate the streak.
 * A missed day restarts the current streak; longest streak never decreases.
 */
export async function applyRevisionStreakForDay(
  db: StreakDb,
  userId: string,
  activityDate: Date
): Promise<{ currentStreak: number; longestStreak: number; lastActiveDay: string; counted: boolean }> {
  const dayKey = toLocalDayKey(activityDate);
  const dayDate = utcDateForLocalDayKey(dayKey);
  const existing = await db.revisionStreak.findUnique({ where: { userId } });

  if (!existing) {
    await db.revisionStreak.create({
      data: { userId, currentStreak: 1, longestStreak: 1, lastActiveDay: dayDate },
    });
    return { currentStreak: 1, longestStreak: 1, lastActiveDay: dayKey, counted: true };
  }

  // Stored as UTC midnight of a local day key — read it back in UTC so the
  // day never shifts for users behind/ahead of UTC.
  const lastKey = existing.lastActiveDay
    ? existing.lastActiveDay.toISOString().slice(0, 10)
    : null;
  if (lastKey === dayKey) {
    return {
      currentStreak: existing.currentStreak,
      longestStreak: existing.longestStreak,
      lastActiveDay: dayKey,
      counted: false,
    };
  }

  const currentStreak = lastKey === previousLocalDayKey(dayKey) ? existing.currentStreak + 1 : 1;
  const longestStreak = Math.max(existing.longestStreak, currentStreak);

  await db.revisionStreak.update({
    where: { userId },
    data: { currentStreak, longestStreak, lastActiveDay: dayDate },
  });

  return { currentStreak, longestStreak, lastActiveDay: dayKey, counted: true };
}
