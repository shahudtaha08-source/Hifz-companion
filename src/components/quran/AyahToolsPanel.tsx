"use client";

import { useState } from "react";
import Link from "next/link";
import type { AyahWithSurah, HifzStatus } from "@/types/quran";
import { AyahStatusControls } from "@/components/quran/AyahStatusControls";
import { TranslationText } from "@/components/quran/TranslationText";
import { ReciterSelector } from "@/components/quran/ReciterSelector";
import { RepeatPresetPicker } from "@/components/quran/RepeatPresetPicker";
import { useAudioPlayer } from "@/features/audio-player/AudioPlayerProvider";

export interface AyahTranslations { en: string | null; ur: string | null; }

export function AyahToolsPanel({ ayah, status, onStatusChange, surahAyahs, allAyahRefs, translations, onClose, onActionComplete }: {
  ayah: AyahWithSurah; status: HifzStatus | "NOT_STARTED";
  onStatusChange: (ayahId: string, status: HifzStatus | "NOT_STARTED") => void;
  surahAyahs: AyahWithSurah[]; allAyahRefs: Array<{ surahId: number; numberInSurah: number; juz: number }>; translations: AyahTranslations; onClose?: () => void; onActionComplete?: () => void;
}) {
  const { reciterId, translationReciterId, reciters, play, pause, resume, stop, repeatCurrent, playAyahRepeated, playFromRepeated, playSurahRepeated, playSequence, playArabicThenUrdu, isCurrent, status: playStatus, errorMessage, repeatProgress, currentSegmentKind } = useAudioPlayer();
  const [repeatCount, setRepeatCount] = useState(1);
  const [customEndRef, setCustomEndRef] = useState("");
  const [customRangeError, setCustomRangeError] = useState<string | null>(null);
  const selectedReciter = reciters.find((r) => r.id === reciterId);
  const selectedTranslationReciter = reciters.find((r) => r.id === translationReciterId);
  const reciterUnavailable = selectedReciter?.provider === "unavailable";
  const current = isCurrent(ayah.surah.id, ayah.numberInSurah);
  const currentPlayStatus = current ? playStatus : "idle";
  const ayahIndex = surahAyahs.findIndex((a) => a.id === ayah.id);
  const globalAyahIndex = allAyahRefs.findIndex((a) => a.surahId === ayah.surahId && a.numberInSurah === ayah.numberInSurah);
  const fromSelectedToSurahEnd = globalAyahIndex >= 0 ? allAyahRefs.slice(globalAyahIndex).filter((a) => a.surahId === ayah.surahId).map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })) : [];
  const fromSelectedToQuranEnd = globalAyahIndex >= 0 ? allAyahRefs.slice(globalAyahIndex).map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })) : [];
  const fromSelectedToJuzEnd = globalAyahIndex >= 0 ? allAyahRefs.slice(globalAyahIndex).filter((a) => a.juz === ayah.juz).map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })) : [];
  const toRef = (a: AyahWithSurah) => ({ surahId: a.surah.id, numberInSurah: a.numberInSurah });
  const playCustomRange = () => {
    const match = /^(\d{1,3}):(\d{1,3})$/.exec(customEndRef.trim());
    if (!match || globalAyahIndex < 0) { setCustomRangeError("Enter an ending reference as Surah:Ayah, for example 2:25."); return; }
    const endIndex = allAyahRefs.findIndex((a) => a.surahId === Number(match[1]) && a.numberInSurah === Number(match[2]));
    if (endIndex < 0) { setCustomRangeError("That Surah:Ayah reference does not exist."); return; }
    if (endIndex < globalAyahIndex) { setCustomRangeError("The ending ayah must be at or after the selected ayah."); return; }
    setCustomRangeError(null);
    playSequence(allAyahRefs.slice(globalAyahIndex, endIndex + 1).map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })), repeatCount, "from-here");
  };
  const playAyah = () => repeatCount > 1 ? playAyahRepeated(toRef(ayah), repeatCount) : play(ayah.surah.id, ayah.numberInSurah);
  const handleStatusChange = (ayahId: string, nextStatus: HifzStatus | "NOT_STARTED") => {
    onStatusChange(ayahId, nextStatus);
    onActionComplete?.();
  };

  return <div className="flex flex-col h-full">
    <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-brand-100 dark:border-brand-900">
      <div><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40">Ayah Tools</p><p className="text-sm font-medium text-brand-800 dark:text-brand-200">{ayah.surah.nameTransliterated} {ayah.surah.id}:{ayah.numberInSurah}</p></div>
      {onClose && <button onClick={onClose} aria-label="Close Ayah Tools" className="text-ink-light/40 dark:text-ink-dark/40 text-lg leading-none px-1">✕</button>}
    </div>
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
      <section><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2">Reciter</p><ReciterSelector />
        {selectedReciter && <p className="text-[11px] text-ink-light/40 dark:text-ink-dark/40 mt-1.5">{reciterUnavailable ? <>Direct verse playback is not integrated yet. Use the official channel link beside the reciter selector.</> : <>{selectedReciter.bitrate ?? "Standard"} quality</>}</p>}
      </section>
      <section><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2">Lesson</p>
        <p className="text-[11px] text-ink-light/50 dark:text-ink-dark/50 mb-1.5">Repeat count</p><RepeatPresetPicker value={repeatCount} onChange={setRepeatCount} />
        <div className="mt-3 space-y-1.5">
          {!reciterUnavailable && <><div className="flex flex-wrap gap-1.5">
            {currentPlayStatus === "playing" || currentPlayStatus === "loading" ? <ToolButton afterClick={onActionComplete} onClick={pause} disabled={currentPlayStatus === "loading"}>{currentPlayStatus === "loading" ? "Loading…" : "⏸ Pause"}</ToolButton> : (currentPlayStatus === "paused" || currentPlayStatus === "error") ? <ToolButton afterClick={onActionComplete} onClick={resume}>▶ {currentPlayStatus === "error" ? "Retry playback" : "Resume"}</ToolButton> : <ToolButton afterClick={onActionComplete} onClick={playAyah}>{repeatCount > 1 ? `▶ Play Ayah ×${repeatCount}` : "▶ Play Ayah"}</ToolButton>}
            {current && currentPlayStatus !== "idle" && <ToolButton afterClick={onActionComplete} onClick={stop} muted>⏹ Stop</ToolButton>}<ToolButton afterClick={onActionComplete} onClick={repeatCurrent} disabled={!current}>↻ Restart</ToolButton>
          </div><div className="flex flex-wrap gap-1.5"><ToolButton afterClick={onActionComplete} onClick={() => globalAyahIndex >= 0 && playFromRepeated(allAyahRefs.map(({ surahId, numberInSurah }) => ({ surahId, numberInSurah })), globalAyahIndex, repeatCount)} disabled={globalAyahIndex < 0}>▶ From here{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton><ToolButton afterClick={onActionComplete} onClick={() => fromSelectedToSurahEnd.length > 0 && playSurahRepeated(fromSelectedToSurahEnd, repeatCount)} disabled={!fromSelectedToSurahEnd.length}>▶ To Surah end{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton><ToolButton afterClick={onActionComplete} onClick={() => fromSelectedToJuzEnd.length > 0 && playSequence(fromSelectedToJuzEnd, repeatCount, "juz")} disabled={!fromSelectedToJuzEnd.length}>▶ To Juz end{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton><ToolButton afterClick={onActionComplete} onClick={() => fromSelectedToQuranEnd.length > 0 && playSequence(fromSelectedToQuranEnd, repeatCount, "quran")} disabled={!fromSelectedToQuranEnd.length}>▶ To Quran end{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton></div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="audio-custom-end" className="text-xs text-ink-light/60 dark:text-ink-dark/60">Custom end (Surah:Ayah)</label>
            <input id="audio-custom-end" value={customEndRef} onChange={(event) => { setCustomEndRef(event.target.value); setCustomRangeError(null); }} placeholder="2:25" inputMode="numeric" className="w-24 rounded border border-brand-200 bg-transparent px-2 py-1 text-sm dark:border-brand-800" />
            <ToolButton afterClick={onActionComplete} onClick={playCustomRange} disabled={globalAyahIndex < 0}>▶ Play range</ToolButton>
          </div>
          {customRangeError && <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{customRangeError}</p>}
        </>}
        </div>
        {current && repeatProgress && <p className="text-[11px] text-brand-600 dark:text-brand-300 mt-2">{repeatProgress.mode === "single" ? `Playing ${repeatProgress.current} / ${repeatProgress.total}` : `Round ${repeatProgress.current} / ${repeatProgress.total}`}</p>}
        {current && currentPlayStatus === "error" && errorMessage && <p className="text-[11px] text-red-600 dark:text-red-400 mt-1.5">{errorMessage}</p>}
      </section>
      <section className="border-t border-brand-50 dark:border-brand-950 pt-4"><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2">Arabic + Urdu</p><ReciterSelector translation />
        <p className="text-[11px] text-ink-light/45 dark:text-ink-dark/45 mt-2">Each ayah is played in Arabic, then the same ayah is played by the selected Urdu translation voice.</p>
        {selectedTranslationReciter?.provider === "unavailable" ? <p className="text-[11px] text-red-500 mt-2">The selected Urdu translation voice is unavailable.</p> : <ToolButton afterClick={onActionComplete} onClick={() => ayahIndex >= 0 && playArabicThenUrdu(surahAyahs.map(toRef), ayahIndex, repeatCount)} disabled={ayahIndex < 0}>▶ Arabic → Urdu{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton>}
        {current && currentSegmentKind && <p className="text-[11px] text-brand-600 dark:text-brand-300 mt-2">Now playing: {currentSegmentKind === "arabic" ? "Arabic recitation" : "Urdu translation"}</p>}
      </section>
      <section><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2">Actions</p><div className="grid grid-cols-2 gap-2 text-xs"><ActionLink label="Mutashabihat" icon="🔍" href={`/mutashabihat?ayahId=${ayah.id}`} onClick={onActionComplete} /><ActionLink label="Memorize" icon="🧠" href="/under-development" note="Under development" onClick={onActionComplete} /><ActionLink label="Revision" icon="🔄" href="/under-development" note="Under development" onClick={onActionComplete} /><ActionLink label="Notes" icon="📝" href="/under-development" note="Under development" onClick={onActionComplete} /></div></section>
      <section><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2">Hifz Status</p><AyahStatusControls ayahId={ayah.id} initialStatus={status} onStatusChange={handleStatusChange} /></section>
      <section className="pt-1 border-t border-brand-50 dark:border-brand-950"><p className="text-[11px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40 mb-2 mt-3">Meaning</p><p className="ayah-text text-base text-ink-light/70 dark:text-ink-dark/70 mb-2 leading-relaxed">{ayah.textUthmani}</p>{translations.en || translations.ur ? <div className="space-y-2.5">{translations.en && <TranslationText text={translations.en} />}{translations.ur && <p dir="rtl" lang="ur" className="text-sm leading-relaxed text-ink-light/75 dark:text-ink-dark/75 break-words">{translations.ur}<span dir="ltr" className="block text-[10px] text-ink-light/40 dark:text-ink-dark/40 mt-0.5">— Abul A&apos;la Maududi (Urdu)</span></p>}</div> : <p className="text-xs text-ink-light/40 dark:text-ink-dark/40">No translation available.</p>}</section>
    </div>
  </div>;
}
function ToolButton({ children, onClick, disabled, muted, afterClick }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; muted?: boolean; afterClick?: () => void; }) { return <button onClick={() => { onClick(); afterClick?.(); }} disabled={disabled} className={`text-xs rounded-full border px-3 py-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${muted ? "border-dashed border-ink-light/20 dark:border-ink-dark/20 text-ink-light/50 dark:text-ink-dark/50" : "border-brand-300 dark:border-brand-700 hover:bg-brand-50 dark:hover:bg-brand-950"}`}>{children}</button>; }
function ActionLink({ label, icon, href, note, onClick }: { label: string; icon: string; href: string; note?: string; onClick?: () => void; }) { return <Link href={href} onClick={onClick} className="flex items-center gap-1.5 rounded-lg border border-brand-200 dark:border-brand-800 px-2.5 py-2 transition-colors hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950"><span>{icon}</span><span>{label}</span>{note && <span className="text-[9px] text-ink-light/40 dark:text-ink-dark/40 ml-auto">{note}</span>}</Link>; }
