import { useCallback, useEffect, useState } from 'react';
import { RECITERS } from '../data/quranMetadata';
import type {
  BookmarkItem,
  NavMode,
  ReadingPosition,
  ThemeMode,
  UserPreferences,
} from '../types/quran';

const STORAGE_KEY = 'mushaf_prefs_v1';

const DEFAULT_POSITION: ReadingPosition = {
  page: 1,
  surah: 1,
  verse: 1,
};

function getInitialTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function loadPreferences(): UserPreferences {
  const fallback: UserPreferences = {
    lastPosition: DEFAULT_POSITION,
    navMode: 'horizontal',
    theme: getInitialTheme(),
    reciterId: RECITERS[1].id, // Abdul Basit Murattal
    bookmarks: [],
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;

    const validPage =
      typeof parsed.lastPosition?.page === 'number' &&
      parsed.lastPosition.page >= 1 &&
      parsed.lastPosition.page <= 604
        ? parsed.lastPosition.page
        : 1;
    const validSurah =
      typeof parsed.lastPosition?.surah === 'number' &&
      parsed.lastPosition.surah >= 1 &&
      parsed.lastPosition.surah <= 114
        ? parsed.lastPosition.surah
        : 1;
    const validVerse =
      typeof parsed.lastPosition?.verse === 'number' &&
      parsed.lastPosition.verse >= 1
        ? parsed.lastPosition.verse
        : 1;

    const validReciter = RECITERS.some((r) => r.id === parsed.reciterId)
      ? (parsed.reciterId as string)
      : fallback.reciterId;

    const validBookmarks: BookmarkItem[] = Array.isArray(parsed.bookmarks)
      ? parsed.bookmarks.filter(
          (b): b is BookmarkItem =>
            typeof b?.surah === 'number' &&
            typeof b?.verse === 'number' &&
            typeof b?.page === 'number' &&
            b.surah >= 1 &&
            b.surah <= 114 &&
            b.verse >= 1 &&
            b.page >= 1 &&
            b.page <= 604
        )
      : [];

    return {
      lastPosition: {
        page: validPage,
        surah: validSurah,
        verse: validVerse,
      },
      navMode: parsed.navMode === 'vertical' ? 'vertical' : 'horizontal',
      theme: parsed.theme === 'dark' ? 'dark' : parsed.theme === 'light' ? 'light' : fallback.theme,
      reciterId: validReciter,
      bookmarks: validBookmarks,
    };
  } catch {
    return fallback;
  }
}

export function usePreferences() {
  const [prefs, setPrefs] = useState<UserPreferences>(loadPreferences);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [prefs]);

  const setLastPosition = useCallback((position: ReadingPosition) => {
    const clampedPage = Math.max(1, Math.min(604, Math.round(position.page)));
    setPrefs((prev) => ({
      ...prev,
      lastPosition: {
        page: clampedPage,
        surah: position.surah,
        verse: position.verse,
      },
    }));
  }, []);

  const setNavMode = useCallback((navMode: NavMode) => {
    setPrefs((prev) => ({ ...prev, navMode }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const setReciterId = useCallback((reciterId: string) => {
    if (!RECITERS.some((r) => r.id === reciterId)) return;
    setPrefs((prev) => ({ ...prev, reciterId }));
  }, []);

  const toggleBookmark = useCallback((item: BookmarkItem) => {
    setPrefs((prev) => {
      const exists = prev.bookmarks.some(
        (b) => b.surah === item.surah && b.verse === item.verse && b.page === item.page
      );
      if (exists) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter(
            (b) => !(b.surah === item.surah && b.verse === item.verse && b.page === item.page)
          ),
        };
      }
      return {
        ...prev,
        bookmarks: [item, ...prev.bookmarks],
      };
    });
  }, []);

  const removeBookmark = useCallback((item: BookmarkItem) => {
    setPrefs((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter(
        (b) => !(b.surah === item.surah && b.verse === item.verse && b.page === item.page)
      ),
    }));
  }, []);

  const isBookmarked = useCallback(
    (item: BookmarkItem) =>
      prefs.bookmarks.some(
        (b) => b.surah === item.surah && b.verse === item.verse && b.page === item.page
      ),
    [prefs.bookmarks]
  );

  return {
    prefs,
    setLastPosition,
    setNavMode,
    toggleTheme,
    setReciterId,
    toggleBookmark,
    removeBookmark,
    isBookmarked,
  };
}
