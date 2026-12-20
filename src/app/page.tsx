import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { getOverallProgress, getWeakAyahs } from "@/services/hifzProgressService";
import { getDailyAyah } from "@/services/dailyAyahService";
import { getTranslations } from "@/services/translationService";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { DailyAyahActions } from "@/components/quran/DailyAyahActions";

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

export default async function DashboardPage() {
  const stats = await getQuickStats();
  let dailyAyah: Awaited<ReturnType<typeof getDailyAyah>> = null;
  let dailyTranslation = "";
  let overall = null;
  let weakAyahs: Awaited<ReturnType<typeof getWeakAyahs>> = [];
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
      [overall, weakAyahs] = await Promise.all([
        getOverallProgress(userId),
        getWeakAyahs(userId, 5),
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <section className="relative overflow-hidden rounded-[2rem] border border-rosewood/15 bg-gradient-to-br from-[#F7F3ED] via-[#F3E8E1] to-[#E9DCC7] p-6 shadow-tilawa sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#DDBBB5]/45 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-[#E7B69D]/35 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rosewood/75">{today}</p>
          <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-[#372B28] sm:text-4xl">
            A little closer to the Quran, every day.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#5D4944] sm:text-base">
            Read at your pace, listen with focus, and keep the verses you love close.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/reader" className="inline-flex min-h-11 items-center rounded-full bg-[#986B62] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#80574F]">
              Open Quran <span className="ml-2" aria-hidden="true">↗</span>
            </Link>
            <Link href="/daily" className="inline-flex min-h-11 items-center rounded-full border border-[#986B62]/30 bg-white/45 px-5 text-sm font-medium text-[#704842] transition hover:bg-white/70">
              Daily Ayah
            </Link>
          </div>
        </div>
      </section>

      {!stats.seeded ? (
        <div className="mt-7 rounded-2xl border border-peach/60 bg-champagne/40 p-5 text-sm">
          <p className="font-semibold text-ink-light dark:text-ink-dark">Quran data hasn&apos;t been imported yet.</p>
          <p className="mt-1 text-ink-light/70 dark:text-ink-dark/70">
            Import the verified Quran dataset before using the reader and daily Ayah features.
          </p>
        </div>
      ) : (
        <>
          {dailyAyah && (
            <section className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.75fr)]">
              <article className="tilawa-panel relative overflow-hidden rounded-[1.75rem] p-5 shadow-tilawa sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rosewood">A moment to reflect</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">Verse of the day</h2>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-2xl bg-blush/50 text-xl text-rosewood" aria-hidden="true">✦</span>
                </div>
                <Link
                  href={`/reader/${dailyAyah.surah.id}?ayah=${dailyAyah.numberInSurah}`}
                  className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-rosewood focus-visible:ring-offset-4"
                  aria-label={`Open Surah ${dailyAyah.surah.nameTransliterated}, Ayah ${dailyAyah.numberInSurah}`}
                >
                  <p className="ayah-text mt-7 text-right text-3xl leading-[2.25] text-[#372B28] sm:text-4xl">
                    {dailyAyah.textUthmani}
                  </p>
                  <p className="mt-5 text-sm font-semibold text-rosewood">
                    {dailyAyah.surah.nameTransliterated} · {dailyAyah.surah.id}:{dailyAyah.numberInSurah}
                    <span className="ml-2 opacity-0 transition group-hover:opacity-100">Open verse ↗</span>
                  </p>
                </Link>
                {dailyTranslation && (
                  <div className="mt-5 border-t border-rosewood/15 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rosewood/70">English translation · Saheeh International</p>
                    <p className="mt-2 text-sm leading-7 text-ink-light/85 dark:text-ink-dark/85 sm:text-base">{dailyTranslation}</p>
                  </div>
                )}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <DailyAyahActions surahId={dailyAyah.surah.id} ayahNumber={dailyAyah.numberInSurah} />
                  <Link
                    href={`/reader/${dailyAyah.surah.id}?ayah=${dailyAyah.numberInSurah}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-rosewood/20 px-4 text-sm font-medium text-rosewood transition hover:bg-blush/25 dark:text-blush"
                  >
                    Read in context ↗
                  </Link>
                </div>
              </article>

              <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div className="tilawa-panel rounded-[1.5rem] p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rosewood">Your space</p>
                  <h2 className="mt-2 text-lg font-semibold">Pick up where you left off.</h2>
                  <p className="mt-2 text-sm leading-6 text-ink-light/65 dark:text-ink-dark/65">Return to reading, revisit saved verses or continue your memorization routine.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <MiniLink href="/reader" label="Read" />
                    <MiniLink href="/bookmarks" label="Bookmarks" />
                    <MiniLink href="/hifz" label="My Hifz" />
                  </div>
                </div>
                <div className="rounded-[1.5rem] border border-rosewood/10 bg-white/45 p-5 dark:bg-white/5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rosewood dark:text-blush">Explore</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <ExploreLink href="/search" label="Find an Ayah" symbol="⌕" />
                    <ExploreLink href="/mutashabihat" label="Similar Ayahs" symbol="⌘" />
                    <ExploreLink href="/tasbih" label="Tasbih" symbol="◌" />
                    <ExploreLink href="/daily" label="Daily Ayah" symbol="✦" />
                  </div>
                </div>
              </aside>
            </section>
          )}

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood">Your journey</p>
                <h2 className="mt-1 text-xl font-semibold">Memorization progress</h2>
              </div>
              <Link href="/hifz" className="text-sm font-medium text-rosewood underline-offset-4 hover:underline dark:text-blush">View Hifz details ↗</Link>
            </div>
            {hifzLoadError ? (
              <div className="mt-4 rounded-2xl border border-red-300 p-5 text-sm text-red-700 dark:border-red-900 dark:text-red-400">Unable to load your Hifz progress. Please try again.</div>
            ) : overall ? (
              <div className="tilawa-panel mt-4 rounded-[1.5rem] p-5 sm:p-6">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Stat label="To memorize" value={overall.notStarted} />
                  <Stat label="Learning" value={overall.learning} />
                  <Stat label="Weak" value={overall.weak} />
                  <Stat label="Needs revision" value={overall.needsRevision} />
                </div>
                <div className="mt-6 flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">Overall memorized</span>
                  <span className="text-2xl font-semibold text-rosewood dark:text-blush">{overall.percentage}%</span>
                </div>
                <div className="mt-2"><ProgressBar percentage={overall.percentage} /></div>
                <p className="mt-3 text-xs text-ink-light/60 dark:text-ink-dark/60">{overall.memorized.toLocaleString()} Ayahs memorized</p>
                <Link href="/hifz/continue" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-rosewood px-5 text-sm font-medium text-white transition hover:bg-[#80574F]">Continue memorizing</Link>
              </div>
            ) : (
              <div className="tilawa-panel mt-4 rounded-2xl p-5 text-sm text-ink-light/65 dark:text-ink-dark/65">Your memorization progress will appear here as you record your learning.</div>
            )}
          </section>

          {weakAyahs.length > 0 && (
            <section className="mt-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Verses to revisit</h2>
                <Link href="/hifz" className="text-xs font-medium text-rosewood underline dark:text-blush">View all</Link>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {weakAyahs.map((w) => (
                  <li key={w.ayahId} className="flex items-center justify-between gap-3 rounded-2xl border border-rosewood/10 bg-white/45 px-4 py-3 text-sm dark:bg-white/5">
                    <span>{w.surahNameTransliterated} {w.surahId}:{w.numberInSurah}</span>
                    <Link href={`/reader/${w.surahId}?ayah=${w.numberInSurah}`} className="min-h-10 inline-flex items-center text-xs font-semibold text-rosewood underline dark:text-blush">Review ↗</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/50 p-4 dark:bg-white/5">
      <div className="text-xl font-semibold text-rosewood dark:text-blush">{value}</div>
      <div className="mt-1 text-xs text-ink-light/60 dark:text-ink-dark/60">{label}</div>
    </div>
  );
}

function MiniLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="inline-flex min-h-10 items-center rounded-full border border-rosewood/20 px-3 text-xs font-medium text-rosewood hover:bg-blush/20 dark:text-blush">{label}</Link>;
}

function ExploreLink({ href, label, symbol }: { href: string; label: string; symbol: string }) {
  return <Link href={href} className="flex min-h-16 flex-col justify-center rounded-xl border border-rosewood/10 bg-white/55 px-3 py-2 text-xs font-medium text-ink-light transition hover:border-rosewood/30 dark:bg-white/5 dark:text-ink-dark"><span className="mb-1 text-lg text-rosewood dark:text-blush" aria-hidden="true">{symbol}</span>{label}</Link>;
}
