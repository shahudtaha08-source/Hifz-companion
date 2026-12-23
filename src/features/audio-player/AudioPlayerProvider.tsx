"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_RECITER_ID, DEFAULT_URDU_TRANSLATION_RECITER_ID, RECITERS, getAyahAudioUrls, getReciterById } from "@/services/quranAudioService";
import { loadSavedReciterId, saveReciterId } from "@/lib/reciterPreference";
import type { AyahRef, AudioSegmentKind, PlaybackMode, PlaybackSegment, PlaybackStatus, RepeatProgress } from "@/types/audio";
import { resolvePauseEventStatus } from "@/features/audio-player/mediaPauseState";

function ayahKey(surahId: number, numberInSurah: number) { return `${surahId}:${numberInSurah}`; }
interface QueueState { items: PlaybackSegment[]; index: number; mode: PlaybackMode; unitLength: number; repeatTotal: number; }
interface AudioPlayerContextValue {
  reciterId: string; translationReciterId: string; reciters: typeof RECITERS;
  setReciterId: (id: string) => void; setTranslationReciterId: (id: string) => void;
  playingKey: string | null; currentAyahRef: AyahRef | null; currentSegmentKind: AudioSegmentKind | null;
  status: PlaybackStatus; errorMessage: string | null;
  play: (surahId: number, numberInSurah: number) => void;
  playAyahRepeated: (ayah: AyahRef, repeatCount: number) => void;
  playFromRepeated: (surahAyahs: AyahRef[], startIndex: number, repeatCount: number) => void;
  playSurahRepeated: (surahAyahs: AyahRef[], repeatCount: number) => void;
  playSequence: (ayahs: AyahRef[], repeatCount: number, mode: PlaybackMode) => void;
  playArabicThenUrdu: (surahAyahs: AyahRef[], startIndex: number, repeatCount: number) => void;
  pause: () => void; resume: () => void; stop: () => void; repeatCurrent: () => void;
  isCurrent: (surahId: number, numberInSurah: number) => boolean; repeatProgress: RepeatProgress | null;
}
const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<QueueState | null>(null);
  const reciterIdRef = useRef(DEFAULT_RECITER_ID);
  const translationReciterIdRef = useRef(DEFAULT_URDU_TRANSLATION_RECITER_ID);
  const playTokenRef = useRef(0);
  const candidateUrlsRef = useRef<string[]>([]);
  const candidateIndexRef = useRef(0);
  const sourceRetryRef = useRef(0);
  const expectedAudioUrlRef = useRef<string | null>(null);
  const userPauseRequestedRef = useRef(false);
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reciterId, setReciterIdState] = useState(DEFAULT_RECITER_ID);
  const [translationReciterId, setTranslationReciterIdState] = useState(DEFAULT_URDU_TRANSLATION_RECITER_ID);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [currentSegmentKind, setCurrentSegmentKind] = useState<AudioSegmentKind | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [repeatProgress, setRepeatProgress] = useState<RepeatProgress | null>(null);
  reciterIdRef.current = reciterId; translationReciterIdRef.current = translationReciterId;

  const currentAyahRef = useMemo<AyahRef | null>(() => {
    if (!playingKey) return null;
    const [surahId, numberInSurah] = playingKey.split(":").map(Number);
    return surahId && numberInSurah ? { surahId, numberInSurah } : null;
  }, [playingKey]);

  const computeProgress = useCallback((queue: QueueState): RepeatProgress | null => {
    if (queue.repeatTotal <= 1 && queue.items.length <= 1) return null;
    if (queue.unitLength <= 1) return { mode: queue.mode, current: queue.index + 1, total: queue.repeatTotal };
    return { mode: queue.mode, current: Math.floor(queue.index / queue.unitLength) + 1, total: queue.repeatTotal };
  }, []);

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const loadAndPlaySegment = useCallback((segment: PlaybackSegment) => {
    clearStallTimer();
    const audio = audioRef.current; if (!audio) return;
    const myToken = ++playTokenRef.current;
    const urls = getAyahAudioUrls(segment.reciterId, segment.surahId, segment.numberInSurah);
    if (!urls.length) {
      if (playTokenRef.current !== myToken) return;
      setPlayingKey(ayahKey(segment.surahId, segment.numberInSurah)); setCurrentSegmentKind(segment.kind);
      setStatus("error"); setErrorMessage(`Audio isn't available for ${getReciterById(segment.reciterId)?.displayName ?? "this voice"} yet.`);
      queueRef.current = null; setRepeatProgress(null); return;
    }
    // A new segment supersedes any pending explicit-pause event from the old one.
    userPauseRequestedRef.current = false;
    candidateUrlsRef.current = urls;
    candidateIndexRef.current = 0;
    sourceRetryRef.current = 0;
    expectedAudioUrlRef.current = urls[0]!;
    // Mark the transition before pausing the previous source. Browsers may
    // dispatch the previous source's pause event asynchronously; the handler
    // must observe "loading", not misclassify that internal pause as a user
    // interruption of the newly selected ayah.
    setStatus("loading"); setErrorMessage(null);
    setPlayingKey(ayahKey(segment.surahId, segment.numberInSurah)); setCurrentSegmentKind(segment.kind);
    audio.pause(); audio.src = urls[0]!; audio.currentTime = 0; audio.load();
    audio.play().catch(() => {
      if (playTokenRef.current !== myToken) return;
      setStatus("error");
      setErrorMessage("The browser could not start this audio. Press Retry playback to try again.");
    });
  }, [clearStallTimer]);

  useEffect(() => {
    const audio = new Audio(); audio.preload = "auto"; audioRef.current = audio;
    const playbackToken = playTokenRef;
    const advanceToNextSource = () => {
      const nextIndex = candidateIndexRef.current + 1;
      const nextUrl = candidateUrlsRef.current[nextIndex];
      if (!nextUrl) return false;
      candidateIndexRef.current = nextIndex;
      userPauseRequestedRef.current = false;
      sourceRetryRef.current = 0;
      expectedAudioUrlRef.current = nextUrl;
      // Set the transition state before pause(); the old source may emit a
      // delayed pause event after the fallback URL has been selected.
      setStatus("loading"); setErrorMessage(null);
      audio.pause(); audio.src = nextUrl; audio.currentTime = 0; audio.load();
      audio.play().catch(() => { if (audio.src === expectedAudioUrlRef.current) setStatus("error"); });
      return true;
    };
    const retryCurrentSource = () => {
      if (sourceRetryRef.current >= 2 || !expectedAudioUrlRef.current) return false;
      sourceRetryRef.current += 1;
      userPauseRequestedRef.current = false;
      const url = expectedAudioUrlRef.current;
      // As above, avoid classifying the internal source reset as a user pause.
      setStatus("loading"); setErrorMessage(null);
      audio.pause(); audio.src = url; audio.currentTime = 0; audio.load();
      audio.play().catch(() => { if (audio.src === expectedAudioUrlRef.current) setStatus("error"); });
      return true;
    };
    const scheduleStallRecovery = () => {
      if (stallTimerRef.current) return;
      stallTimerRef.current = setTimeout(() => {
        stallTimerRef.current = null;
        if (advanceToNextSource() || retryCurrentSource()) return;
        setStatus("error");
        setErrorMessage("Audio is still unavailable. Retry playback or check your connection; your selected queue has been kept.");
      }, 7000);
    };
    const onWaiting = () => { setStatus("loading"); scheduleStallRecovery(); };
    const onStalled = () => { setStatus("loading"); scheduleStallRecovery(); };
    const onCanPlay = () => { clearStallTimer(); setStatus((s) => (s === "loading" ? "playing" : s)); };
    const onPlaying = () => { clearStallTimer(); setStatus("playing"); };
    const onPause = () => {
      if (audio.ended) return;

      // A queued pause event from the previous source can arrive after a
      // newer play() has already resumed this same HTMLAudioElement. Consume
      // the matching pause intent, but do not clear the current source's
      // stall-recovery timer or change its status.
      const pauseWasRequested = userPauseRequestedRef.current;
      userPauseRequestedRef.current = false;
      if (!audio.paused) return;

      clearStallTimer();
      setStatus((current) =>
        resolvePauseEventStatus(current, true, pauseWasRequested)
      );
    };
    const onEnded = () => {
      if (!audio.ended || audio.src !== expectedAudioUrlRef.current) return;
      clearStallTimer();
      const queue = queueRef.current;
      if (queue && queue.index < queue.items.length - 1) {
        const nextQueue = { ...queue, index: queue.index + 1 }; queueRef.current = nextQueue;
        setRepeatProgress(computeProgress(nextQueue)); loadAndPlaySegment(nextQueue.items[nextQueue.index]!); return;
      }
      candidateUrlsRef.current = []; candidateIndexRef.current = 0;
      queueRef.current = null; setRepeatProgress(null); setPlayingKey(null); setCurrentSegmentKind(null); setStatus("idle");
    };
    const onError = () => {
      if (audio.src !== expectedAudioUrlRef.current) return;
      clearStallTimer();
      if (advanceToNextSource() || retryCurrentSource()) return;
      setStatus("error"); setErrorMessage("This ayah could not be loaded after retries. Your playback queue is preserved; press Resume to retry.");
    };
    audio.addEventListener("waiting", onWaiting); audio.addEventListener("stalled", onStalled); audio.addEventListener("canplay", onCanPlay); audio.addEventListener("playing", onPlaying); audio.addEventListener("pause", onPause); audio.addEventListener("ended", onEnded); audio.addEventListener("error", onError);
    return () => { clearStallTimer(); playbackToken.current++; audio.pause(); audio.src = ""; candidateUrlsRef.current = []; candidateIndexRef.current = 0; audio.removeEventListener("waiting", onWaiting); audio.removeEventListener("stalled", onStalled); audio.removeEventListener("canplay", onCanPlay); audio.removeEventListener("playing", onPlaying); audio.removeEventListener("pause", onPause); audio.removeEventListener("ended", onEnded); audio.removeEventListener("error", onError); };
  }, [computeProgress, loadAndPlaySegment, clearStallTimer]);
  useEffect(() => setReciterIdState(loadSavedReciterId()), []);

  const clearQueueAndStop = useCallback(() => {
    clearStallTimer();
    playTokenRef.current++;
    const audio = audioRef.current;
    userPauseRequestedRef.current = false;
    if (audio) { audio.pause(); audio.currentTime = 0; }
    candidateUrlsRef.current = []; candidateIndexRef.current = 0; sourceRetryRef.current = 0; expectedAudioUrlRef.current = null;
    queueRef.current = null; setRepeatProgress(null);
  }, [clearStallTimer]);
  const setReciterId = useCallback((id: string) => { const r = getReciterById(id); if (!r || r.kind === "translation") return; setReciterIdState(id); saveReciterId(id); clearQueueAndStop(); setPlayingKey(null); setCurrentSegmentKind(null); setStatus("idle"); }, [clearQueueAndStop]);
  const setTranslationReciterId = useCallback((id: string) => { const r = getReciterById(id); if (!r || r.kind !== "translation") return; setTranslationReciterIdState(id); clearQueueAndStop(); setPlayingKey(null); setCurrentSegmentKind(null); setStatus("idle"); }, [clearQueueAndStop]);

  const startQueue = useCallback((items: PlaybackSegment[], mode: PlaybackMode, unitLength: number, repeatTotal: number) => {
    if (!items.length) return; const queue = { items, index: 0, mode, unitLength, repeatTotal }; queueRef.current = queue; setRepeatProgress(computeProgress(queue)); loadAndPlaySegment(items[0]!);
  }, [computeProgress, loadAndPlaySegment]);
  const play = useCallback((surahId: number, numberInSurah: number) => {
    const key = ayahKey(surahId, numberInSurah);
    if (playingKey === key && status === "paused") { const token = ++playTokenRef.current; audioRef.current?.play().catch(() => { if (playTokenRef.current === token) setStatus("error"); }); return; }
    startQueue([{ surahId, numberInSurah, kind: "arabic", reciterId: reciterIdRef.current }], "single", 1, 1);
  }, [playingKey, startQueue, status]);
  const repeatedSegments = useCallback((unit: AyahRef[], repeatCount: number, mode: PlaybackMode) => {
    const total = Math.max(1, Math.floor(repeatCount)); const items: PlaybackSegment[] = [];
    for (let round = 0; round < total; round++) for (const ayah of unit) items.push({ ...ayah, kind: "arabic", reciterId: reciterIdRef.current });
    startQueue(items, mode, unit.length, total);
  }, [startQueue]);
  const playAyahRepeated = useCallback((ayah: AyahRef, count: number) => repeatedSegments([ayah], count, "single"), [repeatedSegments]);
  const playFromRepeated = useCallback((ayahs: AyahRef[], index: number, count: number) => repeatedSegments(ayahs.slice(Math.max(0, index)), count, "from-here"), [repeatedSegments]);
  const playSurahRepeated = useCallback((ayahs: AyahRef[], count: number) => repeatedSegments(ayahs, count, "surah"), [repeatedSegments]);
  const playSequence = useCallback((ayahs: AyahRef[], count: number, mode: PlaybackMode) => repeatedSegments(ayahs, count, mode), [repeatedSegments]);
  const playArabicThenUrdu = useCallback((ayahs: AyahRef[], startIndex: number, repeatCount: number) => {
    const unit = ayahs.slice(Math.max(0, startIndex)); if (!unit.length) return;
    const translationReciter = getReciterById(translationReciterIdRef.current);
    if (!translationReciter || translationReciter.kind !== "translation" || translationReciter.provider === "unavailable") { setStatus("error"); setErrorMessage("A verified Urdu translation audio source is required for Arabic + Urdu mode."); return; }
    const total = Math.max(1, Math.floor(repeatCount)); const items: PlaybackSegment[] = [];
    for (let round = 0; round < total; round++) for (const ayah of unit) { items.push({ ...ayah, kind: "arabic", reciterId: reciterIdRef.current }); items.push({ ...ayah, kind: "translation", reciterId: translationReciterIdRef.current }); }
    startQueue(items, "arabic-urdu", unit.length * 2, total);
  }, [startQueue]);
  const pause = useCallback(() => { userPauseRequestedRef.current = true; audioRef.current?.pause(); }, []);
  const resume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (status === "error" && queueRef.current) {
      const queue = queueRef.current;
      loadAndPlaySegment(queue.items[queue.index]!);
      return;
    }
    if (status !== "paused") return;
    const token = ++playTokenRef.current;
    audio.play().catch(() => {
      if (playTokenRef.current === token) {
        setStatus("error");
        setErrorMessage("Playback could not resume. Press Resume to retry.");
      }
    });
  }, [status, loadAndPlaySegment]);
  const stop = useCallback(() => { clearQueueAndStop(); setPlayingKey(null); setCurrentSegmentKind(null); setStatus("idle"); setErrorMessage(null); }, [clearQueueAndStop]);
  const repeatCurrent = useCallback(() => { const audio = audioRef.current; if (!audio || !playingKey) return; audio.currentTime = 0; audio.play().catch(() => setStatus("error")); }, [playingKey]);
  const isCurrent = useCallback((surahId: number, numberInSurah: number) => playingKey === ayahKey(surahId, numberInSurah), [playingKey]);
  const value = useMemo<AudioPlayerContextValue>(() => ({ reciterId, translationReciterId, reciters: RECITERS, setReciterId, setTranslationReciterId, playingKey, currentAyahRef, currentSegmentKind, status, errorMessage, play, playAyahRepeated, playFromRepeated, playSurahRepeated, playSequence, playArabicThenUrdu, pause, resume, stop, repeatCurrent, isCurrent, repeatProgress }), [reciterId, translationReciterId, setReciterId, setTranslationReciterId, playingKey, currentAyahRef, currentSegmentKind, status, errorMessage, play, playAyahRepeated, playFromRepeated, playSurahRepeated, playSequence, playArabicThenUrdu, pause, resume, stop, repeatCurrent, isCurrent, repeatProgress]);
  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
}
export function useAudioPlayer(): AudioPlayerContextValue { const ctx = useContext(AudioPlayerContext); if (!ctx) throw new Error("useAudioPlayer must be used within an AudioPlayerProvider"); return ctx; }
