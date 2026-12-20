import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import {
  getAyahById,
  getNotesForAyah,
  listNotes,
} from "@/services/hifzWorkflowService";
import { NoteEditor } from "@/components/hifz/NoteEditor";
import { AyahPicker } from "@/components/hifz/AyahPicker";

export const metadata = { title: "Notes · Tilawa" };
export const dynamic = "force-dynamic";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ ayah?: string }>;
}) {
  const { ayah: ayahId } = await searchParams;
  const userId = await getCurrentUserId();

  const [allNotes, selectedAyah, selectedNotes] = await Promise.all([
    listNotes(userId, 100),
    ayahId ? getAyahById(ayahId) : Promise.resolve(null),
    ayahId ? getNotesForAyah(userId, ayahId) : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-reader px-4 py-10">
      <nav className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <Link href="/hifz" className="text-rosewood underline underline-offset-2 dark:text-blush">← My Hifz</Link>
        <Link href="/hifz/revision" className="text-rosewood underline underline-offset-2 dark:text-blush">Revision</Link>
        <Link href="/hifz/memorize" className="text-rosewood underline underline-offset-2 dark:text-blush">Memorization</Link>
      </nav>

      <h1 className="text-lg font-medium text-brand-800 dark:text-brand-200">Ayah notes</h1>
      <p className="mt-1 text-sm text-ink-light/60 dark:text-ink-dark/60">
        Private notes you attach to individual ayahs. Only your account can see them.
      </p>

      <div className="mt-5">
        <AyahPicker />
      </div>

      {ayahId && (
        <div className="mt-5">
          {selectedAyah ? (
            <NoteEditor
              ayahId={selectedAyah.id}
              ayahLabel={`${selectedAyah.surah.nameTransliterated} ${selectedAyah.surahId}:${selectedAyah.numberInSurah}`}
              notes={selectedNotes.map((note) => ({
                id: note.id,
                body: note.body,
                updatedAt: note.updatedAt,
              }))}
            />
          ) : (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              That ayah could not be found. Choose one above or open Notes from the reader.
            </div>
          )}
        </div>
      )}

      {!ayahId && (
        <p className="mt-5 rounded-2xl border border-dashed border-rosewood/20 bg-champagne/20 p-4 text-xs leading-5 text-ink-light/60 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark/60">
          Choose an ayah above to write a note. All of your saved notes are listed below.
        </p>
      )}

      <section className="mt-8">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
          All notes ({allNotes.length})
        </h2>
        {allNotes.length === 0 ? (
          <p className="mt-2 text-xs text-ink-light/55 dark:text-ink-dark/55">No notes saved yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {allNotes.map((note) => (
              <li key={note.id} className="rounded-xl border border-rosewood/10 bg-white/40 p-3 dark:border-blush/10 dark:bg-white/[0.03]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/hifz/notes?ayah=${note.ayahId}`}
                    className="text-xs font-semibold text-rosewood underline underline-offset-2 dark:text-blush"
                  >
                    {note.ayah.surah.nameTransliterated} {note.ayah.surahId}:{note.ayah.numberInSurah}
                  </Link>
                  <span className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">
                    {note.updatedAt.toISOString().slice(0, 10)}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-ink-light/75 dark:text-ink-dark/75">
                  {note.body.length > 240 ? `${note.body.slice(0, 240)}…` : note.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
