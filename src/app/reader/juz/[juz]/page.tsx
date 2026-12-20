import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";

export default async function JuzStartPage({
  params,
}: {
  params: Promise<{ juz: string }>;
}) {
  const { juz: juzParam } = await params;
  const juz = Number(juzParam);
  if (!Number.isInteger(juz) || juz < 1 || juz > 30) notFound();

  const firstAyah = await db.ayah.findFirst({
    where: { juz },
    orderBy: { globalAyahNumber: "asc" },
    select: { surahId: true, numberInSurah: true },
  });

  if (!firstAyah) notFound();
  redirect(`/reader/${firstAyah.surahId}?ayah=${firstAyah.numberInSurah}&juz=${juz}`);
}
