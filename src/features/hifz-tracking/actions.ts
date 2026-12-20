"use server";

import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import type { HifzStatus } from "@/types/quran";
import {
  type HifzActionResult,
  type RecordRevisionInput,
  isMistakeType,
  isRecallQuality,
  isSettableHifzStatus,
  normalizeNoteBody,
  statusAfterRecall,
} from "@/features/hifz-tracking/hifzTypes";
import { applyRevisionStreakForDay } from "@/services/streakService";

type RevisionTransaction = Prisma.TransactionClient;

async function lockRevisionUser(tx: RevisionTransaction, userId: string) {
  const affected = await tx.$executeRaw`
    UPDATE "User" SET "id" = "id" WHERE "id" = ${userId}
  `;
  if (affected !== 1) throw new Error("Revision owner not found.");
}

async function lockOpenRevisionSession(
  tx: RevisionTransaction,
  sessionId: string,
  userId: string
) {
  const affected = await tx.$executeRaw`
    UPDATE "RevisionSession"
    SET "endedAt" = "endedAt"
    WHERE "id" = ${sessionId}
      AND "userId" = ${userId}
      AND "endedAt" IS NULL
  `;
  return affected === 1;
}

export interface SetAyahStatusResult {
  ok: boolean;
  status: HifzStatus | "NOT_STARTED";
  error?: string;
}

/**
 * Set (or clear, via "NOT_STARTED") the current user's Hifz status for one
 * ayah. Upsert-based, so calling this repeatedly with the same status is a
 * safe no-op rather than an error or a duplicate row. The reset path deletes
 * the row rather than persisting NOT_STARTED (see hifzProgressService).
 *
 * The underlying Ayah/Surah/Quran-text rows are never touched — this only
 * ever writes to AyahStatus, which belongs to the user<->ayah relationship.
 */
export async function setAyahStatus(
  ayahId: string,
  status: HifzStatus | "NOT_STARTED"
): Promise<SetAyahStatusResult> {
  try {
    if (!ayahId || typeof ayahId !== "string") {
      return { ok: false, status, error: "Missing ayah." };
    }

    const ayah = await db.ayah.findUnique({ where: { id: ayahId }, select: { id: true } });
    if (!ayah) {
      return { ok: false, status, error: "That ayah could not be found." };
    }

    const userId = await getCurrentUserId();

    if (status === "NOT_STARTED") {
      await db.ayahStatus.deleteMany({ where: { userId, ayahId } });
      return { ok: true, status: "NOT_STARTED" };
    }

    if (!isSettableHifzStatus(status)) {
      return { ok: false, status, error: "Not a valid Hifz status." };
    }

    await db.ayahStatus.upsert({
      where: { userId_ayahId: { userId, ayahId } },
      create: { userId, ayahId, status },
      update: { status },
    });

    return { ok: true, status };
  } catch (err) {
    console.error("setAyahStatus failed:", err);
    return { ok: false, status, error: "Unable to save that right now. Please try again." };
  }
}

async function findAyah(ayahId: string) {
  if (!ayahId || typeof ayahId !== "string") return null;
  return db.ayah.findUnique({
    where: { id: ayahId },
    select: { id: true, surahId: true, numberInSurah: true, globalAyahNumber: true },
  });
}

/** Resolve a surah:ayah reference to an id (Quran reference data is read-only). */
export async function findAyahByReferenceAction(
  surahId: number,
  numberInSurah: number
): Promise<HifzActionResult<{ ayahId: string }>> {
  try {
    if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
      return { ok: false, error: "Enter a surah number between 1 and 114." };
    }
    if (!Number.isInteger(numberInSurah) || numberInSurah < 1) {
      return { ok: false, error: "Enter an ayah number of 1 or more." };
    }
    const ayah = await db.ayah.findUnique({
      where: { surahId_numberInSurah: { surahId, numberInSurah } },
      select: { id: true },
    });
    if (!ayah) return { ok: false, error: "That ayah could not be found." };
    return { ok: true, ayahId: ayah.id };
  } catch (error) {
    console.error("findAyahByReferenceAction failed:", error);
    return { ok: false, error: "Could not look up that ayah." };
  }
}

/**
 * Start a revision session, or return the existing open one so resuming
 * never creates a duplicate session. An unfinished session is treated as
 * interrupted by the UI, not silently overwritten.
 */
export async function startRevisionSessionAction(): Promise<HifzActionResult<{ sessionId: string }>> {
  try {
    const userId = await getCurrentUserId();
    const sessionId = await db.$transaction(async (tx) => {
      // Serialize the active-session check and create on the owner's row.
      await lockRevisionUser(tx, userId);
      const active = await tx.revisionSession.findFirst({
        where: { userId, endedAt: null },
        orderBy: { startedAt: "desc" },
        select: { id: true },
      });
      if (active) return active.id;

      const session = await tx.revisionSession.create({
        data: { userId },
        select: { id: true },
      });
      return session.id;
    });
    return { ok: true, sessionId };
  } catch (error) {
    console.error("startRevisionSessionAction failed:", error);
    return { ok: false, error: "Could not start a revision session." };
  }
}

export async function completeRevisionSessionAction(
  sessionId: string
): Promise<HifzActionResult<{ sessionId: string }>> {
  try {
    if (!sessionId) return { ok: false, error: "Missing session." };
    const userId = await getCurrentUserId();
    return await db.$transaction(async (tx) => {
      const completed = await tx.revisionSession.updateMany({
        where: { id: sessionId, userId, endedAt: null },
        data: { endedAt: new Date() },
      });
      if (completed.count === 1) return { ok: true, sessionId };

      const existing = await tx.revisionSession.findFirst({
        where: { id: sessionId, userId },
        select: { id: true },
      });
      return existing
        ? { ok: true, sessionId: existing.id }
        : { ok: false, error: "Session not found." };
    });
  } catch (error) {
    console.error("completeRevisionSessionAction failed:", error);
    return { ok: false, error: "Could not complete the session." };
  }
}

/**
 * Record one ayah revision inside the active session. Validation, ownership
 * checks and all related writes (entry, optional mistake, optional note,
 * status update, streak) happen together so a partial record is impossible.
 */
export async function recordRevisionEntryAction(
  input: RecordRevisionInput
): Promise<HifzActionResult<{ entryId: string; sessionId: string; suggestedStatus: HifzStatus }>> {
  try {
    const { ayahId, recallQuality } = input;
    if (!ayahId || typeof ayahId !== "string") return { ok: false, error: "Missing ayah." };
    if (!isRecallQuality(recallQuality)) return { ok: false, error: "Invalid recall quality." };
    if (input.mistakeType && !isMistakeType(input.mistakeType)) {
      return { ok: false, error: "Invalid mistake type." };
    }

    const confidence = Number.isInteger(input.confidence) ? Number(input.confidence) : 3;
    if (confidence < 1 || confidence > 5) {
      return { ok: false, error: "Confidence must be between 1 and 5." };
    }

    const ayah = await findAyah(ayahId);
    if (!ayah) return { ok: false, error: "Ayah not found." };

    const userId = await getCurrentUserId();
    const suggestedStatus = statusAfterRecall(recallQuality);
    const noteBody = normalizeNoteBody(input.note);
    const mistakeNote = normalizeNoteBody(input.mistakeNote);
    const mistakeCount =
      Number.isInteger(input.mistakeCount) && Number(input.mistakeCount) >= 0
        ? Number(input.mistakeCount)
        : input.mistakeType
          ? 1
          : 0;

    const result = await db.$transaction(async (tx) => {
      let sessionId = input.sessionId ?? null;
      if (!sessionId) {
        await lockRevisionUser(tx, userId);
        const active = await tx.revisionSession.findFirst({
          where: { userId, endedAt: null },
          orderBy: { startedAt: "desc" },
          select: { id: true },
        });
        if (active) {
          sessionId = active.id;
        } else {
          const created = await tx.revisionSession.create({
            data: { userId },
            select: { id: true },
          });
          sessionId = created.id;
        }
      }

      const sessionIsOpen = await lockOpenRevisionSession(tx, sessionId, userId);
      if (!sessionIsOpen) {
        const ownedSession = await tx.revisionSession.findFirst({
          where: { id: sessionId, userId },
          select: { id: true },
        });
        return {
          ok: false as const,
          error: ownedSession
            ? "This revision session is already completed."
            : "Revision session not found.",
        };
      }

      const entry = await tx.revisionEntry.create({
        data: {
          sessionId,
          userId,
          ayahId,
          recallQuality,
          confidence,
          recalledWithoutLooking: Boolean(input.recalledWithoutLooking),
          mistakeCount,
        },
        select: { id: true, revisedAt: true },
      });

      if (input.mistakeType) {
        await tx.mistake.create({
          data: { userId, ayahId, type: input.mistakeType, note: mistakeNote },
        });
      }

      if (noteBody) {
        await tx.note.create({ data: { userId, ayahId, body: noteBody } });
      }

      if (input.applySuggestedStatus !== false) {
        await tx.ayahStatus.upsert({
          where: { userId_ayahId: { userId, ayahId } },
          create: { userId, ayahId, status: suggestedStatus },
          update: { status: suggestedStatus },
        });
      }

      // Counted at most once per local day; duplicate same-day activity is safe.
      await applyRevisionStreakForDay(tx, userId, entry.revisedAt);
      return { ok: true as const, entryId: entry.id, sessionId };
    });

    if (!result.ok) return result;
    return {
      ok: true,
      entryId: result.entryId,
      sessionId: result.sessionId,
      suggestedStatus,
    };
  } catch (error) {
    console.error("recordRevisionEntryAction failed:", error);
    return { ok: false, error: "Could not save the revision entry." };
  }
}

export async function saveAyahNoteAction(input: {
  ayahId: string;
  noteId?: string | null;
  body: string;
}): Promise<HifzActionResult<{ noteId: string }>> {
  try {
    const body = normalizeNoteBody(input.body);
    if (!input.ayahId || typeof input.ayahId !== "string") {
      return { ok: false, error: "Missing ayah." };
    }
    if (!body) return { ok: false, error: "Note cannot be empty." };

    const ayah = await findAyah(input.ayahId);
    if (!ayah) return { ok: false, error: "Ayah not found." };

    const userId = await getCurrentUserId();

    if (input.noteId) {
      const existing = await db.note.findFirst({
        where: { id: input.noteId, userId, ayahId: input.ayahId },
        select: { id: true },
      });
      if (!existing) return { ok: false, error: "Note not found." };
      const updated = await db.note.update({
        where: { id: existing.id },
        data: { body },
        select: { id: true },
      });
      return { ok: true, noteId: updated.id };
    }

    const created = await db.note.create({
      data: { userId, ayahId: input.ayahId, body },
      select: { id: true },
    });
    return { ok: true, noteId: created.id };
  } catch (error) {
    console.error("saveAyahNoteAction failed:", error);
    return { ok: false, error: "Could not save the note." };
  }
}

export async function deleteAyahNoteAction(
  noteId: string
): Promise<HifzActionResult<{ noteId: string }>> {
  try {
    if (!noteId) return { ok: false, error: "Missing note." };
    const userId = await getCurrentUserId();
    const existing = await db.note.findFirst({ where: { id: noteId, userId }, select: { id: true } });
    if (!existing) return { ok: false, error: "Note not found." };
    await db.note.delete({ where: { id: existing.id } });
    return { ok: true, noteId };
  } catch (error) {
    console.error("deleteAyahNoteAction failed:", error);
    return { ok: false, error: "Could not delete the note." };
  }
}

/** "Resolve" means the mistake has been acknowledged and removed from the list. */
export async function resolveMistakeAction(
  mistakeId: string
): Promise<HifzActionResult<{ mistakeId: string }>> {
  try {
    if (!mistakeId) return { ok: false, error: "Missing mistake." };
    const userId = await getCurrentUserId();
    const existing = await db.mistake.findFirst({
      where: { id: mistakeId, userId },
      select: { id: true },
    });
    if (!existing) return { ok: false, error: "Mistake not found." };
    await db.mistake.delete({ where: { id: existing.id } });
    return { ok: true, mistakeId };
  } catch (error) {
    console.error("resolveMistakeAction failed:", error);
    return { ok: false, error: "Could not update the mistake." };
  }
}
