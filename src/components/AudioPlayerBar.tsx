import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  JUZS,
  RECITERS,
  SURAHS,
  getJuzForPage,
  getReciterById,
  getSurahById,
} from '../data/quranMetadata';
import {
  getJuzEndPosition,
  type AudioPlayerState,
  type PlaybackRange,
} from '../hooks/useAudioPlayer';

interface AudioPlayerBarProps {
  state: AudioPlayerState;
  reciterId: string;
  currentPage: number;
  onSelectReciter: (id: string) => void;
  onTogglePlayPause: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSeek: (seconds: number) => void;
  onApplyRange: (range: PlaybackRange, startImmediately?: boolean) => void;
  onUpdateVerseRepeat: (count: number) => void;
  onUpdateRangeRepeat: (count: number) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function AudioPlayerBar({
  state,
  reciterId,
  currentPage,
  onSelectReciter,
  onTogglePlayPause,
  onNextTrack,
  onPrevTrack,
  onSeek,
  onApplyRange,
  onUpdateVerseRepeat,
  onUpdateRangeRepeat,
}: AudioPlayerBarProps) {
  const [expanded, setExpanded] = useState(false);

  // Local draft fields for custom range & juz range pickers
  const [startSurah, setStartSurah] = useState(state.range.startSurah);
  const [startVerse, setStartVerse] = useState(state.range.startVerse);
  const [endSurah, setEndSurah] = useState(state.range.endSurah);
  const [endVerse, setEndVerse] = useState(state.range.endVerse);
  const [juzFrom, setJuzFrom] = useState(() => getJuzForPage(currentPage).id);
  const [juzTo, setJuzTo] = useState(() => getJuzForPage(currentPage).id);

  useEffect(() => {
    setStartSurah(state.range.startSurah);
    setStartVerse(state.range.startVerse);
    setEndSurah(state.range.endSurah);
    setEndVerse(state.range.endVerse);
  }, [state.range]);

  const reciter = getReciterById(reciterId);
  const isVerseSynced = reciter.capability === 'verse-synced';
  const currentSurahMeta = getSurahById(state.currentSurah);
  const startSurahMeta = getSurahById(startSurah);
  const endSurahMeta = getSurahById(endSurah);

  const progressPct =
    state.durationSec > 0 ? Math.min(100, (state.currentTimeSec / state.durationSec) * 100) : 0;

  const handleApplyCurrentSurah = () => {
    const surahMeta = getSurahById(state.currentSurah);
    onApplyRange(
      {
        mode: 'surah',
        startSurah: surahMeta.id,
        startVerse: 1,
        endSurah: surahMeta.id,
        endVerse: surahMeta.versesCount,
      },
      true
    );
  };

  const handleApplyJuzRange = () => {
    const fromId = Math.min(juzFrom, juzTo);
    const toId = Math.max(juzFrom, juzTo);
    const startJuz = JUZS[fromId - 1];
    const endPos = getJuzEndPosition(toId);
    onApplyRange(
      {
        mode: 'juz',
        startSurah: startJuz.startSurah,
        startVerse: startJuz.startVerse,
        endSurah: endPos.surah,
        endVerse: endPos.verse,
      },
      true
    );
  };

  const handleApplyCustomRange = () => {
    onApplyRange(
      {
        mode: 'custom',
        startSurah,
        startVerse: Math.max(1, Math.min(startSurahMeta.versesCount, startVerse)),
        endSurah,
        endVerse: Math.max(1, Math.min(endSurahMeta.versesCount, endVerse)),
      },
      true
    );
  };

  const handleResetContinuous = () => {
    onApplyRange(
      {
        mode: 'continuous',
        startSurah: 1,
        startVerse: 1,
        endSurah: 114,
        endVerse: 6,
      },
      false
    );
  };

  return (
    <section
      aria-label="مشغل التلاوة الصوتية"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DFD7C8] bg-[#FAF7F0]/96 backdrop-blur-md shadow-lg dark:border-[#262A30] dark:bg-[#14171B]/96"
    >
      {/* Thin top progress line in collapsed state */}
      <div className="h-0.5 w-full bg-[#E5DFD3] dark:bg-[#262A30]">
        <div
          className="h-full bg-[#1E5631] transition-[width] duration-150 dark:bg-[#34D399]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Expanded Settings & Range Drawer */}
      {expanded && (
        <div className="mx-auto max-h-[70vh] max-w-6xl space-y-4 overflow-y-auto border-b border-[#E5DFD3] px-4 py-4 sm:px-6 lg:px-8 dark:border-[#262A30]">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#F87171]/30 dark:bg-[#2A1515] dark:text-[#FCA5A5]"
            >
              {state.error}
            </div>
          )}

          {/* Seekable Progress Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
              <span>{formatTime(state.currentTimeSec)}</span>
              <span>{formatTime(state.durationSec)}</span>
            </div>
            <input
              type="range"
              dir="ltr"
              min={0}
              max={state.durationSec || 100}
              step={0.5}
              value={Math.min(state.currentTimeSec, state.durationSec || 100)}
              onChange={(e) => onSeek(Number(e.target.value))}
              disabled={state.durationSec <= 0}
              aria-label="شريط التقدم الصوتي"
              className="h-2 w-full cursor-pointer accent-[#1E5631] dark:accent-[#34D399]"
            />
          </div>

          {/* Reciter Selection */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="player-reciter-select"
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#ECE8DF]"
              >
                القارئ
              </label>
              <select
                id="player-reciter-select"
                value={reciterId}
                onChange={(e) => onSelectReciter(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-3 text-xs font-medium text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.style} · {r.riwayah})
                  </option>
                ))}
              </select>
              {!isVerseSynced && (
                <p className="text-[11px] text-[#9A3412] dark:text-[#FBBF24]">
                  بث السورة كاملة فقط برواية الدوري عن أبي عمرو — تمييز الآيات وتكرارها ونطاق الآيات غير متاح لهذا القارئ.
                </p>
              )}
            </div>

            {/* Repetition Controls (Verse-Synced Reciters Only) */}
            {isVerseSynced && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="verse-repeat-select"
                    className="flex items-center gap-1 text-xs font-semibold text-[#1C1917] dark:text-[#ECE8DF]"
                  >
                    <Repeat className="h-3.5 w-3.5 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
                    <span>تكرار الآية</span>
                  </label>
                  <select
                    id="verse-repeat-select"
                    value={state.verseRepeatCount}
                    onChange={(e) => onUpdateVerseRepeat(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-2.5 text-xs font-medium tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  >
                    {[1, 2, 3, 5, 7, 10, 15, 20].map((n) => (
                      <option key={n} value={n}>
                        {n === 1 ? 'بدون تكرار (مرة واحدة)' : `${n} مرات`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="range-repeat-select"
                    className="flex items-center gap-1 text-xs font-semibold text-[#1C1917] dark:text-[#ECE8DF]"
                  >
                    <Repeat className="h-3.5 w-3.5 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
                    <span>تكرار النطاق</span>
                  </label>
                  <select
                    id="range-repeat-select"
                    value={state.rangeRepeatCount}
                    onChange={(e) => onUpdateRangeRepeat(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-2.5 text-xs font-medium tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  >
                    {[1, 2, 3, 5, 7, 10, 15, 20].map((n) => (
                      <option key={n} value={n}>
                        {n === 1 ? 'بدون تكرار (مرة واحدة)' : `${n} مرات`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Recitation Range Controls (Verse-Synced Reciters Only) */}
          {isVerseSynced && (
            <div className="space-y-3 rounded-xl border border-[#E5DFD3] bg-[#F3EFE6]/60 p-3 dark:border-[#262A30] dark:bg-[#181B1F]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
                  نطاق التلاوة:
                  <span className="mr-1.5 font-normal text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                    {state.range.mode === 'continuous'
                      ? 'المصحف كاملاً (تلاوة متواصلة)'
                      : `من ${getSurahById(state.range.startSurah).name} (${state.range.startVerse}) إلى ${getSurahById(state.range.endSurah).name} (${state.range.endVerse})`}
                  </span>
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetContinuous}
                    className="min-h-[32px] rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
                  >
                    المصحف كاملاً
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCurrentSurah}
                    className="min-h-[32px] rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
                  >
                    السورة الحالية ({currentSurahMeta.name})
                  </button>
                </div>
              </div>

              {/* Juz / Multi-Juz Quick Range */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DFD3] pt-2.5 text-xs dark:border-[#262A30]">
                <span className="text-[#57534E] dark:text-[#A8A29E]">نطاق الأجزاء:</span>
                <select
                  aria-label="من الجزء"
                  value={juzFrom}
                  onChange={(e) => setJuzFrom(Number(e.target.value))}
                  className="h-9 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-xs tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                >
                  {JUZS.map((j) => (
                    <option key={j.id} value={j.id}>
                      من الجزء {j.id}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="إلى الجزء"
                  value={juzTo}
                  onChange={(e) => setJuzTo(Number(e.target.value))}
                  className="h-9 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-xs tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                >
                  {JUZS.map((j) => (
                    <option key={j.id} value={j.id}>
                      إلى الجزء {j.id}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleApplyJuzRange}
                  className="min-h-[36px] rounded-md bg-[#1E5631] px-3 py-1 text-xs font-medium text-white hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
                >
                  تشغيل الأجزاء
                </button>
              </div>

              {/* Custom Start & End Surah/Verse Pickers */}
              <div className="grid grid-cols-1 gap-2 border-t border-[#E5DFD3] pt-2.5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end dark:border-[#262A30]">
                <div>
                  <label className="mb-1 block text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    من سورة
                  </label>
                  <select
                    value={startSurah}
                    onChange={(e) => {
                      const nextS = Number(e.target.value);
                      setStartSurah(nextS);
                      setStartVerse(1);
                      if (endSurah < nextS) {
                        setEndSurah(nextS);
                        setEndVerse(getSurahById(nextS).versesCount);
                      }
                    }}
                    className="h-9 w-full rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-xs text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  >
                    {SURAHS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}. {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    من آية
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={startSurahMeta.versesCount}
                    value={startVerse}
                    onChange={(e) => setStartVerse(Number(e.target.value) || 1)}
                    className="h-9 w-full rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-center text-xs tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    إلى سورة
                  </label>
                  <select
                    value={endSurah}
                    onChange={(e) => {
                      const nextE = Number(e.target.value);
                      setEndSurah(nextE);
                      setEndVerse(getSurahById(nextE).versesCount);
                    }}
                    className="h-9 w-full rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-xs text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  >
                    {SURAHS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}. {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    إلى آية
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={endSurahMeta.versesCount}
                    value={endVerse}
                    onChange={(e) => setEndVerse(Number(e.target.value) || 1)}
                    className="h-9 w-full rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 text-center text-xs tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleApplyCustomRange}
                  className="h-9 rounded-md bg-[#1E5631] px-3 text-xs font-medium text-white hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
                >
                  تطبيق النطاق
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Persistent Compact Bottom Bar */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Track Info */}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
            <span>سورة {currentSurahMeta.name}</span>
            {isVerseSynced && state.currentVerse ? (
              <span className="tabular-nums text-[#1E5631] dark:text-[#34D399]">
                {' '}· آية {state.currentVerse}
              </span>
            ) : (
              <span className="text-xs font-normal text-[#57534E] dark:text-[#A8A29E]">
                {' '}· السورة كاملة
              </span>
            )}
          </div>
          <div className="truncate text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span>{reciter.name}</span>
            <span aria-hidden="true"> · </span>
            <span>{reciter.style}</span>
            {isVerseSynced && state.verseRepeatCount > 1 && (
              <span className="tabular-nums"> · تكرار الآية ×{state.verseRepeatCount}</span>
            )}
            {isVerseSynced && state.rangeRepeatCount > 1 && (
              <span className="tabular-nums"> · تكرار النطاق ×{state.rangeRepeatCount}</span>
            )}
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label={isVerseSynced ? 'الآية السابقة' : 'السورة السابقة'}
            title={isVerseSynced ? 'الآية السابقة' : 'السورة السابقة'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#57534E] transition-colors hover:bg-[#EBE5D9] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#22262B] dark:hover:text-[#ECE8DF] cursor-pointer"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={state.isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#1E5631] text-white transition-colors hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
          >
            {state.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : state.isPlaying ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5 translate-x-[-1px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNextTrack}
            aria-label={isVerseSynced ? 'الآية التالية' : 'السورة التالية'}
            title={isVerseSynced ? 'الآية التالية' : 'السورة التالية'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#57534E] transition-colors hover:bg-[#EBE5D9] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#22262B] dark:hover:text-[#ECE8DF] cursor-pointer"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'تصغير المشغل' : 'توسيع إعدادات المشغل'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E5DFD3] bg-[#F3EFE6] text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
