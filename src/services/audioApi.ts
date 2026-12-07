import { getReciterById } from '../data/quranMetadata';

export interface VerseTimestamp {
  verseKey: string;
  surahId: number;
  verseNumber: number;
  fromMs: number;
  toMs: number;
}

export interface SurahAudioData {
  reciterId: string;
  surahId: number;
  audioUrl: string;
  timestamps: VerseTimestamp[]; // Empty for surah-only reciters (e.g. Noreen)
}

interface QuranComTimestamp {
  verse_key: string;
  timestamp_from: number;
  timestamp_to: number;
}

interface QuranComChapterAudioResponse {
  audio_file?: {
    audio_url?: string;
    timestamps?: QuranComTimestamp[];
  };
}

interface Mp3QuranTimingItem {
  ayah: number;
  start_time: number;
  end_time: number;
}

interface QuranComVersePageResponse {
  verses?: Array<{
    verse_key: string;
    page_number: number;
  }>;
}

const QURAN_COM_RECITER_MAP: Record<string, number> = {
  'abdulbasit-mujawwad': 1,
  'abdulbasit-murattal': 2,
  shuraim: 10,
};

const MAX_AUDIO_CACHE = 24;
const surahAudioCache = new Map<string, SurahAudioData>();
const chapterVersePageCache = new Map<number, Map<string, number>>();

function setBounded<K, V>(map: Map<K, V>, key: K, val: V, limit: number) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= limit) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, val);
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export async function fetchSurahAudio(
  reciterId: string,
  surahId: number
): Promise<SurahAudioData> {
  const key = `${reciterId}:${surahId}`;
  const cached = surahAudioCache.get(key);
  if (cached) {
    setBounded(surahAudioCache, key, cached, MAX_AUDIO_CACHE);
    return cached;
  }

  const reciter = getReciterById(reciterId);

  // 1. Noreen Mohammed Siddiq (Surah-only streaming, no timestamps)
  if (reciter.id === 'noreen') {
    const result: SurahAudioData = {
      reciterId: reciter.id,
      surahId,
      audioUrl: `https://cdn.mp3quran.net/audio/noreen-siddiq/r1/${pad3(surahId)}.mp3`,
      timestamps: [],
    };
    setBounded(surahAudioCache, key, result, MAX_AUDIO_CACHE);
    return result;
  }

  // 2. Al-Zain Mohammed Ahmed (MP3Quran audio + verified ayat_timing read=13)
  if (reciter.id === 'alzain') {
    const audioUrl = `https://cdn.mp3quran.net/audio/zain-ahmad/r1/${pad3(surahId)}.mp3`;
    const res = await fetch(
      `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahId}&read=13`
    );
    if (!res.ok) {
      throw new Error(`تعذر تحميل توقيت الآيات للسورة ${surahId}`);
    }
    const raw = (await res.json()) as Mp3QuranTimingItem[];
    const timestamps: VerseTimestamp[] = (Array.isArray(raw) ? raw : [])
      .filter((item) => typeof item.ayah === 'number' && item.ayah >= 1)
      .map((item) => ({
        verseKey: `${surahId}:${item.ayah}`,
        surahId,
        verseNumber: item.ayah,
        fromMs: item.start_time,
        toMs: item.end_time,
      }))
      .sort((a, b) => a.verseNumber - b.verseNumber);

    const result: SurahAudioData = {
      reciterId: reciter.id,
      surahId,
      audioUrl,
      timestamps,
    };
    setBounded(surahAudioCache, key, result, MAX_AUDIO_CACHE);
    return result;
  }

  // 3. Quran.com Chapter Reciters (Abdul Basit Mujawwad=1, Murattal=2, Shuraim=10)
  const quranComId = QURAN_COM_RECITER_MAP[reciter.id];
  if (!quranComId) {
    throw new Error('القارئ المحدد غير متاح');
  }

  const res = await fetch(
    `https://api.quran.com/api/v4/chapter_recitations/${quranComId}/${surahId}?segments=true`
  );
  if (!res.ok) {
    throw new Error(`تعذر تحميل الصوت لسورة ${surahId} (HTTP ${res.status})`);
  }

  const data = (await res.json()) as QuranComChapterAudioResponse;
  const audioUrl = data.audio_file?.audio_url;
  if (!audioUrl) {
    throw new Error('رابط التلاوة غير متاح لهذه السورة');
  }

  const timestamps: VerseTimestamp[] = (data.audio_file?.timestamps ?? [])
    .map((ts) => {
      const [sStr, vStr] = ts.verse_key.split(':');
      return {
        verseKey: ts.verse_key,
        surahId: Number(sStr),
        verseNumber: Number(vStr),
        fromMs: ts.timestamp_from,
        toMs: ts.timestamp_to,
      };
    })
    .filter((t) => Number.isFinite(t.fromMs) && Number.isFinite(t.toMs))
    .sort((a, b) => a.verseNumber - b.verseNumber);

  const result: SurahAudioData = {
    reciterId: reciter.id,
    surahId,
    audioUrl,
    timestamps,
  };
  setBounded(surahAudioCache, key, result, MAX_AUDIO_CACHE);
  return result;
}

export async function getVersePageNumber(
  surahId: number,
  verseNumber: number
): Promise<number | null> {
  let surahMap = chapterVersePageCache.get(surahId);
  if (!surahMap) {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/verses/by_chapter/${surahId}?per_page=300&fields=page_number`
      );
      if (!res.ok) return null;
      const data = (await res.json()) as QuranComVersePageResponse;
      surahMap = new Map<string, number>();
      for (const v of data.verses ?? []) {
        surahMap.set(v.verse_key, v.page_number);
      }
      setBounded(chapterVersePageCache, surahId, surahMap, 30);
    } catch {
      return null;
    }
  }
  return surahMap.get(`${surahId}:${verseNumber}`) ?? null;
}
