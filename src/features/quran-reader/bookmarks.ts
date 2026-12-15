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
    return parsed.filter((item): item is QuranBookmark =>
      item && typeof item === "object" &&
      (item.type === "page" || item.type === "ayah") &&
      typeof item.id === "string" &&
      Number.isInteger(item.page) && item.page >= 1 && item.page <= 604 &&
      Number.isInteger(item.surahId) && item.surahId >= 1 && item.surahId <= 114 &&
      typeof item.surahName === "string"
    );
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
