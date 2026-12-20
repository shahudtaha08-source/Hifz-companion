import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const [surahCount, ayahCount, matchCount, translationSourceCount] =
    await Promise.all([
      db.surah.count(),
      db.ayah.count(),
      db.mutashabihatMatch.count(),
      db.translationSource.count(),
    ]);

  const alreadySeeded =
    surahCount === 114 &&
    ayahCount === 6236 &&
    matchCount > 0 &&
    translationSourceCount >= 2;

  if (alreadySeeded) {
    console.log("Tilawa reference data is already complete; skipping re-import.");
    return;
  }

  console.log("Tilawa reference data is missing or incomplete; running verified setup.");
  execSync("npm run import:quran", { stdio: "inherit" });
  execSync("npm run build:mutashabihat-index", { stdio: "inherit" });
}

main()
  .catch((error) => {
    console.error("Tilawa setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
