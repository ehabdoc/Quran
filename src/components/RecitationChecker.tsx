import { useCallback, useEffect, useRef, useState } from 'react';
import { createTilawa, type Microphone, type Tilawa } from '@tilawa/core/web';
import type {
  CheckerEvent,
  EngineEvent,
  ErrorClass,
  PositionEvent,
  TilawaSession,
  TrackerState,
  WordRef,
} from '@tilawa/core';
import { AlertCircle, CheckCircle2, Loader2, Mic, RotateCcw, Square } from 'lucide-react';
import { getSurahById } from '../data/quranMetadata';

export interface RecitationCheckerProps {
  surah: number;
  fromAyah: number;
  toAyah: number;
}

type CheckerStatus = 'idle' | 'loading' | 'listening' | 'completed' | 'error';

const TRACKER_STATE_LABELS: Record<TrackerState, string> = {
  acquiring: 'جاري التعرّف على موضع التلاوة...',
  locked: 'متابع للتلاوة بدقة',
  ambiguous: 'موضع محتمل — واصل القراءة',
  lost: 'تم فقدان التتبع مؤقتاً',
};

const ERROR_CLASS_LABELS: Record<ErrorClass, string> = {
  wrong_word: 'كلمة غير مطابقة',
  omitted_word: 'كلمة محذوفة',
  added_word: 'كلمة زائدة',
  skipped_passage: 'تجاوز موضع',
  short_vowel: 'حركة قصيرة',
  consonant_h_ha: 'الهاء والحاء',
  consonant_ain_hamza: 'العين والهمزة',
  consonant_sad_sin: 'الصاد والسين',
  consonant_dad_dal: 'الضاد والدال',
  consonant_ta_ta: 'الطاء والتاء',
  consonant_qaf_kaf: 'القاف والكاف',
  consonant_dhal_zay: 'الذال والزاي',
  consonant_tha_sin: 'الثاء والسين',
  missing_shadda: 'تشديد ناقص',
  madd_natural: 'المد الطبيعي',
};

function formatCheckerError(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name?: unknown }).name);
    const reason =
      'reason' in err ? String((err as { reason?: unknown }).reason) : '';

    if (name === 'MicrophoneError') {
      if (reason === 'denied') {
        return 'تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.';
      }
      if (reason === 'insecure-context') {
        return 'يتطلب الميكروفون اتصالاً آمناً (HTTPS أو localhost).';
      }
      return 'تعذر العثور على ميكروفون متاح على هذا الجهاز.';
    }

    if (name === 'TilawaLoadError') {
      return 'تعذر تحميل محرك التسميع أو بيانات المرجع القرآني. تحقق من الاتصال بالإنترنت.';
    }

    if (name === 'ModelIntegrityError' || name === 'ModelBudgetError') {
      return 'تعذر التحقق من سلامة نموذج التسميع الصوتي على الجهاز.';
    }
  }

  return err instanceof Error && err.message
    ? err.message
    : 'حدث خطأ غير متوقع أثناء التسميع.';
}

export function RecitationChecker({
  surah,
  fromAyah,
  toAyah,
}: RecitationCheckerProps) {
  const surahMeta = getSurahById(surah);
  const safeSurah = surahMeta.id;
  const safeFromAyah = Math.max(1, Math.min(surahMeta.versesCount, Math.round(fromAyah)));
  const safeToAyah = Math.max(
    safeFromAyah,
    Math.min(surahMeta.versesCount, Math.round(toAyah))
  );

  const [status, setStatus] = useState<CheckerStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [trackerState, setTrackerState] = useState<TrackerState | null>(null);
  const [expectedWord, setExpectedWord] = useState<WordRef | null>(null);
  const [observedWord, setObservedWord] = useState<WordRef | null>(null);
  const [mistakes, setMistakes] = useState<CheckerEvent[]>([]);

  const tilawaRef = useRef<Tilawa | null>(null);
  const sessionRef = useRef<TilawaSession | null>(null);
  const micRef = useRef<Microphone | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const mistakesMapRef = useRef<Map<string, CheckerEvent>>(new Map());
  const mountedRef = useRef<boolean>(true);
  const runIdRef = useRef<number>(0);

  const cleanupActiveSession = useCallback(async (markCompleted: boolean) => {
    const mic = micRef.current;
    const session = sessionRef.current;
    const unsubscribe = unsubscribeRef.current;

    micRef.current = null;
    sessionRef.current = null;
    unsubscribeRef.current = null;

    if (mic) {
      try {
        await mic.stop();
      } catch {
        // Ignore microphone stop errors during cleanup
      }
    } else if (session && session.state === 'active') {
      try {
        await session.end();
      } catch {
        // Ignore already-ended session errors
      }
    }

    if (unsubscribe) {
      unsubscribe();
    }

    if (session && session.state !== 'disposed') {
      if (markCompleted) {
        const finalMistakes = session.mistakes();
        for (const item of finalMistakes) {
          mistakesMapRef.current.set(item.id, item);
        }
        if (mountedRef.current) {
          setMistakes(Array.from(mistakesMapRef.current.values()));
        }
      }
      session.dispose();
    }
  }, []);

  const handleEngineEvent = useCallback((e: EngineEvent) => {
    if (!mountedRef.current) return;

    if (e.type === 'position') {
      const posEvent: PositionEvent = e;
      setTrackerState(posEvent.state);
      setExpectedWord(posEvent.expected);
      setObservedWord(posEvent.observed[0]?.word ?? null);
      return;
    }

    if (e.type === 'checker') {
      const checkerEvent: CheckerEvent = e;
      if (
        checkerEvent.state === 'confirmed' ||
        (checkerEvent.state === 'suspected' && checkerEvent.due)
      ) {
        mistakesMapRef.current.set(checkerEvent.id, checkerEvent);
        setMistakes(Array.from(mistakesMapRef.current.values()));
      } else if (
        checkerEvent.state === 'resolved' ||
        checkerEvent.state === 'uncertain'
      ) {
        if (mistakesMapRef.current.delete(checkerEvent.id)) {
          setMistakes(Array.from(mistakesMapRef.current.values()));
        }
      }
    }
  }, []);

  const handleStart = useCallback(async () => {
    const currentRunId = ++runIdRef.current;

    await cleanupActiveSession(false);
    if (!mountedRef.current || currentRunId !== runIdRef.current) return;

    mistakesMapRef.current.clear();
    setMistakes([]);
    setTrackerState(null);
    setExpectedWord(null);
    setObservedWord(null);
    setErrorMessage(null);
    setStatus('loading');

    try {
      const tilawa = tilawaRef.current ?? (await createTilawa());
      tilawaRef.current = tilawa;

      if (!mountedRef.current || currentRunId !== runIdRef.current) {
        return;
      }

      const session = tilawa.startMemorization({
        surah: safeSurah,
        fromAyah: safeFromAyah,
        toAyah: safeToAyah,
      });
      sessionRef.current = session;

      const unsubscribe = session.subscribe((e) => {
        if (currentRunId !== runIdRef.current) return;
        handleEngineEvent(e);
      });
      unsubscribeRef.current = unsubscribe;

      const mic = await tilawa.listen(session);

      if (!mountedRef.current || currentRunId !== runIdRef.current) {
        await mic.stop();
        unsubscribe();
        session.dispose();
        return;
      }

      micRef.current = mic;
      setStatus('listening');
    } catch (err: unknown) {
      await cleanupActiveSession(false);
      if (!mountedRef.current || currentRunId !== runIdRef.current) return;
      setErrorMessage(formatCheckerError(err));
      setStatus('error');
    }
  }, [cleanupActiveSession, handleEngineEvent, safeFromAyah, safeSurah, safeToAyah]);

  const handleStop = useCallback(async () => {
    runIdRef.current++;
    await cleanupActiveSession(true);
    if (mountedRef.current) {
      setStatus('completed');
    }
  }, [cleanupActiveSession]);

  // Reset if the target passage props change while active or displaying previous results
  useEffect(() => {
    runIdRef.current++;
    void cleanupActiveSession(false);
    mistakesMapRef.current.clear();
    setMistakes([]);
    setTrackerState(null);
    setExpectedWord(null);
    setObservedWord(null);
    setErrorMessage(null);
    setStatus('idle');
  }, [safeSurah, safeFromAyah, safeToAyah, cleanupActiveSession]);

  // Dispose Tilawa ONNX engine and active microphone cleanly on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current++;
      void cleanupActiveSession(false).finally(() => {
        const instance = tilawaRef.current;
        tilawaRef.current = null;
        void instance?.dispose();
      });
    };
  }, [cleanupActiveSession]);

  const displayWord = observedWord ?? expectedWord;

  return (
    <section
      dir="rtl"
      aria-label="مدقق التسميع والحفظ"
      className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F0] p-4 sm:p-5 text-[#1C1917] shadow-xs dark:border-[#262A30] dark:bg-[#16191D] dark:text-[#ECE8DF]"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#EAE3D5] pb-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#24282E]">
        <div>
          <h2 className="font-mushaf-title text-xl font-bold text-[#1C1917] dark:text-[#ECE8DF]">
            التسميع الذاتي — سورة {surahMeta.name}
          </h2>
          <p className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
            من الآية {safeFromAyah} إلى الآية {safeToAyah}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {status === 'listening' ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>إيقاف التسميع</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStart}
              disabled={status === 'loading'}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1E5631] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#164225] disabled:pointer-events-none disabled:opacity-60 dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
            >
              {status === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>جاري التهيئة...</span>
                </>
              ) : status === 'completed' || status === 'error' ? (
                <>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>إعادة التسميع</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>بدء التسميع</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Live Status & Position Tracking */}
      <div className="mt-3.5 space-y-3">
        {status === 'error' && errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#F87171]/30 dark:bg-[#2A1515] dark:text-[#FCA5A5]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {status === 'listening' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E5631]/25 bg-[#1E5631]/8 px-3.5 py-2.5 text-xs dark:border-[#34D399]/30 dark:bg-[#166534]/20">
            <div className="flex items-center gap-2 font-medium text-[#1E5631] dark:text-[#34D399]">
              <Mic className="h-4 w-4 shrink-0 animate-pulse" aria-hidden="true" />
              <span>
                {trackerState ? TRACKER_STATE_LABELS[trackerState] : 'في انتظار بدء التلاوة...'}
              </span>
            </div>

            {displayWord && (
              <span className="font-semibold text-[#1C1917] tabular-nums dark:text-[#ECE8DF]">
                الآية {displayWord.ayah} · الكلمة {displayWord.word}
              </span>
            )}
          </div>
        )}

        {status === 'completed' && (
          <div className="flex items-center gap-2 rounded-xl border border-[#1E5631]/25 bg-[#F3EFE6] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
            <span>
              {mistakes.length === 0
                ? 'انتهى التسميع دون ملاحظات مسجلة في هذا المقطع.'
                : `انتهى التسميع مع تسجيل ${mistakes.length} ملاحظة.`}
            </span>
          </div>
        )}

        {status === 'idle' && (
          <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            اضغط «بدء التسميع» لتشغيل الميكروفون ومتابعة التلاوة كلمة بكلمة على الجهاز مباشرة دون إرسال الصوت إلى أي خادم خارجي.
          </p>
        )}

        {/* Checker Events / Mistakes List */}
        {mistakes.length > 0 && (
          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
              ملاحظات التسميع ({mistakes.length})
            </h3>
            <ul className="space-y-1.5">
              {mistakes.map((item) => {
                const isConfirmed = item.state === 'confirmed';
                return (
                  <li
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      isConfirmed
                        ? 'border-[#B91C1C]/30 bg-[#FEF2F2]/80 text-[#991B1B] dark:border-[#F87171]/30 dark:bg-[#2A1515]/80 dark:text-[#FCA5A5]'
                        : 'border-[#D97706]/30 bg-[#FFFBEB] text-[#92400E] dark:border-[#FBBF24]/30 dark:bg-[#271F0F] dark:text-[#FDE68A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">
                        {ERROR_CLASS_LABELS[item.errorClass] ?? item.errorClass}
                      </span>
                      <span className="tabular-nums opacity-85">
                        الآية {item.location.ayah} · الكلمة {item.location.word}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium opacity-90">
                      {isConfirmed ? 'مؤكدة' : 'قيد المتابعة'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
