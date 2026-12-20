import { notFound } from "next/navigation";
import { getSurahWithAyahs, listSurahs } from "@/services/quranService";
import { getCurrentUserId } from "@/lib/auth";
import { getStatusMapForAyahs } from "@/services/hifzProgressService";
import { getTranslations } from "@/services/translationService";
import { ReaderView } from "@/features/quran-reader/ReaderView";
import type { AyahTranslations } from "@/components/quran/AyahToolsPanel";

export default async function SurahReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ surahId: string }>;
  searchParams: Promise<{ ayah?: string; juz?: string }>;
}) {
  const [{ surahId: surahIdParam }, query] = await Promise.all([params, searchParams]);
  const surahId = Number(surahIdParam);
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    notFound();
  }

  const ayahs = await getSurahWithAyahs(surahId);
  if (ayahs.length === 0) {
    notFound();
  }

  const ayahIds = ayahs.map((a) => a.id);
  const userId = await getCurrentUserId();
  const [statusByAyahId, enTranslations, urTranslations, surahs] = await Promise.all([
    getStatusMapForAyahs(userId, ayahIds),
    getTranslations(ayahIds, "en"),
    getTranslations(ayahIds, "ur"),
    listSurahs(),
  ]);

  const translationsByAyahId: Record<string, AyahTranslations> = {};
  for (const id of ayahIds) {
    translationsByAyahId[id] = { en: enTranslations[id] ?? null, ur: urTranslations[id] ?? null };
  }

  const selectedAyah = ayahs.find((a) => String(a.numberInSurah) === query.ayah);
  const initialSelectedAyahId = selectedAyah?.id ?? null;
  const requestedJuz = Number(query.juz);
  const initialJuzNumber =
    selectedAyah && Number.isInteger(requestedJuz) && requestedJuz >= 1 && requestedJuz <= 30 && selectedAyah.juz === requestedJuz
      ? requestedJuz
      : null;

  return (
    <ReaderView
      ayahs={ayahs}
      surahs={surahs}
      statusByAyahId={statusByAyahId}
      translationsByAyahId={translationsByAyahId}
      initialSelectedAyahId={initialSelectedAyahId}
      initialJuzNumber={initialJuzNumber}
    />
  );
}
