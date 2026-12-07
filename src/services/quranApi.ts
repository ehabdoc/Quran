import { TOTAL_PAGES, getSurahById } from '../data/quranMetadata';
import type {
  MushafLineSlot,
  MushafPageData,
  MushafVerseSummary,
  MushafWord,
} from '../types/quran';

interface ApiWord {
  id: number;
  position: number;
  char_type_name: string;
  code_v2?: string;
  text?: string;
  text_uthmani?: string;
  line_number?: number;
  v2_page?: number;
}

interface ApiVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  page_number: number;
  juz_number: number;
  hizb_number: number;
  text_uthmani: string;
  words: ApiWord[];
}

interface ApiByPageResponse {
  verses: ApiVerse[];
}

const API_BASE = 'https://api.quran.com/api/v4';
const MAX_CACHE_ENTRIES = 60;

// Session-only LRU caches (never persisted offline per Quran Foundation terms)
const rawPageCache = new Map<number, ApiVerse[]>();
const inflightRequests = new Map<number, Promise<ApiVerse[]>>();
const builtPageCache = new Map<number, MushafPageData>();

function setBounded<K, V>(map: Map<K, V>, key: K, value: V) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, value);
}

async function fetchRawByPage(page: number): Promise<ApiVerse[]> {
  if (page < 1 || page > TOTAL_PAGES) return [];

  const cached = rawPageCache.get(page);
  if (cached) {
    setBounded(rawPageCache, page, cached);
    return cached;
  }

  const pending = inflightRequests.get(page);
  if (pending) return pending;

  const url = `${API_BASE}/verses/by_page/${page}?words=true&per_page=100&word_fields=code_v2,v2_page,line_number,text_uthmani&fields=text_uthmani,page_number,juz_number,hizb_number`;

  const req = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`فشل تحميل الصفحة ${page} (HTTP ${res.status})`);
      }
      const data = (await res.json()) as ApiByPageResponse;
      const verses = Array.isArray(data.verses) ? data.verses : [];
      setBounded(rawPageCache, page, verses);
      return verses;
    })
    .finally(() => {
      inflightRequests.delete(page);
    });

  inflightRequests.set(page, req);
  return req;
}

export async function fetchMushafPage(page: number): Promise<MushafPageData> {
  const clamped = Math.max(1, Math.min(TOTAL_PAGES, page));
  const cachedBuilt = builtPageCache.get(clamped);
  if (cachedBuilt) {
    setBounded(builtPageCache, clamped, cachedBuilt);
    return cachedBuilt;
  }

  const primaryVerses = await fetchRawByPage(clamped);

  // api.quran.com filters /verses/by_page/{p} by v1_page, whereas code_v2 and line_number follow v2_page.
  // On a few Juz Amma pages (582-604), some lines shift across page boundaries between v1_page and v2_page.
  const candidateVerses: ApiVerse[] = [...primaryVerses];
  const needsNeighborMerge =
    clamped >= 580 ||
    primaryVerses.some((v) => v.words.some((w) => w.v2_page !== undefined && w.v2_page !== clamped));

  if (needsNeighborMerge) {
    const neighborPromises: Promise<ApiVerse[]>[] = [];
    if (clamped > 1) neighborPromises.push(fetchRawByPage(clamped - 1));
    if (clamped < TOTAL_PAGES) neighborPromises.push(fetchRawByPage(clamped + 1));
    const neighbors = await Promise.all(neighborPromises);
    for (const nv of neighbors) {
      for (const v of nv) {
        if (!candidateVerses.some((existing) => existing.verse_key === v.verse_key)) {
          candidateVerses.push(v);
        }
      }
    }
  }

  // Sort verses in canonical Quran order
  candidateVerses.sort((a, b) => a.id - b.id);

  // Extract words belonging strictly to v2_page === clamped
  const wordsByLine = new Map<number, MushafWord[]>();
  const verseSummaryMap = new Map<string, MushafVerseSummary>();
  const surahStartLines = new Map<number, number>();
  const surahIdsSet = new Set<number>();

  for (const v of candidateVerses) {
    const [surahIdStr, verseNumStr] = v.verse_key.split(':');
    const surahId = Number(surahIdStr);
    const verseNumber = Number(verseNumStr);

    const matchingWords = v.words.filter((w) => (w.v2_page ?? v.page_number) === clamped);
    if (matchingWords.length === 0) continue;

    surahIdsSet.add(surahId);
    if (!verseSummaryMap.has(v.verse_key)) {
      verseSummaryMap.set(v.verse_key, {
        verseKey: v.verse_key,
        surahId,
        verseNumber,
        pageNumber: clamped,
        juzNumber: v.juz_number,
        hizbNumber: v.hizb_number,
        textUthmani: v.text_uthmani,
      });
    }

    for (const w of matchingWords) {
      const lineNum = w.line_number ?? 1;
      if (verseNumber === 1 && w.position === 1 && !surahStartLines.has(surahId)) {
        surahStartLines.set(surahId, lineNum);
      }

      const charType: MushafWord['charType'] =
        w.char_type_name === 'end'
          ? 'end'
          : w.char_type_name === 'pause'
            ? 'pause'
            : 'word';

      const mappedWord: MushafWord = {
        id: w.id,
        position: w.position,
        charType,
        codeV2: w.code_v2 || w.text || '',
        textUthmani: w.text_uthmani || '',
        lineNumber: lineNum,
        v2Page: w.v2_page ?? clamped,
        verseKey: v.verse_key,
        surahId,
        verseNumber,
      };

      const arr = wordsByLine.get(lineNum);
      if (arr) {
        arr.push(mappedWord);
      } else {
        wordsByLine.set(lineNum, [mappedWord]);
      }
    }
  }

  // Place Surah headers and Bismillah lines according to Madinah Mushaf rules
  const headerByLine = new Map<number, { surahId: number; surahName: string }>();
  const bismillahByLine = new Map<number, number>();

  for (const [surahId, firstVerseLine] of surahStartLines.entries()) {
    const surahMeta = getSurahById(surahId);
    if (surahId === 1) {
      // Al-Fatiha: Verse 1:1 IS Bismillah on line 2, so line 1 is Surah Header only
      headerByLine.set(1, { surahId, surahName: surahMeta.name });
    } else if (surahId === 9) {
      // At-Tawbah: No Bismillah; Surah Header sits directly above line 2
      if (firstVerseLine - 1 >= 1) {
        headerByLine.set(firstVerseLine - 1, { surahId, surahName: surahMeta.name });
      }
    } else {
      // Standard Surah with Bismillah
      if (firstVerseLine - 1 >= 1) {
        bismillahByLine.set(firstVerseLine - 1, surahId);
      }
      if (firstVerseLine - 2 >= 1) {
        headerByLine.set(firstVerseLine - 2, { surahId, surahName: surahMeta.name });
      }
    }
  }

  // Handle rare edge case where a Surah header sits on line 15 of page P because Surah verse 1 starts on line 2 of page P+1
  if (!wordsByLine.has(15) && !headerByLine.has(15) && !bismillahByLine.has(15) && clamped < TOTAL_PAGES) {
    const nextSurahStartingHere = Array.from({ length: 114 }, (_, i) => i + 1).find((id) => {
      const s = getSurahById(id);
      return s.startPage === clamped + 1 && id !== 9 && id !== 1;
    });
    if (nextSurahStartingHere) {
      // Check lazily if page P+1 starts its verse 1 on line 2 (header on line 15 of P)
      const nextRaw = rawPageCache.get(clamped + 1);
      const firstWordNext = nextRaw?.[0]?.words?.[0];
      if (firstWordNext && firstWordNext.line_number === 2) {
        const meta = getSurahById(nextSurahStartingHere);
        headerByLine.set(15, { surahId: meta.id, surahName: meta.name });
      }
    }
  }

  const lines: MushafLineSlot[] = [];
  const maxLines = clamped <= 2 ? 8 : 15;

  for (let lineNum = 1; lineNum <= maxLines; lineNum++) {
    const header = headerByLine.get(lineNum);
    if (header) {
      lines.push({
        kind: 'surah-header',
        lineNumber: lineNum,
        surahId: header.surahId,
        surahName: header.surahName,
      });
      continue;
    }

    const bismillahSurahId = bismillahByLine.get(lineNum);
    if (bismillahSurahId) {
      lines.push({
        kind: 'bismillah',
        lineNumber: lineNum,
        surahId: bismillahSurahId,
      });
      continue;
    }

    const lineWords = wordsByLine.get(lineNum);
    if (lineWords && lineWords.length > 0) {
      lines.push({
        kind: 'words',
        lineNumber: lineNum,
        words: lineWords,
      });
    } else {
      lines.push({
        kind: 'empty',
        lineNumber: lineNum,
      });
    }
  }

  const verses = Array.from(verseSummaryMap.values());
  const firstVerse = verses[0];

  const pageData: MushafPageData = {
    pageNumber: clamped,
    juzNumber: firstVerse?.juzNumber ?? 1,
    hizbNumber: firstVerse?.hizbNumber ?? 1,
    surahIds: Array.from(surahIdsSet),
    verses,
    lines,
    isCenteredPage: clamped === 1 || clamped === 2,
  };

  setBounded(builtPageCache, clamped, pageData);
  return pageData;
}

export interface ChapterUthmaniVerse {
  verseNumber: number;
  verseKey: string;
  textUthmani: string;
}

interface ApiByChapterResponse {
  verses?: Array<{
    verse_number: number;
    verse_key: string;
    text_uthmani?: string;
  }>;
  pagination?: {
    total_pages?: number;
  };
}

const chapterUthmaniCache = new Map<number, ChapterUthmaniVerse[]>();
const chapterInflightRequests = new Map<number, Promise<ChapterUthmaniVerse[]>>();

async function fetchChapterUthmaniPage(
  surahId: number,
  page: number
): Promise<ApiByChapterResponse> {
  const url = `${API_BASE}/verses/by_chapter/${surahId}?per_page=50&page=${page}&fields=text_uthmani`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`تعذر تحميل آيات السورة ${surahId} (HTTP ${res.status})`);
  }
  return (await res.json()) as ApiByChapterResponse;
}

export async function fetchChapterUthmaniVerses(
  surahId: number
): Promise<ChapterUthmaniVerse[]> {
  const safeSurah = Math.max(1, Math.min(114, Math.round(surahId)));
  const cached = chapterUthmaniCache.get(safeSurah);
  if (cached) {
    setBounded(chapterUthmaniCache, safeSurah, cached);
    return cached;
  }

  const pending = chapterInflightRequests.get(safeSurah);
  if (pending) return pending;

  const req = fetchChapterUthmaniPage(safeSurah, 1)
    .then(async (firstPage) => {
      const totalPages = Math.max(1, firstPage.pagination?.total_pages ?? 1);
      const allResponses: ApiByChapterResponse[] = [firstPage];

      if (totalPages > 1) {
        const restPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, idx) =>
            fetchChapterUthmaniPage(safeSurah, idx + 2)
          )
        );
        allResponses.push(...restPages);
      }

      const verses: ChapterUthmaniVerse[] = [];
      for (const pageData of allResponses) {
        if (!Array.isArray(pageData.verses)) continue;
        for (const v of pageData.verses) {
          verses.push({
            verseNumber: v.verse_number,
            verseKey: v.verse_key,
            textUthmani: v.text_uthmani || '',
          });
        }
      }

      verses.sort((a, b) => a.verseNumber - b.verseNumber);
      setBounded(chapterUthmaniCache, safeSurah, verses);
      return verses;
    })
    .finally(() => {
      chapterInflightRequests.delete(safeSurah);
    });

  chapterInflightRequests.set(safeSurah, req);
  return req;
}

export function prefetchAdjacentPages(page: number) {
  const targets = [page - 1, page + 1, page + 2].filter(
    (p) => p >= 1 && p <= TOTAL_PAGES && !builtPageCache.has(p)
  );
  for (const target of targets) {
    fetchMushafPage(target).catch(() => {
      // Ignore background prefetch errors
    });
  }
}
