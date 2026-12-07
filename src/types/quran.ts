export type ThemeMode = 'light' | 'dark';
export type NavMode = 'horizontal' | 'vertical';

export type ReciterCapability = 'verse-synced' | 'surah-only';

export interface SurahMeta {
  id: number;
  name: string;
  versesCount: number;
  startPage: number;
  endPage: number;
  revelationPlace: 'makkah' | 'madinah';
}

export interface JuzMeta {
  id: number;
  startSurah: number;
  startVerse: number;
  startPage: number;
}

export interface HizbMeta {
  id: number;
  juzId: number;
  startSurah: number;
  startVerse: number;
  startPage: number;
}

export interface ReciterInfo {
  id: string;
  name: string;
  style: string;
  riwayah: string;
  capability: ReciterCapability;
  note?: string;
}

export interface ReadingPosition {
  page: number;
  surah: number;
  verse: number;
}

export interface BookmarkItem {
  surah: number;
  verse: number;
  page: number;
}

export interface UserPreferences {
  lastPosition: ReadingPosition;
  navMode: NavMode;
  theme: ThemeMode;
  reciterId: string;
  bookmarks: BookmarkItem[];
}

export interface MushafWord {
  id: number;
  position: number;
  charType: 'word' | 'end' | 'pause';
  codeV2: string;
  textUthmani: string;
  lineNumber: number;
  v2Page: number;
  verseKey: string;
  surahId: number;
  verseNumber: number;
}

export interface MushafVerseSummary {
  verseKey: string;
  surahId: number;
  verseNumber: number;
  pageNumber: number;
  juzNumber: number;
  hizbNumber: number;
  textUthmani: string;
}

export type MushafLineSlot =
  | { kind: 'surah-header'; lineNumber: number; surahId: number; surahName: string }
  | { kind: 'bismillah'; lineNumber: number; surahId: number }
  | { kind: 'words'; lineNumber: number; words: MushafWord[] }
  | { kind: 'empty'; lineNumber: number };

export interface MushafPageData {
  pageNumber: number;
  juzNumber: number;
  hizbNumber: number;
  surahIds: number[];
  verses: MushafVerseSummary[];
  lines: MushafLineSlot[];
  isCenteredPage: boolean;
}

