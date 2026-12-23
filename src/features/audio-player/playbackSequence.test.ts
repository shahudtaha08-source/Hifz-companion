import assert from "node:assert/strict";
import test from "node:test";
import { buildCustomPlaybackSequence, buildPlaybackSequence, type OrderedAyahRef } from "./playbackSequence";

const refs: OrderedAyahRef[] = [
  { surahId: 1, numberInSurah: 6, juz: 1 },
  { surahId: 1, numberInSurah: 7, juz: 1 },
  { surahId: 2, numberInSurah: 1, juz: 1 },
  { surahId: 2, numberInSurah: 2, juz: 1 },
  { surahId: 2, numberInSurah: 3, juz: 2 },
  { surahId: 2, numberInSurah: 4, juz: 2 },
  { surahId: 3, numberInSurah: 1, juz: 2 },
];

test("Surah endpoint stops at the selected Surah end", () => {
  assert.deepEqual(buildPlaybackSequence(refs, 0, "surah"), [
    { surahId: 1, numberInSurah: 6 },
    { surahId: 1, numberInSurah: 7 },
  ]);
});

test("Quran-wide sequence crosses Surah boundaries", () => {
  assert.deepEqual(buildPlaybackSequence(refs, 1, "quran"), refs.slice(1).map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })));
});

test("Juz endpoint crosses Surah boundary but stops at next Juz", () => {
  assert.deepEqual(buildPlaybackSequence(refs, 1, "juz"), [
    { surahId: 1, numberInSurah: 7 },
    { surahId: 2, numberInSurah: 1 },
    { surahId: 2, numberInSurah: 2 },
  ]);
});

test("custom endpoint is inclusive and can cross Surah boundaries", () => {
  assert.deepEqual(buildCustomPlaybackSequence(refs, 1, 2, 3), [
    { surahId: 1, numberInSurah: 7 },
    { surahId: 2, numberInSurah: 1 },
    { surahId: 2, numberInSurah: 2 },
    { surahId: 2, numberInSurah: 3 },
  ]);
});

test("custom endpoint rejects unknown or earlier ayahs", () => {
  assert.equal(buildCustomPlaybackSequence(refs, 2, 1, 7), null);
  assert.equal(buildCustomPlaybackSequence(refs, 2, 114, 6), null);
  assert.equal(buildCustomPlaybackSequence(refs, 2, 2, 0), null);
});

test("invalid starting indexes produce no sequence", () => {
  assert.deepEqual(buildPlaybackSequence(refs, -1, "quran"), []);
  assert.deepEqual(buildPlaybackSequence(refs, refs.length, "quran"), []);
  assert.deepEqual(buildPlaybackSequence(refs, 1.5, "quran"), []);
  assert.equal(buildCustomPlaybackSequence(refs, -1, 2, 3), null);
});
