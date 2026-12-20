import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { getContinueHifzTarget } from "@/services/hifzProgressService";

// The continue target depends on the user's live status rows.
export const dynamic = "force-dynamic";

export default async function ContinueHifzPage() {
  const userId = await getCurrentUserId();
  const target = await getContinueHifzTarget(userId);
  redirect(`/reader/${target.surahId}?ayah=${target.numberInSurah}`);
}
