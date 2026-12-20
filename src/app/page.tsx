import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import {
  getContinueHifzTarget,
  getOverallProgress,
  getWeakAyahs,
} from "@/services/hifzProgressService";
import { getDailyAyah } from "@/services/dailyAyahService";
import { getTranslations } from "@/services/translationService";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { DailyAyahActions } from "@/components/quran/DailyAyahActions";
import { DashboardReadingShelf } from "@/components/quran/DashboardReadingShelf";

export const dynamic = "force-dynamic";

async function getQuickStats() {
  try {
    const [surahCount, ayahCount, matchCount] = await Promise.all([
      db.surah.count(),
      db.ayah.count(),
      db.mutashabihatMatch.count(),
    ]);
    return { surahCount, ayahCount, matchCount, seeded: ayahCount > 0 };
  } catch {
    return { surahCount: 0, ayahCount: 0, matchCount: 0, seeded: false };
  }
}

const WEAK_STATUS_LABEL: Record<string, string> = {
  WEAK: "Weak",
  NEEDS_REVISION: "Needs revision",
  RE_MEMORIZING: "Re-memorizing",
};

export default async function DashboardPage() {
  const stats = await getQuickStats();
  let dailyAyah: Awaited<ReturnType<typeof getDailyAyah>> = null;
  let dailyTranslation = "";
  let overall: Awaited<ReturnType<typeof getOverallProgress>> | null = null;
  let weakAyahs: Awaited<ReturnType<typeof getWeakAyahs>> = [];
  let continueTarget: Awaited<ReturnType<typeof getContinueHifzTarget>> | null = null;
  let hifzLoadError = false;

  if (stats.seeded) {
    try {
      dailyAyah = await getDailyAyah();
      if (dailyAyah) {
        const translations = await getTranslations([dailyAyah.id], "en");
        dailyTranslation = translations[dailyAyah.id] ?? "";
      }
    } catch (err) {
      console.error("Failed to load Tilawa daily Ayah:", err);
    }

    try {
      const userId = await getCurrentUserId();
      [overall, weakAyahs, continueTarget] = await Promise.all([
        getOverallProgress(userId),
        getWeakAyahs(userId, 5),
        getContinueHifzTarget(userId),
      ]);
    } catch (err) {
      console.error("Failed to load Hifz progress for dashboard:", err);
      hifzLoadError = true;
    }
  }

  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const continueHref = continueTarget
    ? `/reader/${continueTarget.surahId}?ayah=${continueTarget.numberInSurah}`
    : "/reader/1?ayah=1";
  const continueLabel = overall?.hasAnyProgress ? "Continue Hifz" : "Start Hifz";

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2.25rem] border border-rosewood/15 bg-[#F7F3ED] shadow-tilawa dark:border-blush/10 dark:bg-[#211D23]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#E9DCC7]/70 dark:bg-white/[0.04]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-[#DDBBB5]/35 dark:bg-white/[0.03]" />
        <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rosewood/80 dark:text-blush/80">
              Tilawa · A calmer Quran companion
            </p>
            <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-ink-light sm:text-4xl lg:text-[2.75rem] dark:text-ink-dark">
              Read, listen, and return — one Ayah at a time.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#5D4944] sm:text-base dark:text-ink-dark/70">
              A welcoming space for daily reading, focused listening, reflection, and memorization at your own pace.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/reader"
                className="inline-flex min-h-12 items-center rounded-full bg-rosewood px-6 text-sm font-semibold text-white shadow-tilawa transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211D23]"
              >
                Open the Quran <span className="ml-2" aria-hidden="true">↗</span>
              </Link>
              <Link
                href={continueHref}
                className="inline-flex min-h-12 items-center rounded-full border border-rosewood/25 bg-white/55 px-6 text-sm font-medium text-rosewood transition hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:border-blush/20 dark:bg-white/[0.05] dark:text-blush dark:hover:bg-white/[0.09] dark:focus-visible:ring-offset-[#211D23]"
              >
                {continueLabel}
              </Link>
              <a
                href="#daily-ayah"
                className="inline-flex min-h-12 items-center px-2 text-sm font-medium text-rosewood underline underline-offset-4 hover:text-[#704842] dark:text-blush dark:hover:text-blush/80"
              >
                Today&apos;s Ayah <span className="ml-1" aria-hidden="true">↓</span>
              </a>
            </div>
            {stats.seeded && (
              <p className="mt-6 text-xs font-medium text-[#704842] dark:text-ink-dark/60">
                {stats.surahCount.toLocaleString()} Surahs · {stats.ayahCount.toLocaleString()} Ayahs · Arabic text, translations, and audio in one place
              </p>
            )}
          </div>

          <div className="relative hidden min-h-[260px] lg:block" aria-hidden="true">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2rem] border border-rosewood/10 bg-[#E7B69D]/35 dark:border-white/5 dark:bg-white/[0.03]" />
            <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[2rem] border border-rosewood/10 bg-[#DDBBB5]/55 dark:border-white/5 dark:bg-white/[0.04]" />
            <div className="absolute inset-0 flex flex-col justify-between rounded-[2rem] border border-white/60 bg-[#E9DCC7] p-7 shadow-tilawa dark:border-white/10 dark:bg-[#2B262E]">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full border border-rosewood/15 bg-white/55 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood dark:border-blush/15 dark:bg-white/[0.05] dark:text-blush">
                  Today
                </span>
                <span className="text-xs font-medium text-[#704842] dark:text-ink-dark/60">{today}</span>
              </div>
              <p className="ayah-text text-right text-6xl leading-none text-rosewood dark:text-blush">تلاوة</p>
              <div>
                <p className="text-sm font-semibold text-ink-light dark:text-ink-dark">Tilawa</p>
                <p className="mt-1 text-xs text-[#704842] dark:text-ink-dark/60">Read · Listen · Reflect</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!stats.seeded ? (
        <section className="mt-5 rounded-[1.75rem] border border-dashed border-rosewood/25 bg-champagne/35 p-6 shadow-tilawa sm:p-8 dark:border-blush/15 dark:bg-white/[0.04]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rosewood dark:text-blush">Almost ready</p>
          <h2 className="mt-2 text-xl font-semibold">The Quran library is not loaded yet.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-light/70 dark:text-ink-dark/70">
            Import the verified Quran dataset to open the reader, listen to recitation, and see the Daily Ayah here.
          </p>
        </section>
      ) : (
        <>
          {/* Daily Ayah + quick access */}
          <section id="daily-ayah" className="mt-5 grid scroll-mt-24 gap-5 xl:grid-cols-12">
            <article className="relative overflow-hidden rounded-[1.75rem] border border-rosewood/12 bg-white/70 p-5 shadow-tilawa sm:p-7 xl:col-span-8 dark:border-blush/10 dark:bg-white/[0.045]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rosewood dark:text-blush">
                    Ayah of the Day
                  </p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">A moment to reflect</h2>
                </div>
                <span className="rounded-full border border-rosewood/15 bg-champagne/40 px-3 py-1 text-[11px] font-medium text-[#704842] dark:border-blush/15 dark:bg-white/[0.05] dark:text-ink-dark/70">
                  {today}
                </span>
              </div>

              {dailyAyah ? (
                <>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={`/reader/${dailyAyah.surah.id}?ayah=${dailyAyah.numberInSurah}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-semibold text-rosewood transition hover:text-[#704842] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:text-blush"
                      aria-label={`Open ${dailyAyah.surah.nameTransliterated}, Ayah ${dailyAyah.numberInSurah} in the Quran reader`}
                    >
                      <span>{dailyAyah.surah.nameTransliterated}</span>
                      <span className="font-normal opacity-50" aria-hidden="true">·</span>
                      <span>{dailyAyah.surah.id}:{dailyAyah.numberInSurah}</span>
                      <span className="ayah-text text-lg leading-none">{dailyAyah.surah.nameArabic}</span>
                    </Link>
                    <span className="text-[11px] font-medium text-ink-light/50 dark:text-ink-dark/50">
                      Juz {dailyAyah.juz}{dailyAyah.page ? ` · Page ${dailyAyah.page}` : ""}
                    </span>
                  </div>

                  <div className="mt-4 rounded-2xl border border-rosewood/10 bg-gradient-to-br from-[#F7F3ED] via-[#F7F3ED] to-[#E9DCC7]/60 px-4 py-6 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.6)] sm:px-7 sm:py-8 dark:border-blush/10 dark:from-white/[0.045] dark:via-white/[0.035] dark:to-white/[0.02]">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="ayah-text text-right text-[2rem] leading-[2.15] text-ink-light sm:text-[2.6rem] sm:leading-[2.1] dark:text-ink-dark"
                    >
                      {dailyAyah.textUthmani}
                    </p>
                  </div>

                  {dailyTranslation && (
                    <div className="mt-5 border-t border-rosewood/12 pt-4 dark:border-blush/10">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70 dark:text-blush/70">
                        English translation · Saheeh International
                      </p>
                      <p className="mt-2 text-sm leading-7 text-ink-light/85 sm:text-base dark:text-ink-dark/85">
                        {dailyTranslation}
                      </p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
                    <DailyAyahActions
                      ayahId={dailyAyah.id}
                      surahId={dailyAyah.surah.id}
                      ayahNumber={dailyAyah.numberInSurah}
                      surahName={dailyAyah.surah.nameTransliterated}
                      page={dailyAyah.page}
                    />
                    <Link
                      href={`/reader/${dailyAyah.surah.id}?ayah=${dailyAyah.numberInSurah}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-rosewood/25 bg-white/50 px-5 text-sm font-medium text-rosewood transition hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:border-blush/20 dark:bg-white/[0.04] dark:text-blush dark:hover:bg-white/[0.08] dark:focus-visible:ring-offset-[#211D23]"
                    >
                      Open in Quran <span className="ml-2" aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-rosewood/25 bg-champagne/25 p-5 text-sm text-ink-light/70 dark:border-blush/20 dark:bg-white/[0.03] dark:text-ink-dark/70">
                  Today&apos;s Ayah is not available right now. You can still open the Daily Ayah page or read any Surah in the Quran.
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/daily" className="inline-flex min-h-10 items-center rounded-full border border-rosewood/20 px-4 text-xs font-medium text-rosewood dark:border-blush/20 dark:text-blush">
                      Daily Ayah page
                    </Link>
                    <Link href="/reader" className="inline-flex min-h-10 items-center rounded-full bg-rosewood px-4 text-xs font-medium text-white">
                      Open the Quran
                    </Link>
                  </div>
                </div>
              )}
            </article>

            <aside className="grid gap-5 xl:col-span-4">
              <div className="rounded-[1.75rem] border border-rosewood/12 bg-champagne/35 p-5 shadow-tilawa sm:p-6 dark:border-blush/10 dark:bg-white/[0.04]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood dark:text-blush">
                  Quick access
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">Begin where you are</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <QuickTile href="/reader/1?ayah=1" title="Read Quran" detail="Open the Mushaf" symbol="◉" tone="rosewood" />
                  <QuickTile href="/reader" title="Surahs" detail="Choose a Surah" symbol="☷" tone="blush" />
                  <QuickTile href="/hifz" title="My Hifz" detail="Track memorization" symbol="✦" tone="peach" />
                  <QuickTile href="/bookmarks" title="Bookmarks" detail="Saved places" symbol="☆" tone="champagne" />
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-rosewood/12 bg-white/55 p-5 shadow-tilawa sm:p-6 dark:border-blush/10 dark:bg-white/[0.035]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood dark:text-blush">
                  Explore
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <ExploreLink href="/daily" label="Daily Ayah" />
                  <ExploreLink href="/search" label="Search" />
                  <ExploreLink href="/mutashabihat" label="Similar Ayahs" />
                  <ExploreLink href="/tasbih" label="Tasbih" />
                </div>
              </div>
            </aside>
          </section>

          {/* Progress */}
          <section className="mt-5 grid gap-5 lg:grid-cols-12">
            <article className="rounded-[1.75rem] border border-rosewood/12 bg-white/70 p-5 shadow-tilawa sm:p-6 lg:col-span-7 dark:border-blush/10 dark:bg-white/[0.045]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood dark:text-blush">
                    Your journey
                  </p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight">Memorization progress</h2>
                </div>
                <Link
                  href="/hifz"
                  className="inline-flex min-h-10 items-center text-sm font-medium text-rosewood underline underline-offset-4 hover:text-[#704842] dark:text-blush"
                >
                  View Hifz details ↗
                </Link>
              </div>

              {hifzLoadError ? (
                <div role="alert" className="mt-4 rounded-2xl border border-red-300 bg-red-50/60 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/20 dark:text-red-400">
                  Unable to load your Hifz progress. Please try again.
                </div>
              ) : overall ? (
                overall.hasAnyProgress ? (
                  <>
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-5xl font-semibold tracking-tight text-rosewood dark:text-blush">
                          {overall.percentage}%
                        </p>
                        <p className="mt-1 text-xs font-medium text-ink-light/60 dark:text-ink-dark/60">
                          of the Quran memorized
                        </p>
                      </div>
                      <p className="text-sm text-ink-light/65 dark:text-ink-dark/65">
                        {overall.memorized.toLocaleString()} of {overall.total.toLocaleString()} Ayahs
                      </p>
                    </div>
                    <div className="mt-3">
                      <ProgressBar percentage={overall.percentage} />
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat label="Learning" value={overall.learning} />
                      <Stat label="Needs revision" value={overall.needsRevision} />
                      <Stat label="Weak" value={overall.weak} />
                      <Stat label="To memorize" value={overall.notStarted} />
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link
                        href={continueHref}
                        className="inline-flex min-h-11 items-center rounded-full bg-rosewood px-5 text-sm font-semibold text-white transition hover:bg-[#80574f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211D23]"
                      >
                        Continue memorizing
                      </Link>
                      <p className="text-[11px] text-ink-light/50 dark:text-ink-dark/50">
                        Based on the Ayah statuses you set in the reader.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="mt-5 rounded-2xl border border-dashed border-rosewood/25 bg-champagne/25 p-5 dark:border-blush/20 dark:bg-white/[0.03]">
                    <p className="text-sm font-semibold">Your first Ayah is waiting.</p>
                    <p className="mt-1 max-w-xl text-sm leading-6 text-ink-light/70 dark:text-ink-dark/70">
                      You have not marked any Ayah yet. Open the reader, select an Ayah, and mark it as Learning or Memorized. Your progress will appear here.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        href={continueHref}
                        className="inline-flex min-h-11 items-center rounded-full bg-rosewood px-4 text-sm font-medium text-white transition hover:bg-[#80574f]"
                      >
                        Open the first Ayah
                      </Link>
                      <Link
                        href="/hifz"
                        className="inline-flex min-h-11 items-center rounded-full border border-rosewood/20 px-4 text-sm font-medium text-rosewood transition hover:bg-white/60 dark:border-blush/20 dark:text-blush dark:hover:bg-white/[0.06]"
                      >
                        How Hifz works
                      </Link>
                    </div>
                  </div>
                )
              ) : (
                <p className="mt-4 rounded-2xl border border-dashed border-rosewood/25 bg-champagne/25 p-5 text-sm text-ink-light/65 dark:border-blush/20 dark:bg-white/[0.03] dark:text-ink-dark/65">
                  Your memorization progress will appear here as you record your learning.
                </p>
              )}

              {weakAyahs.length > 0 && (
                <div className="mt-6 border-t border-rosewood/12 pt-5 dark:border-blush/10">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">Verses to revisit</h3>
                    <Link href="/hifz" className="text-xs font-medium text-rosewood underline underline-offset-4 dark:text-blush">
                      View all
                    </Link>
                  </div>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {weakAyahs.slice(0, 4).map((w) => (
                      <li key={w.ayahId}>
                        <Link
                          href={`/reader/${w.surahId}?ayah=${w.numberInSurah}`}
                          className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-rosewood/10 bg-champagne/25 px-3 py-2 text-sm transition hover:border-rosewood/30 hover:bg-champagne/45 dark:border-blush/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {w.surahNameTransliterated} {w.surahId}:{w.numberInSurah}
                            </span>
                            <span className="text-[11px] text-ink-light/55 dark:text-ink-dark/55">
                              {WEAK_STATUS_LABEL[w.status] ?? w.status}
                            </span>
                          </span>
                          <span aria-hidden="true" className="shrink-0 text-rosewood dark:text-blush">↗</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            <div className="lg:col-span-5">
              <DashboardReadingShelf />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-rosewood/10 bg-champagne/25 p-3.5 dark:border-blush/10 dark:bg-white/[0.03]">
      <div className="text-xl font-semibold tabular-nums text-rosewood dark:text-blush">
        {value.toLocaleString()}
      </div>
      <div className="mt-1 text-[11px] font-medium text-ink-light/60 dark:text-ink-dark/60">{label}</div>
    </div>
  );
}

function QuickTile({
  href,
  title,
  detail,
  symbol,
  tone,
}: {
  href: string;
  title: string;
  detail: string;
  symbol: string;
  tone: "rosewood" | "blush" | "peach" | "champagne";
}) {
  const toneClass: Record<typeof tone, string> = {
    rosewood: "bg-rosewood text-white dark:bg-rosewood",
    blush: "bg-blush/60 text-[#4A3430] dark:bg-white/10 dark:text-blush",
    peach: "bg-peach/55 text-[#4A3430] dark:bg-white/10 dark:text-blush",
    champagne: "bg-champagne text-rosewood dark:bg-white/10 dark:text-blush",
  };

  return (
    <Link
      href={href}
      className="group flex min-h-[104px] flex-col justify-between rounded-2xl border border-rosewood/10 bg-white/50 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-rosewood/30 hover:bg-white/85 hover:shadow-tilawa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/10 dark:bg-white/[0.045] dark:hover:bg-white/[0.08]"
    >
      <span className={`grid h-9 w-9 place-items-center rounded-xl text-sm ${toneClass[tone]}`} aria-hidden="true">
        {symbol}
      </span>
      <span className="mt-3 block">
        <span className="block text-sm font-semibold text-ink-light dark:text-ink-dark">{title}</span>
        <span className="mt-0.5 block text-[11px] text-ink-light/55 dark:text-ink-dark/55">{detail}</span>
      </span>
    </Link>
  );
}

function ExploreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-rosewood/10 bg-white/45 px-3 text-xs font-medium text-ink-light transition hover:border-rosewood/30 hover:bg-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/10 dark:bg-white/[0.03] dark:text-ink-dark dark:hover:bg-white/[0.07]"
    >
      {label}
      <span aria-hidden="true" className="text-rosewood dark:text-blush">↗</span>
    </Link>
  );
}
