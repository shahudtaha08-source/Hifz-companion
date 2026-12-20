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

const SECTION_LABEL = "text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70";

export function AyahToolsPanel({ ayah, status, onStatusChange, surahAyahs, translations, onClose, onActionComplete, titleId }: {
  ayah: AyahWithSurah; status: HifzStatus | "NOT_STARTED";
  onStatusChange: (ayahId: string, status: HifzStatus | "NOT_STARTED") => void;
  surahAyahs: AyahWithSurah[]; translations: AyahTranslations; onClose?: () => void; onActionComplete?: () => void; titleId?: string;
}) {
  const { reciterId, translationReciterId, reciters, play, pause, resume, stop, repeatCurrent, playAyahRepeated, playFromRepeated, playSurahRepeated, playArabicThenUrdu, isCurrent, status: playStatus, errorMessage, repeatProgress, currentSegmentKind } = useAudioPlayer();
  const [repeatCount, setRepeatCount] = useState(1);
  const selectedReciter = reciters.find((r) => r.id === reciterId);
  const selectedTranslationReciter = reciters.find((r) => r.id === translationReciterId);
  const reciterUnavailable = selectedReciter?.provider === "unavailable";
  const current = isCurrent(ayah.surah.id, ayah.numberInSurah);
  const currentPlayStatus = current ? playStatus : "idle";
  const ayahIndex = surahAyahs.findIndex((a) => a.id === ayah.id);
  const toRef = (a: AyahWithSurah) => ({ surahId: a.surah.id, numberInSurah: a.numberInSurah });
  const playAyah = () => repeatCount > 1 ? playAyahRepeated(toRef(ayah), repeatCount) : play(ayah.surah.id, ayah.numberInSurah);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-rosewood/10 px-4 pb-3 pt-3 sm:px-5 dark:border-blush/10">
        <div className="min-w-0">
          <h2 id={titleId} className={SECTION_LABEL}>Ayah tools</h2>
          <p className="mt-0.5 truncate text-sm font-semibold text-ink-light dark:text-ink-dark">
            {ayah.surah.nameTransliterated} · {ayah.surah.id}:{ayah.numberInSurah}
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close Ayah Tools" className="grid h-11 min-h-11 w-11 min-w-11 shrink-0 place-items-center rounded-full border border-rosewood/15 text-sm text-rosewood transition hover:bg-champagne/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/15 dark:text-blush dark:hover:bg-white/[0.06]">
            ✕
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
        <section className="space-y-2">
          <p className={SECTION_LABEL}>Recitation</p>
          <ReciterSelector />
          {selectedReciter && (
            <p className="text-[11px] text-ink-light/50 dark:text-ink-dark/50">
              {reciterUnavailable ? "Direct verse playback is not integrated yet. Use the official channel link beside the reciter selector." : `${selectedReciter.bitrate ?? "Standard"} quality`}
            </p>
          )}
        </section>

        <section className="space-y-2.5 border-t border-rosewood/10 pt-4 dark:border-blush/10">
          <div className="flex items-center justify-between gap-2">
            <p className={SECTION_LABEL}>Listen & repeat</p>
            <span className="text-[10px] text-ink-light/45 dark:text-ink-dark/45">Repeat count</span>
          </div>
          <RepeatPresetPicker value={repeatCount} onChange={setRepeatCount} />
          {!reciterUnavailable && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {currentPlayStatus === "playing" || currentPlayStatus === "loading" ? (
                  <ToolButton onClick={pause} disabled={currentPlayStatus === "loading"} primary>
                    {currentPlayStatus === "loading" ? "Loading…" : "⏸ Pause"}
                  </ToolButton>
                ) : currentPlayStatus === "paused" ? (
                  <ToolButton onClick={resume} primary>▶ Resume</ToolButton>
                ) : (
                  <ToolButton onClick={playAyah} primary>{repeatCount > 1 ? `▶ Play Ayah ×${repeatCount}` : "▶ Play Ayah"}</ToolButton>
                )}
                {current && currentPlayStatus !== "idle" && <ToolButton onClick={stop} muted>⏹ Stop</ToolButton>}
                <ToolButton onClick={repeatCurrent} disabled={!current}>↻ Restart</ToolButton>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <ToolButton onClick={() => ayahIndex >= 0 && playFromRepeated(surahAyahs.map(toRef), ayahIndex, repeatCount)} disabled={ayahIndex < 0}>▶ From here{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton>
                <ToolButton onClick={() => ayahIndex >= 0 && playSurahRepeated(surahAyahs.map(toRef), repeatCount)} disabled={ayahIndex < 0}>▶ Full Surah{repeatCount > 1 ? ` ×${repeatCount}` : ""}</ToolButton>
              </div>
            </div>
          )}
          {current && repeatProgress && (
            <p className="rounded-lg bg-champagne/35 px-2.5 py-1.5 text-[11px] font-medium text-rosewood dark:bg-white/[0.05] dark:text-blush">
              {repeatProgress.mode === "single" ? `Playing ${repeatProgress.current} / ${repeatProgress.total}` : `Round ${repeatProgress.current} / ${repeatProgress.total}`}
            </p>
          )}
          {current && currentPlayStatus === "error" && errorMessage && (
            <p role="status" className="text-[11px] text-red-600 dark:text-red-400">{errorMessage}</p>
          )}
        </section>

        <section className="space-y-2 border-t border-rosewood/10 pt-4 dark:border-blush/10">
          <p className={SECTION_LABEL}>Arabic + Urdu</p>
          <ReciterSelector translation />
          <p className="text-[11px] leading-5 text-ink-light/50 dark:text-ink-dark/50">Each Ayah plays in Arabic, then the same Ayah plays in the selected Urdu translation voice.</p>
          {selectedTranslationReciter?.provider === "unavailable" ? (
            <p className="text-[11px] text-red-500">The selected Urdu translation voice is unavailable.</p>
          ) : (
            <ToolButton onClick={() => ayahIndex >= 0 && playArabicThenUrdu(surahAyahs.map(toRef), ayahIndex, repeatCount)} disabled={ayahIndex < 0}>
              ▶ Arabic → Urdu{repeatCount > 1 ? ` ×${repeatCount}` : ""}
            </ToolButton>
          )}
          {current && currentSegmentKind && (
            <p className="text-[11px] text-rosewood dark:text-blush">Now playing: {currentSegmentKind === "arabic" ? "Arabic recitation" : "Urdu translation"}</p>
          )}
        </section>

        <section className="space-y-2 border-t border-rosewood/10 pt-4 dark:border-blush/10">
          <p className={SECTION_LABEL}>Hifz status</p>
          <AyahStatusControls ayahId={ayah.id} initialStatus={status} onStatusChange={onStatusChange} />
        </section>

        <section className="space-y-2 border-t border-rosewood/10 pt-4 dark:border-blush/10">
          <p className={SECTION_LABEL}>More tools</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <ActionLink label="Mutashabihat" icon="✦" href={`/mutashabihat?ayahId=${ayah.id}`} onClick={onActionComplete} />
            <ActionLink label="Memorize" icon="◈" href={`/hifz/memorize?ayah=${ayah.id}`} onClick={onActionComplete} />
            <ActionLink label="Revision" icon="↻" href={`/hifz/revision?ayah=${ayah.id}`} onClick={onActionComplete} />
            <ActionLink label="Notes" icon="✎" href={`/hifz/notes?ayah=${ayah.id}`} onClick={onActionComplete} />
          </div>
        </section>

        <section className="space-y-2 border-t border-rosewood/10 pt-4 dark:border-blush/10">
          <p className={SECTION_LABEL}>Meaning</p>
          <p dir="rtl" lang="ar" className="ayah-text rounded-xl bg-champagne/30 px-3 py-3 text-lg leading-loose text-ink-light dark:bg-white/[0.04] dark:text-ink-dark">
            {ayah.textUthmani}
          </p>
          {translations.en || translations.ur ? (
            <div className="space-y-3">
              {translations.en && (
                <div className="border-l-2 border-rosewood/20 pl-3 dark:border-blush/15">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-rosewood/60 dark:text-blush/60">English</p>
                  <TranslationText text={translations.en} />
                </div>
              )}
              {translations.ur && (
                <div className="border-r-2 border-rosewood/20 pr-3 dark:border-blush/15">
                  <p dir="rtl" lang="ur" className="text-sm leading-7 text-ink-light/75 dark:text-ink-dark/75">
                    {translations.ur}
                    <span dir="ltr" className="mt-1 block text-[10px] text-ink-light/40 dark:text-ink-dark/40">— Abul A&apos;la Maududi (Urdu)</span>
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-ink-light/45 dark:text-ink-dark/45">No translation available.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function ToolButton({ children, onClick, disabled, muted, primary }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; muted?: boolean; primary?: boolean; }) {
  const tone = primary
    ? "border-rosewood bg-rosewood text-white hover:bg-[#80574f]"
    : muted
      ? "border-dashed border-rosewood/20 text-ink-light/55 dark:border-blush/15 dark:text-ink-dark/55"
      : "border-rosewood/15 bg-white/45 text-ink-light hover:border-rosewood/35 hover:bg-champagne/35 dark:border-blush/15 dark:bg-white/[0.03] dark:text-ink-dark dark:hover:bg-white/[0.07]";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood disabled:cursor-not-allowed disabled:opacity-40 ${tone}`}>
      {children}
    </button>
  );
}

function ActionLink({ label, icon, href, note, onClick }: { label: string; icon: string; href: string; note?: string; onClick?: () => void; }) {
  return (
    <Link href={href} onClick={onClick} className="flex min-h-11 items-center gap-2 rounded-xl border border-rosewood/12 bg-white/45 px-2.5 py-2 transition-colors hover:border-rosewood/30 hover:bg-champagne/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]">
      <span aria-hidden="true" className="text-rosewood dark:text-blush">{icon}</span>
      <span>{label}</span>
      {note && <span className="ms-auto text-[9px] uppercase tracking-wide text-ink-light/40 dark:text-ink-dark/40">{note}</span>}
    </Link>
  );
}
