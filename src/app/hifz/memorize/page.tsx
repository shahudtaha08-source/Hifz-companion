import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import { getAyahById, getMemorizationQueue } from "@/services/hifzWorkflowService";
import { MemorizeQueue } from "@/components/hifz/MemorizeQueue";

export const metadata = { title: "Memorization · Tilawa" };
export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ ayah?: string | string[] }>;
};

export default async function MemorizePage({ searchParams }: PageProps) {
  const userId = await getCurrentUserId();
  const params = await searchParams;
  const requestedId = typeof params.ayah === "string" ? params.ayah : undefined;

  const [{ learning, next }, requestedAyah] = await Promise.all([
    getMemorizationQueue(userId, 25),
    requestedId ? getAyahById(requestedId) : Promise.resolve(null),
  ]);

  if (requestedAyah) {
    const alreadyPresent = [...learning, ...next].some(
      (item) => item.ayahId === requestedAyah.id
    );

    if (!alreadyPresent) {
      next.unshift({
        ayahId: requestedAyah.id,
        surahId: requestedAyah.surahId,
        numberInSurah: requestedAyah.numberInSurah,
        globalAyahNumber: requestedAyah.globalAyahNumber,
        surahName: requestedAyah.surah.nameTransliterated,
        arabicPreview: requestedAyah.textUthmani.slice(0, 90),
      });
    }
  }

  return (
    <div className="mx-auto max-w-reader px-4 py-10">
      <nav className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <Link href="/hifz" className="text-rosewood underline underline-offset-2 dark:text-blush">
          ← Hifz
        </Link>
        <Link href="/hifz/revision" className="text-rosewood underline underline-offset-2 dark:text-blush">
          Revision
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
          Memorization
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-light/65 dark:text-ink-dark/65">
          Continue your learning queue or choose the next Ayah to begin memorizing.
        </p>
      </header>

      {requestedId && !requestedAyah && (
        <p role="status" className="mb-4 text-sm text-rosewood dark:text-blush">
          The requested Ayah could not be found. Your regular memorization queue is shown.
        </p>
      )}

      <MemorizeQueue learning={learning} next={next} />
    </div>
  );
}
