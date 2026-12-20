import Link from "next/link";
import { listSurahs } from "@/services/quranService";

export default async function ReaderIndexPage() {
  const surahs = await listSurahs();

  if (surahs.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-ink-light/65 dark:text-ink-dark/65">
        No Quran data found yet. Run <code>npm run setup</code> to import it, then refresh this page.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-rosewood/15 bg-gradient-to-br from-[#F7F3ED] via-[#F3E8E1] to-[#E9DCC7] p-6 shadow-tilawa sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#DDBBB5]/40 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rosewood">The Quran</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#372B28] sm:text-4xl">Read at your own pace.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#5D4944] sm:text-base">
            Choose a Surah to begin. Juz, Hizb and page navigation are available inside the reader.
          </p>
          <p className="mt-5 text-xs font-medium text-[#704842]">{surahs.length} Surahs · Arabic text with available translations and memorization tools</p>
        </div>
      </section>

      <section className="mt-7">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rosewood">Browse</p>
            <h2 className="mt-1 text-xl font-semibold">All Surahs</h2>
          </div>
          <span className="text-xs text-ink-light/55 dark:text-ink-dark/55">1–114</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {surahs.map((surah) => (
            <Link
              key={surah.id}
              href={`/reader/${surah.id}`}
              className="group flex min-h-[88px] items-center gap-4 rounded-2xl border border-rosewood/12 bg-white/65 p-4 shadow-[0_5px_20px_rgb(75_52_48_/_0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-rosewood/35 hover:bg-champagne/35 hover:shadow-tilawa focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rosewood dark:border-blush/10 dark:bg-white/[0.045] dark:hover:bg-white/[0.08]"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-champagne/75 text-xs font-semibold text-rosewood dark:bg-white/10 dark:text-blush">
                {surah.id}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-light dark:text-ink-dark">{surah.nameTransliterated}</span>
                <span className="mt-1 block text-xs text-ink-light/55 dark:text-ink-dark/55">{surah.totalAyahs} Ayahs · {surah.revelationType}</span>
              </span>
              <span className="ayah-text shrink-0 text-2xl text-rosewood transition-transform group-hover:-translate-x-0.5 dark:text-blush">{surah.nameArabic}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
