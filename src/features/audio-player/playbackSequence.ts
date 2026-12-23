import type { AyahRef } from "@/types/audio";

export interface OrderedAyahRef extends AyahRef {
  juz: number;
}

export type PlaybackEndpoint = "surah" | "juz" | "quran";

/** Build a forward-only playback sequence from a selected global Quran index. */
export function buildPlaybackSequence(
  refs: readonly OrderedAyahRef[],
  startIndex: number,
  endpoint: PlaybackEndpoint
): AyahRef[] {
  if (!Number.isInteger(startIndex) || startIndex < 0 || startIndex >= refs.length) return [];

  const selected = refs[startIndex]!;
  const remaining = refs.slice(startIndex);
  const bounded = endpoint === "surah"
    ? remaining.filter((ayah) => ayah.surahId === selected.surahId)
    : endpoint === "juz"
      ? remaining.filter((ayah) => ayah.juz === selected.juz)
      : remaining;

  return bounded.map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah }));
}

/** Build a forward-only custom range, inclusive of both selected ayahs. */
export function buildCustomPlaybackSequence(
  refs: readonly OrderedAyahRef[],
  startIndex: number,
  endSurahId: number,
  endAyahNumber: number
): AyahRef[] | null {
  if (!Number.isInteger(startIndex) || startIndex < 0 || startIndex >= refs.length) return null;
  if (!Number.isInteger(endSurahId) || !Number.isInteger(endAyahNumber)) return null;

  const endIndex = refs.findIndex(
    (ayah) => ayah.surahId === endSurahId && ayah.numberInSurah === endAyahNumber
  );
  if (endIndex < startIndex) return null;

  return refs.slice(startIndex, endIndex + 1).map(
    ({ surahId, numberInSurah }) => ({ surahId, numberInSurah })
  );
}
