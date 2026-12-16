export type QuranBookmark = {
  id: string;
  type: "page" | "ayah";
  page: number;
  surahId: number;
  surahName: string;
  ayahNumber?: number;
  createdAt: string;
};

const STORAGE_KEY = "hifz-quran-bookmarks";
const CHANGE_EVENT = "hifz-bookmarks-change";

export function getQuranBookmarks(): QuranBookmark[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is QuranBookmark => {
      if (!item || typeof item !== "object") return false;
      const value = item as Record<string, unknown>;
      return (value.type === "page" || value.type === "ayah") &&
        typeof value.id === "string" &&
        typeof value.page === "number" && Number.isInteger(value.page) && value.page >= 1 && value.page <= 604 &&
        typeof value.surahId === "number" && Number.isInteger(value.surahId) && value.surahId >= 1 && value.surahId <= 114 &&
        typeof value.surahName === "string" &&
        (value.type === "page" || (typeof value.ayahNumber === "number" && Number.isInteger(value.ayahNumber)));
    });
  } catch {
    return [];
  }
}

export function saveQuranBookmark(bookmark: QuranBookmark): void {
  const current = getQuranBookmarks();
  const next = [bookmark, ...current.filter((item) => item.id !== bookmark.id)];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function removeQuranBookmark(id: string): void {
  const next = getQuranBookmarks().filter((item) => item.id !== id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const QURAN_BOOKMARKS_CHANGE_EVENT = CHANGE_EVENT;
