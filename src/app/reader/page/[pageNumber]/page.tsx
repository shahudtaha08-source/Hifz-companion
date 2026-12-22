import { notFound } from "next/navigation";
import { getAllAyahPlaybackRefs, getAyahsByPage, listSurahs } from "@/services/quranService";
import { getCurrentUserId } from "@/lib/auth";
import { getStatusMapForAyahs } from "@/services/hifzProgressService";
import { getTranslations } from "@/services/translationService";
import { ReaderView } from "@/features/quran-reader/ReaderView";
import type { AyahTranslations } from "@/components/quran/AyahToolsPanel";

export default async function MushafPageReader({ params }: { params: { pageNumber: string } }) {
  const pageNumber = Number(params.pageNumber);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) notFound();

  const ayahs = await getAyahsByPage(pageNumber);
  if (ayahs.length === 0) notFound();

  const ayahIds = ayahs.map((ayah) => ayah.id);
  const userId = await getCurrentUserId();
  const [statusByAyahId, enTranslations, urTranslations, surahs, allAyahRefs] = await Promise.all([
    getStatusMapForAyahs(userId, ayahIds),
    getTranslations(ayahIds, "en"),
    getTranslations(ayahIds, "ur"),
    listSurahs(),
    getAllAyahPlaybackRefs(),
  ]);

  const translationsByAyahId: Record<string, AyahTranslations> = {};
  for (const id of ayahIds) {
    translationsByAyahId[id] = { en: enTranslations[id] ?? null, ur: urTranslations[id] ?? null };
  }

  return (
    <ReaderView
      ayahs={ayahs}
      surahs={surahs}
      allAyahRefs={allAyahRefs}
      statusByAyahId={statusByAyahId}
      translationsByAyahId={translationsByAyahId}
      initialPageNumber={pageNumber}
    />
  );
}
