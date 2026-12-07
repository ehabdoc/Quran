import { useCallback, useEffect, useRef, useState } from 'react';
import { JUZS, SURAHS, getReciterById, getSurahById } from '../data/quranMetadata';
import {
  fetchSurahAudio,
  getVersePageNumber,
  type SurahAudioData,
  type VerseTimestamp,
} from '../services/audioApi';

export type RangeMode = 'continuous' | 'surah' | 'juz' | 'custom';

export interface PlaybackRange {
  mode: RangeMode;
  startSurah: number;
  startVerse: number;
  endSurah: number;
  endVerse: number;
}

export interface AudioPlayerState {
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  currentSurah: number;
  currentVerse: number | null;
  playingVerseKey: string | null;
  currentTimeSec: number;
  durationSec: number;
  range: PlaybackRange;
  verseRepeatCount: number;
  rangeRepeatCount: number;
  verseRepeatRemaining: number;
  rangeRepeatRemaining: number;
}

interface UseAudioPlayerOptions {
  reciterId: string;
  activeSurah: number;
  activeVerse: number;
  onVerseChanged?: (surahId: number, verseNumber: number, pageNumber: number | null) => void;
}

export function getJuzEndPosition(juzId: number): { surah: number; verse: number } {
  if (juzId >= 30) return { surah: 114, verse: 6 };
  const nextJuz = JUZS[juzId]; // 0-indexed, so index juzId is Juz (juzId + 1)
  if (nextJuz.startVerse > 1) {
    return { surah: nextJuz.startSurah, verse: nextJuz.startVerse - 1 };
  }
  const prevSurah = getSurahById(nextJuz.startSurah - 1);
  return { surah: prevSurah.id, verse: prevSurah.versesCount };
}

function comparePositions(s1: number, v1: number, s2: number, v2: number): number {
  if (s1 !== s2) return s1 - s2;
  return v1 - v2;
}

function getNextVersePosition(surah: number, verse: number): { surah: number; verse: number } {
  const meta = getSurahById(surah);
  if (verse < meta.versesCount) {
    return { surah, verse: verse + 1 };
  }
  const nextSurah = surah >= 114 ? 1 : surah + 1;
  return { surah: nextSurah, verse: 1 };
}

function getPrevVersePosition(surah: number, verse: number): { surah: number; verse: number } {
  if (verse > 1) {
    return { surah, verse: verse - 1 };
  }
  const prevSurahId = surah <= 1 ? 114 : surah - 1;
  const prevMeta = getSurahById(prevSurahId);
  return { surah: prevSurahId, verse: prevMeta.versesCount };
}

export function useAudioPlayer({
  reciterId,
  activeSurah,
  activeVerse,
  onVerseChanged,
}: UseAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioDataRef = useRef<SurahAudioData | null>(null);
  const onVerseChangedRef = useRef(onVerseChanged);
  onVerseChangedRef.current = onVerseChanged;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentSurah, setCurrentSurah] = useState<number>(activeSurah);
  const [currentVerse, setCurrentVerse] = useState<number | null>(activeVerse);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);

  const [range, setRange] = useState<PlaybackRange>({
    mode: 'continuous',
    startSurah: 1,
    startVerse: 1,
    endSurah: 114,
    endVerse: 6,
  });

  // Repetition disabled (1 = once) by default per spec
  const [verseRepeatCount, setVerseRepeatCount] = useState<number>(1);
  const [rangeRepeatCount, setRangeRepeatCount] = useState<number>(1);
  const [verseRepeatRemaining, setVerseRepeatRemaining] = useState<number>(1);
  const [rangeRepeatRemaining, setRangeRepeatRemaining] = useState<number>(1);

  // Refs synced for high-frequency timeupdate handler
  const stateRef = useRef({
    reciterId,
    currentSurah,
    currentVerse,
    range,
    verseRepeatCount,
    rangeRepeatCount,
    verseRepeatRemaining,
    rangeRepeatRemaining,
  });
  stateRef.current = {
    reciterId,
    currentSurah,
    currentVerse,
    range,
    verseRepeatCount,
    rangeRepeatCount,
    verseRepeatRemaining,
    rangeRepeatRemaining,
  };

  const seekLockUntilRef = useRef<number>(0);
  const trackedVerseRef = useRef<{ surah: number; verse: number } | null>(null);
  const loadRequestIdRef = useRef<number>(0);

  // Initialize single HTMLAudioElement
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.playbackRate = 1;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  const notifyVersePage = useCallback((surahId: number, verseNum: number) => {
    getVersePageNumber(surahId, verseNum).then((pageNum) => {
      onVerseChangedRef.current?.(surahId, verseNum, pageNum);
    });
  }, []);

  const loadAndPlayPosition = useCallback(
    async (
      targetReciterId: string,
      surahId: number,
      verseNumber: number | null,
      autoPlay: boolean
    ) => {
      const audio = audioRef.current;
      if (!audio) return;

      const reqId = ++loadRequestIdRef.current;
      const reciter = getReciterById(targetReciterId);

      setIsLoading(true);
      setError(null);
      setCurrentSurah(surahId);
      setCurrentVerse(reciter.capability === 'verse-synced' ? (verseNumber ?? 1) : null);

      try {
        const data = await fetchSurahAudio(targetReciterId, surahId);
        if (reqId !== loadRequestIdRef.current) return;

        const prevData = audioDataRef.current;
        const isSameStream =
          prevData &&
          prevData.audioUrl === data.audioUrl &&
          audio.src === data.audioUrl &&
          audio.readyState >= 1;

        audioDataRef.current = data;

        const targetTs =
          reciter.capability === 'verse-synced' && verseNumber
            ? data.timestamps.find((t) => t.verseNumber === verseNumber) ?? data.timestamps[0]
            : null;

        const seekSec = targetTs ? targetTs.fromMs / 1000 : 0;

        if (targetTs) {
          trackedVerseRef.current = { surah: surahId, verse: targetTs.verseNumber };
          setCurrentVerse(targetTs.verseNumber);
          notifyVersePage(surahId, targetTs.verseNumber);
        } else {
          trackedVerseRef.current = null;
          setCurrentVerse(null);
          if (reciter.capability === 'surah-only') {
            const surahStartPage = getSurahById(surahId).startPage;
            onVerseChangedRef.current?.(surahId, 1, surahStartPage);
          }
        }

        if (!isSameStream) {
          audio.pause();
          audio.src = data.audioUrl;
          audio.playbackRate = 1;
          setCurrentTimeSec(seekSec);

          await new Promise<void>((resolve, reject) => {
            const onLoaded = () => {
              cleanup();
              resolve();
            };
            const onErr = () => {
              cleanup();
              reject(new Error('تعذر تحميل ملف التلاوة الصوتية'));
            };
            const cleanup = () => {
              audio.removeEventListener('loadedmetadata', onLoaded);
              audio.removeEventListener('error', onErr);
            };
            audio.addEventListener('loadedmetadata', onLoaded);
            audio.addEventListener('error', onErr);
            audio.load();
          });

          if (reqId !== loadRequestIdRef.current) return;
          setDurationSec(Number.isFinite(audio.duration) ? audio.duration : 0);
        }

        seekLockUntilRef.current = performance.now() + 260;
        audio.currentTime = seekSec;
        setCurrentTimeSec(seekSec);

        if (autoPlay) {
          audio.playbackRate = 1;
          await audio.play();
          if (reqId === loadRequestIdRef.current) {
            setIsPlaying(true);
          }
        }
      } catch (err: unknown) {
        if (reqId !== loadRequestIdRef.current) return;
        setIsPlaying(false);
        setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تشغيل التلاوة');
      } finally {
        if (reqId === loadRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [notifyVersePage]
  );

  // If user switches reciter while loaded or playing
  const prevReciterRef = useRef(reciterId);
  useEffect(() => {
    if (prevReciterRef.current === reciterId) return;
    const wasPlaying = isPlaying;
    prevReciterRef.current = reciterId;
    const reciter = getReciterById(reciterId);

    if (reciter.capability === 'surah-only') {
      // Clear verse repetition/highlighting when switching to Noreen
      setVerseRepeatCount(1);
      setRangeRepeatCount(1);
      setVerseRepeatRemaining(1);
      setRangeRepeatRemaining(1);
      setRange({
        mode: 'continuous',
        startSurah: 1,
        startVerse: 1,
        endSurah: 114,
        endVerse: 6,
      });
    }

    if (audioDataRef.current || wasPlaying) {
      loadAndPlayPosition(
        reciterId,
        currentSurah,
        reciter.capability === 'verse-synced' ? (currentVerse ?? 1) : null,
        wasPlaying
      );
    }
  }, [reciterId, isPlaying, currentSurah, currentVerse, loadAndPlayPosition]);

  // Audio element event listeners (timeupdate, ended, play/pause)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const findTimestampForMs = (
      timestamps: VerseTimestamp[],
      ms: number
    ): VerseTimestamp | null => {
      if (timestamps.length === 0) return null;
      for (const ts of timestamps) {
        if (ms >= ts.fromMs && ms < ts.toMs) return ts;
      }
      // Fallback: last verse whose start <= ms
      for (let i = timestamps.length - 1; i >= 0; i--) {
        if (ms >= timestamps[i].fromMs) return timestamps[i];
      }
      return timestamps[0];
    };

    const advanceAfterSurahOrRange = () => {
      const s = stateRef.current;
      const reciter = getReciterById(s.reciterId);

      // Surah-only continuous playback (114 -> 1 wrap)
      if (reciter.capability === 'surah-only') {
        const nextSurah = s.currentSurah >= 114 ? 1 : s.currentSurah + 1;
        loadAndPlayPosition(s.reciterId, nextSurah, null, true);
        return;
      }

      const activeTracked = trackedVerseRef.current ?? {
        surah: s.currentSurah,
        verse: s.currentVerse ?? 1,
      };

      // Check range completion at end of surah/audio
      if (
        s.range.mode !== 'continuous' &&
        comparePositions(
          activeTracked.surah,
          activeTracked.verse,
          s.range.endSurah,
          s.range.endVerse
        ) >= 0
      ) {
        if (s.rangeRepeatRemaining > 1) {
          const nextRemaining = s.rangeRepeatRemaining - 1;
          setRangeRepeatRemaining(nextRemaining);
          setVerseRepeatRemaining(s.verseRepeatCount);
          loadAndPlayPosition(s.reciterId, s.range.startSurah, s.range.startVerse, true);
          return;
        }
        // Range repetitions completed -> transition to normal sequential playback
        const afterEnd = getNextVersePosition(s.range.endSurah, s.range.endVerse);
        setRange({
          mode: 'continuous',
          startSurah: 1,
          startVerse: 1,
          endSurah: 114,
          endVerse: 6,
        });
        setVerseRepeatCount(1);
        setRangeRepeatCount(1);
        setVerseRepeatRemaining(1);
        setRangeRepeatRemaining(1);
        loadAndPlayPosition(s.reciterId, afterEnd.surah, afterEnd.verse, true);
        return;
      }

      // Normal continuous transition across Surahs (114 -> 1 wraparound)
      const nextPos = getNextVersePosition(activeTracked.surah, activeTracked.verse);
      setVerseRepeatRemaining(s.verseRepeatCount);
      loadAndPlayPosition(s.reciterId, nextPos.surah, nextPos.verse, true);
    };

    const handleTimeUpdate = () => {
      setCurrentTimeSec(audio.currentTime);
      if (Number.isFinite(audio.duration)) {
        setDurationSec(audio.duration);
      }

      const data = audioDataRef.current;
      const s = stateRef.current;
      const reciter = getReciterById(s.reciterId);

      if (reciter.capability !== 'verse-synced' || !data || data.timestamps.length === 0) {
        return;
      }

      if (performance.now() < seekLockUntilRef.current) {
        return;
      }

      const ms = audio.currentTime * 1000;
      const tracked = trackedVerseRef.current;

      if (tracked) {
        const trackedTs = data.timestamps.find((t) => t.verseNumber === tracked.verse);
        if (trackedTs && ms >= trackedTs.toMs - 45) {
          // 1. Per-verse repetition check
          if (s.verseRepeatRemaining > 1) {
            const nextVerseRep = s.verseRepeatRemaining - 1;
            setVerseRepeatRemaining(nextVerseRep);
            seekLockUntilRef.current = performance.now() + 220;
            audio.currentTime = trackedTs.fromMs / 1000;
            setCurrentTimeSec(trackedTs.fromMs / 1000);
            return;
          }

          // 2. Range boundary check
          if (
            s.range.mode !== 'continuous' &&
            comparePositions(tracked.surah, tracked.verse, s.range.endSurah, s.range.endVerse) >= 0
          ) {
            if (s.rangeRepeatRemaining > 1) {
              setRangeRepeatRemaining(s.rangeRepeatRemaining - 1);
              setVerseRepeatRemaining(s.verseRepeatCount);
              loadAndPlayPosition(s.reciterId, s.range.startSurah, s.range.startVerse, true);
              return;
            }
            // Repetitions finished -> continue normal sequential playback
            const afterEnd = getNextVersePosition(s.range.endSurah, s.range.endVerse);
            setRange({
              mode: 'continuous',
              startSurah: 1,
              startVerse: 1,
              endSurah: 114,
              endVerse: 6,
            });
            setVerseRepeatCount(1);
            setRangeRepeatCount(1);
            setVerseRepeatRemaining(1);
            setRangeRepeatRemaining(1);
            if (afterEnd.surah === s.currentSurah) {
              const nextTs = data.timestamps.find((t) => t.verseNumber === afterEnd.verse);
              if (nextTs) {
                trackedVerseRef.current = { surah: afterEnd.surah, verse: afterEnd.verse };
                setCurrentVerse(afterEnd.verse);
                notifyVersePage(afterEnd.surah, afterEnd.verse);
                return;
              }
            }
            loadAndPlayPosition(s.reciterId, afterEnd.surah, afterEnd.verse, true);
            return;
          }

          // 3. Move tracking to next verse in same Surah (or let natural audio continue if aligned)
          const surahMeta = getSurahById(s.currentSurah);
          if (tracked.verse < surahMeta.versesCount) {
            const nextVerseNum = tracked.verse + 1;
            const nextTs = data.timestamps.find((t) => t.verseNumber === nextVerseNum);
            if (nextTs) {
              trackedVerseRef.current = { surah: s.currentSurah, verse: nextVerseNum };
              setVerseRepeatRemaining(s.verseRepeatCount);
              setCurrentVerse(nextVerseNum);
              notifyVersePage(s.currentSurah, nextVerseNum);
              if (s.verseRepeatCount > 1 && Math.abs(ms - nextTs.fromMs) > 250) {
                seekLockUntilRef.current = performance.now() + 220;
                audio.currentTime = nextTs.fromMs / 1000;
              }
              return;
            }
          }
        }
      }

      // Sync tracked verse when user drags progress bar manually
      const detected = findTimestampForMs(data.timestamps, ms);
      if (
        detected &&
        (!tracked || tracked.surah !== detected.surahId || tracked.verse !== detected.verseNumber)
      ) {
        trackedVerseRef.current = { surah: detected.surahId, verse: detected.verseNumber };
        setCurrentVerse(detected.verseNumber);
        notifyVersePage(detected.surahId, detected.verseNumber);
      }
    };

    const handleEnded = () => {
      advanceAfterSurahOrRange();
    };

    const handlePause = () => {
      if (!audio.ended) setIsPlaying(false);
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
    };
  }, [loadAndPlayPosition, notifyVersePage]);

  const togglePlayPause = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const reciter = getReciterById(reciterId);

    // If audio is already loaded for the current reciter, resume cleanly
    if (audioDataRef.current && audioDataRef.current.reciterId === reciterId && audio.src) {
      try {
        audio.playbackRate = 1;
        await audio.play();
        setIsPlaying(true);
      } catch {
        setError('تعذر بدء التشغيل الصوتي، يرجى المحاولة مرة أخرى');
      }
      return;
    }

    // Start fresh from currently displayed Surah & Verse (or range start if custom range active)
    const startSurah =
      range.mode !== 'continuous' && reciter.capability === 'verse-synced'
        ? range.startSurah
        : activeSurah;
    const startVerse =
      range.mode !== 'continuous' && reciter.capability === 'verse-synced'
        ? range.startVerse
        : activeVerse;

    setVerseRepeatRemaining(verseRepeatCount);
    setRangeRepeatRemaining(rangeRepeatCount);
    await loadAndPlayPosition(
      reciterId,
      startSurah,
      reciter.capability === 'verse-synced' ? startVerse : null,
      true
    );
  }, [
    isPlaying,
    reciterId,
    range,
    activeSurah,
    activeVerse,
    verseRepeatCount,
    rangeRepeatCount,
    loadAndPlayPosition,
  ]);

  const playFromVerse = useCallback(
    async (surahId: number, verseNumber: number) => {
      const reciter = getReciterById(reciterId);
      setVerseRepeatRemaining(verseRepeatCount);
      setRangeRepeatRemaining(rangeRepeatCount);
      await loadAndPlayPosition(
        reciterId,
        surahId,
        reciter.capability === 'verse-synced' ? verseNumber : null,
        true
      );
    },
    [reciterId, verseRepeatCount, rangeRepeatCount, loadAndPlayPosition]
  );

  const playSurah = useCallback(
    async (surahId: number) => {
      const reciter = getReciterById(reciterId);
      setVerseRepeatRemaining(verseRepeatCount);
      setRangeRepeatRemaining(rangeRepeatCount);
      await loadAndPlayPosition(
        reciterId,
        surahId,
        reciter.capability === 'verse-synced' ? 1 : null,
        true
      );
    },
    [reciterId, verseRepeatCount, rangeRepeatCount, loadAndPlayPosition]
  );

  const nextTrack = useCallback(async () => {
    const reciter = getReciterById(reciterId);
    if (reciter.capability === 'surah-only') {
      const nextS = currentSurah >= 114 ? 1 : currentSurah + 1;
      await loadAndPlayPosition(reciterId, nextS, null, true);
      return;
    }
    const baseVerse = currentVerse ?? 1;
    const next = getNextVersePosition(currentSurah, baseVerse);
    setVerseRepeatRemaining(verseRepeatCount);
    await loadAndPlayPosition(reciterId, next.surah, next.verse, true);
  }, [reciterId, currentSurah, currentVerse, verseRepeatCount, loadAndPlayPosition]);

  const prevTrack = useCallback(async () => {
    const reciter = getReciterById(reciterId);
    if (reciter.capability === 'surah-only') {
      const prevS = currentSurah <= 1 ? 114 : currentSurah - 1;
      await loadAndPlayPosition(reciterId, prevS, null, true);
      return;
    }
    const baseVerse = currentVerse ?? 1;
    const prev = getPrevVersePosition(currentSurah, baseVerse);
    setVerseRepeatRemaining(verseRepeatCount);
    await loadAndPlayPosition(reciterId, prev.surah, prev.verse, true);
  }, [reciterId, currentSurah, currentVerse, verseRepeatCount, loadAndPlayPosition]);

  const seekToTime = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(durationSec || seconds, seconds));
    seekLockUntilRef.current = performance.now() + 260;
    audio.currentTime = clamped;
    setCurrentTimeSec(clamped);

    const data = audioDataRef.current;
    const reciter = getReciterById(stateRef.current.reciterId);
    if (reciter.capability === 'verse-synced' && data && data.timestamps.length > 0) {
      const ms = clamped * 1000;
      const matched =
        data.timestamps.find((t) => ms >= t.fromMs && ms < t.toMs) ??
        data.timestamps.findLast((t) => ms >= t.fromMs) ??
        data.timestamps[0];
      if (matched) {
        trackedVerseRef.current = { surah: matched.surahId, verse: matched.verseNumber };
        setCurrentVerse(matched.verseNumber);
        notifyVersePage(matched.surahId, matched.verseNumber);
      }
    }
  }, [durationSec, notifyVersePage]);

  const applyRange = useCallback(
    (nextRange: PlaybackRange, startImmediately = false) => {
      // Ensure end >= start
      if (
        comparePositions(
          nextRange.startSurah,
          nextRange.startVerse,
          nextRange.endSurah,
          nextRange.endVerse
        ) > 0
      ) {
        const endMeta = getSurahById(nextRange.startSurah);
        nextRange = {
          ...nextRange,
          endSurah: nextRange.startSurah,
          endVerse: Math.max(nextRange.startVerse, endMeta.versesCount),
        };
      }
      setRange(nextRange);
      setRangeRepeatRemaining(rangeRepeatCount);
      setVerseRepeatRemaining(verseRepeatCount);

      if (startImmediately) {
        loadAndPlayPosition(reciterId, nextRange.startSurah, nextRange.startVerse, true);
      }
    },
    [rangeRepeatCount, verseRepeatCount, reciterId, loadAndPlayPosition]
  );

  const updateVerseRepeatCount = useCallback((count: number) => {
    const valid = Math.max(1, Math.min(99, Math.round(count)));
    setVerseRepeatCount(valid);
    setVerseRepeatRemaining(valid);
  }, []);

  const updateRangeRepeatCount = useCallback((count: number) => {
    const valid = Math.max(1, Math.min(99, Math.round(count)));
    setRangeRepeatCount(valid);
    setRangeRepeatRemaining(valid);
  }, []);

  const reciter = getReciterById(reciterId);
  const playingVerseKey =
    reciter.capability === 'verse-synced' && (isPlaying || isLoading || currentTimeSec > 0) && currentVerse
      ? `${currentSurah}:${currentVerse}`
      : null;

  return {
    state: {
      isPlaying,
      isLoading,
      error,
      currentSurah,
      currentVerse,
      playingVerseKey,
      currentTimeSec,
      durationSec,
      range,
      verseRepeatCount,
      rangeRepeatCount,
      verseRepeatRemaining,
      rangeRepeatRemaining,
    } satisfies AudioPlayerState,
    surahCount: SURAHS.length,
    togglePlayPause,
    playFromVerse,
    playSurah,
    nextTrack,
    prevTrack,
    seekToTime,
    applyRange,
    updateVerseRepeatCount,
    updateRangeRepeatCount,
  };
}
