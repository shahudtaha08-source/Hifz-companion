"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteAyahNoteAction, saveAyahNoteAction } from "@/features/hifz-tracking/actions";

export interface NoteItem {
  id: string;
  body: string;
  updatedAt: Date | string;
}

export function NoteEditor({
  ayahId,
  notes,
  ayahLabel,
}: {
  ayahId: string;
  notes: NoteItem[];
  ayahLabel?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "min-h-11 w-full rounded-xl border border-rosewood/15 bg-white/55 px-3 py-2 text-sm text-ink-light outline-none focus:border-rosewood focus-visible:ring-2 focus-visible:ring-rosewood/30 dark:border-blush/15 dark:bg-white/[0.04] dark:text-ink-dark";
  const buttonClass =
    "inline-flex min-h-11 items-center rounded-full border border-rosewood/15 bg-white/50 px-4 text-xs font-medium text-rosewood transition hover:bg-champagne/45 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08]";
  const primaryClass =
    "inline-flex min-h-11 items-center rounded-full bg-rosewood px-4 text-xs font-semibold text-white transition hover:bg-[#80574f] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood";

  function save() {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveAyahNoteAction({ ayahId, noteId: editingId, body });
      if (result.ok) {
        setBody("");
        setEditingId(null);
        setMessage(editingId ? "Note updated." : "Note saved.");
        router.refresh();
      } else {
        setError(result.error ?? "Could not save the note.");
      }
    });
  }

  function remove(noteId: string) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await deleteAyahNoteAction(noteId);
      if (result.ok) {
        setMessage("Note deleted.");
        if (editingId === noteId) {
          setEditingId(null);
          setBody("");
        }
        router.refresh();
      } else {
        setError(result.error ?? "Could not delete the note.");
      }
    });
  }

  return (
    <section className="rounded-2xl border border-rosewood/12 bg-white/45 p-4 dark:border-blush/10 dark:bg-white/[0.03]">
      <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
        Note for this ayah
      </h2>
      {ayahLabel && <p className="mt-1 text-xs text-ink-light/60 dark:text-ink-dark/60">{ayahLabel}</p>}

      <div className="mt-3 space-y-2">
        <label htmlFor={`note-body-${ayahId}`} className="sr-only">Note text</label>
        <textarea
          id={`note-body-${ayahId}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="Write a personal note about this ayah…"
          className={inputClass}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={save} disabled={isPending} className={primaryClass}>
            {isPending ? "Saving…" : editingId ? "Update note" : "Save note"}
          </button>
          {editingId && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => { setEditingId(null); setBody(""); }}
              className={buttonClass}
            >
              Cancel edit
            </button>
          )}
        </div>
        {message && <p role="status" className="text-xs text-rosewood dark:text-blush">{message}</p>}
        {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      </div>

      <div className="mt-4 border-t border-rosewood/10 pt-3 dark:border-blush/10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">
          Your notes ({notes.length})
        </p>
        {notes.length === 0 ? (
          <p className="mt-2 text-xs text-ink-light/55 dark:text-ink-dark/55">No notes saved for this ayah yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {notes.map((note) => (
              <li key={note.id} className="rounded-xl border border-rosewood/10 bg-white/40 p-3 dark:border-blush/10 dark:bg-white/[0.03]">
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-light dark:text-ink-dark">{note.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">
                    Updated {new Date(note.updatedAt).toISOString().slice(0, 10)}
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => { setEditingId(note.id); setBody(note.body); }}
                    className="text-[11px] text-rosewood underline underline-offset-2 dark:text-blush"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => remove(note.id)}
                    className="text-[11px] text-red-600 underline underline-offset-2 dark:text-red-400"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
