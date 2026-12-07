import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  Home,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Palette,
  Play,
  Rows3,
  X,
} from 'lucide-react';
import {
  TOTAL_PAGES,
  getSurahById,
  getSurahForPage,
} from '../data/quranMetadata';
import {
  fetchChapterUthmaniVerses,
  type ChapterUthmaniVerse,
} from '../services/quranApi';
import type {
  BookmarkItem,
  NavMode,
  ReadingPosition,
  ThemeMode,
} from '../types/quran';
import { MushafPage } from './MushafPage';
import { TajweedGuideModal } from './TajweedGuideModal';

const RecitationChecker = lazy(() =>
  import('./RecitationChecker').then((mod) => ({ default: mod.RecitationChecker }))
);

interface MushafReaderViewProps {
  position: ReadingPosition;
  navMode: NavMode;
  theme: ThemeMode;
  bookmarks: BookmarkItem[];
  playingVerseKey: string | null;
  canVerseSync: boolean;
  isFullscreen: boolean;
  onUpdatePosition: (pos: ReadingPosition) => void;
  onSetNavMode: (mode: NavMode) => void;
  onToggleBookmark: (item: BookmarkItem) => void;
  onPlayFromVerse: (surahId: number, verseNumber: number) => void;
  onSetRangeStart: (surahId: number, verseNumber: number) => void;
  onSetRangeEnd: (surahId: number, verseNumber: number) => void;
  onToggleFullscreen: () => void;
  onExitFullscreen: () => void;
  onBackHome: () => void;
}

export function MushafReaderView({
  position,
  navMode,
  theme,
  bookmarks,
  playingVerseKey,
  canVerseSync,
  isFullscreen,
  onUpdatePosition,
  onSetNavMode,
  onToggleBookmark,
  onPlayFromVerse,
  onSetRangeStart,
  onSetRangeEnd,
  onToggleFullscreen,
  onExitFullscreen,
  onBackHome,
}: MushafReaderViewProps) {
  const [jumpValue, setJumpValue] = useState<string>(String(position.page));
  const [selectedVerse, setSelectedVerse] = useState<{
    verseKey: string;
    surahId: number;
    verseNumber: number;
    pageNumber: number;
    textUthmani: string;
  } | null>(null);
  const [copiedVerseKey, setCopiedVerseKey] = useState<string | null>(null);
  const [isTajweedGuideOpen, setIsTajweedGuideOpen] = useState<boolean>(false);
  const [isRecitationOpen, setIsRecitationOpen] = useState<boolean>(false);
  const [recitationStart, setRecitationStart] = useState<{
    surahId: number;
    verseNumber: number;
  }>({
    surahId: position.surah,
    verseNumber: position.verse,
  });
  const [showRecitationVerses, setShowRecitationVerses] = useState<boolean>(false);
  const [recitationVerses, setRecitationVerses] = useState<ChapterUthmaniVerse[]>([]);
  const [recitationVersesLoading, setRecitationVersesLoading] = useState<boolean>(false);
  const [recitationVersesError, setRecitationVersesError] = useState<string | null>(null);
  const [spreadMode, setSpreadMode] = useState<'single' | 'double'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'double' : 'single'
  );

  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const isProgrammaticScroll = useRef<boolean>(false);
  const lastInternalPageRef = useRef<number>(position.page);

  useEffect(() => {
    setJumpValue(String(position.page));
  }, [position.page]);

  const currentSurah = getSurahForPage(position.page);
  const isTwoPageSpread = navMode === 'horizontal' && spreadMode === 'double';

  // RTL book spread: odd page on right, even page on left
  const rightSpreadPage = position.page % 2 === 1 ? position.page : position.page - 1;
  const leftSpreadPage = rightSpreadPage + 1 <= TOTAL_PAGES ? rightSpreadPage + 1 : null;

  const goToPage = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, targetPage));
    const surah = getSurahForPage(clamped);
    lastInternalPageRef.current = clamped;
    setJumpValue(String(clamped));
    onUpdatePosition({
      page: clamped,
      surah: surah.id,
      verse: 1,
    });

    if (navMode === 'vertical') {
      isProgrammaticScroll.current = true;
      const el = pageRefs.current.get(clamped);
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 250);
    }
  };

  const stepPage = (direction: 'next' | 'prev') => {
    const step = isTwoPageSpread ? 2 : 1;
    const base = isTwoPageSpread ? rightSpreadPage : position.page;
    if (direction === 'next') {
      goToPage(Math.min(TOTAL_PAGES, base + step));
    } else {
      goToPage(Math.max(1, base - step));
    }
  };

  // Keyboard shortcuts: Escape closes checker first, then fullscreen; Left/Right arrows turn pages
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isRecitationOpen) {
          e.preventDefault();
          setIsRecitationOpen(false);
          return;
        }
        if (isFullscreen && !isTajweedGuideOpen) {
          onExitFullscreen();
          return;
        }
        return;
      }
      if (navMode !== 'horizontal' || isTajweedGuideOpen || isRecitationOpen) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPage('next');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPage('prev');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Scroll to current page when switching into vertical mode
  useEffect(() => {
    if (navMode !== 'vertical') return;
    isProgrammaticScroll.current = true;
    const timer = window.setTimeout(() => {
      const el = pageRefs.current.get(position.page);
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 200);
    }, 30);
    return () => window.clearTimeout(timer);
  }, [navMode]);

  // Scroll smoothly if position.page changes externally (e.g., audio auto page-turn) in vertical mode
  useEffect(() => {
    if (navMode !== 'vertical') {
      lastInternalPageRef.current = position.page;
      return;
    }
    if (lastInternalPageRef.current === position.page) return;
    lastInternalPageRef.current = position.page;
    isProgrammaticScroll.current = true;
    const el = pageRefs.current.get(position.page);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const timer = window.setTimeout(() => {
      isProgrammaticScroll.current = false;
    }, 350);
    return () => window.clearTimeout(timer);
  }, [navMode, position.page]);

  // Track active page while scrolling in vertical mode
  useEffect(() => {
    if (navMode !== 'vertical') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScroll.current) return;
        let bestPage: number | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const p = Number((entry.target as HTMLElement).dataset.page);
            if (p >= 1 && p <= TOTAL_PAGES) {
              bestRatio = entry.intersectionRatio;
              bestPage = p;
            }
          }
        }
        if (bestPage !== null && bestPage !== position.page) {
          const surah = getSurahForPage(bestPage);
          lastInternalPageRef.current = bestPage;
          onUpdatePosition({
            page: bestPage,
            surah: surah.id,
            verse: 1,
          });
        }
      },
      { threshold: [0.25, 0.55] }
    );

    pageRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navMode, position.page, onUpdatePosition]);

  const handleJumpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(jumpValue.trim());
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= TOTAL_PAGES) {
      goToPage(parsed);
    }
  };

  const handleSelectVerse = (
    verseKey: string,
    surahId: number,
    verseNumber: number,
    pageNum: number,
    textUthmani: string
  ) => {
    setSelectedVerse((prev) =>
      prev?.verseKey === verseKey
        ? null
        : { verseKey, surahId, verseNumber, pageNumber: pageNum, textUthmani }
    );
    onUpdatePosition({
      page: pageNum,
      surah: surahId,
      verse: verseNumber,
    });
  };

  const handleCopySelectedVerse = async () => {
    if (!selectedVerse) return;
    const text = selectedVerse.textUthmani
      ? `${selectedVerse.textUthmani} ﴿${selectedVerse.verseNumber}﴾`
      : `سورة ${getSurahById(selectedVerse.surahId).name} - آية ${selectedVerse.verseNumber}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedVerseKey(selectedVerse.verseKey);
      window.setTimeout(() => setCopiedVerseKey(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const isPageBookmarked = (pageNum: number) =>
    bookmarks.some((b) => b.page === pageNum);

  const activeBookmarked = isPageBookmarked(position.page);

  const handleOpenRecitation = () => {
    const start = selectedVerse
      ? { surahId: selectedVerse.surahId, verseNumber: selectedVerse.verseNumber }
      : { surahId: position.surah, verseNumber: position.verse };
    setRecitationStart(start);
    setShowRecitationVerses(false);
    setRecitationVersesError(null);
    setIsRecitationOpen(true);
  };

  useEffect(() => {
    if (!isRecitationOpen || !showRecitationVerses) return;
    let cancelled = false;
    setRecitationVersesLoading(true);
    setRecitationVersesError(null);

    fetchChapterUthmaniVerses(recitationStart.surahId)
      .then((verses) => {
        if (cancelled) return;
        setRecitationVerses(verses);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRecitationVersesError(
          err instanceof Error ? err.message : 'تعذر تحميل نص الآيات.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setRecitationVersesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isRecitationOpen, showRecitationVerses, recitationStart.surahId]);

  const recitationToAyah = getSurahById(recitationStart.surahId).versesCount;
  const visibleRecitationVerses = recitationVerses.filter(
    (v) =>
      v.verseNumber >= recitationStart.verseNumber &&
      v.verseNumber <= recitationToAyah
  );

  const areaHeightClass = isFullscreen
    ? 'h-[100dvh]'
    : 'h-[calc(100dvh-7.5rem)]';

  const singlePageWidthClass = isFullscreen
    ? 'w-[min(calc(100vw-0.5rem),calc((100dvh-0.5rem)*0.68))]'
    : 'w-[min(calc(100vw-0.5rem),calc((100dvh-8rem)*0.68))]';

  const doubleSpreadWidthClass = isFullscreen
    ? 'w-[min(calc(100vw-0.5rem),calc((100dvh-0.5rem)*1.37))]'
    : 'w-[min(calc(100vw-0.5rem),calc((100dvh-8rem)*1.37))]';

  const verticalPageWidthClass = isFullscreen
    ? 'w-[min(calc(100vw-0.5rem),calc((100dvh-1rem)*0.68))]'
    : 'w-[min(calc(100vw-0.5rem),calc((100dvh-8.5rem)*0.68))]';

  return (
    <main className="relative w-full max-w-none overflow-x-hidden px-0 py-0">
      {/* Compact Floating Top Reader Controls */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-1.5 ${
          isFullscreen ? 'top-1' : 'top-[3.55rem]'
        }`}
      >
        <section
          aria-label="أدوات القارئ"
          className="pointer-events-auto flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-lg border border-[#D8D0C1]/85 bg-[#FAF7F0]/90 px-1.5 py-0.5 text-[11px] shadow-sm backdrop-blur-md dark:border-[#323840]/85 dark:bg-[#14171B]/90"
        >
          {/* Compact Horizontal / Vertical Toggle */}
          <div
            role="group"
            aria-label="وضع التصفح"
            className="inline-flex shrink-0 rounded-md border border-[#E5DFD3] bg-[#F3EFE6] p-0.5 dark:border-[#262A30] dark:bg-[#111315]"
          >
            <button
              type="button"
              onClick={() => onSetNavMode('horizontal')}
              aria-pressed={navMode === 'horizontal'}
              title="عرض أفقي"
              className={`flex h-6 items-center gap-1 rounded px-1.5 font-medium whitespace-nowrap cursor-pointer ${
                navMode === 'horizontal'
                  ? 'bg-[#1E5631] text-white dark:bg-[#166534]'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              <Columns2 className="h-3 w-3" aria-hidden="true" />
              <span>أفقي</span>
            </button>
            <button
              type="button"
              onClick={() => onSetNavMode('vertical')}
              aria-pressed={navMode === 'vertical'}
              title="عرض عمودي"
              className={`flex h-6 items-center gap-1 rounded px-1.5 font-medium whitespace-nowrap cursor-pointer ${
                navMode === 'vertical'
                  ? 'bg-[#1E5631] text-white dark:bg-[#166534]'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              <Rows3 className="h-3 w-3" aria-hidden="true" />
              <span>عمودي</span>
            </button>
          </div>

          {/* 1-Page / 2-Page Spread Toggle (Horizontal Mode) */}
          {navMode === 'horizontal' && (
            <button
              type="button"
              onClick={() => setSpreadMode((prev) => (prev === 'double' ? 'single' : 'double'))}
              aria-pressed={spreadMode === 'double'}
              title={spreadMode === 'double' ? 'التبديل إلى صفحة واحدة' : 'التبديل إلى صفحتين'}
              className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
            >
              {spreadMode === 'double' ? (
                <>
                  <BookOpen className="h-3 w-3 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
                  <span className="hidden sm:inline">صفحة واحدة</span>
                </>
              ) : (
                <>
                  <Columns2 className="h-3 w-3 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
                  <span className="hidden sm:inline">صفحتين</span>
                </>
              )}
            </button>
          )}

          {/* Direct Page Jump */}
          <form onSubmit={handleJumpSubmit} className="flex shrink-0 items-center gap-1">
            <input
              type="number"
              min={1}
              max={TOTAL_PAGES}
              inputMode="numeric"
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              aria-label="الانتقال إلى صفحة"
              className="h-7 w-12 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-1 text-center text-[11px] font-medium tabular-nums text-[#1C1917] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF]"
            />
            <button
              type="submit"
              className="h-7 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
            >
              انتقال
            </button>
          </form>

          {/* Tajweed Guide */}
          <button
            type="button"
            onClick={() => setIsTajweedGuideOpen(true)}
            title="دليل التجويد"
            aria-label="دليل التجويد"
            className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
          >
            <Palette className="h-3 w-3 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
            <span className="hidden md:inline">دليل التجويد</span>
          </button>

          {/* Recitation Checker */}
          <button
            type="button"
            onClick={handleOpenRecitation}
            title="تسميع"
            aria-label="تسميع"
            className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
          >
            <Mic className="h-3 w-3 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
            <span className="hidden md:inline">تسميع</span>
          </button>

          {/* Bookmark Toggle */}
          <button
            type="button"
            onClick={() =>
              onToggleBookmark({
                surah: currentSurah.id,
                verse: position.verse,
                page: position.page,
              })
            }
            aria-pressed={activeBookmarked}
            aria-label={activeBookmarked ? 'محفوظة' : 'حفظ علامة'}
            title={activeBookmarked ? 'محفوظة' : 'حفظ علامة'}
            className={`flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeBookmarked
                ? 'border-[#1E5631] bg-[#1E5631] text-white dark:border-[#166534] dark:bg-[#166534]'
                : 'border-[#D8D0C1] bg-[#FAF7F0] text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B]'
            }`}
          >
            <Bookmark className="h-3 w-3" aria-hidden="true" />
            <span className="hidden md:inline">{activeBookmarked ? 'محفوظة' : 'حفظ علامة'}</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            className={`flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isFullscreen
                ? 'border-[#1E5631] bg-[#1E5631] text-white dark:border-[#166534] dark:bg-[#166534]'
                : 'border-[#D8D0C1] bg-[#FAF7F0] text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B]'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">إنهاء ملء الشاشة</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3 w-3 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
                <span className="hidden sm:inline">ملء الشاشة</span>
              </>
            )}
          </button>

          {/* Quick Home Return when Header is hidden in Fullscreen */}
          {isFullscreen && (
            <button
              type="button"
              onClick={onBackHome}
              aria-label="العودة للفهرس"
              title="العودة للفهرس"
              className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#D8D0C1] bg-[#FAF7F0] px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
            >
              <Home className="h-3 w-3" aria-hidden="true" />
              <span className="hidden md:inline">الفهرس</span>
            </button>
          )}
        </section>
      </div>

      {/* Mushaf Outer Container (100vw centered, fixed vertical aspect-ratio per page) */}
      {navMode === 'horizontal' ? (
        <section
          aria-label="عرض الصفحات الأفقي"
          className={`flex w-full ${areaHeightClass} items-center justify-center overflow-hidden p-1`}
        >
          {isTwoPageSpread ? (
            <div className={`flex ${doubleSpreadWidthClass} items-center justify-center gap-1.5`}>
              {/* Right Page in RTL Book Spread (odd page) */}
              <div className="flex flex-1 min-w-0 aspect-[68/100]">
                <MushafPage
                  pageNumber={rightSpreadPage}
                  theme={theme}
                  selectedVerseKey={selectedVerse?.verseKey ?? null}
                  playingVerseKey={playingVerseKey}
                  isPageBookmarked={isPageBookmarked(rightSpreadPage)}
                  onSelectVerse={handleSelectVerse}
                  onToggleBookmark={onToggleBookmark}
                />
              </div>

              {/* Left Page in RTL Book Spread (even page) */}
              {leftSpreadPage && (
                <div className="flex flex-1 min-w-0 aspect-[68/100]">
                  <MushafPage
                    pageNumber={leftSpreadPage}
                    theme={theme}
                    selectedVerseKey={selectedVerse?.verseKey ?? null}
                    playingVerseKey={playingVerseKey}
                    isPageBookmarked={isPageBookmarked(leftSpreadPage)}
                    onSelectVerse={handleSelectVerse}
                    onToggleBookmark={onToggleBookmark}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className={`flex ${singlePageWidthClass} aspect-[68/100]`}>
              <MushafPage
                pageNumber={position.page}
                theme={theme}
                selectedVerseKey={selectedVerse?.verseKey ?? null}
                playingVerseKey={playingVerseKey}
                isPageBookmarked={isPageBookmarked(position.page)}
                onSelectVerse={handleSelectVerse}
                onToggleBookmark={onToggleBookmark}
              />
            </div>
          )}
        </section>
      ) : (
        /* Windowed Virtualized Vertical Scroll Mode — 100vw container, centered 68:100 pages */
        <section aria-label="عرض التمرير العمودي" className="flex w-full flex-col items-center gap-3 p-1">
          {Array.from({ length: TOTAL_PAGES }, (_, idx) => {
            const p = idx + 1;
            const withinWindow = Math.abs(p - position.page) <= 2;

            return (
              <div
                key={p}
                data-page={p}
                ref={(el) => {
                  if (el) {
                    pageRefs.current.set(p, el);
                  } else {
                    pageRefs.current.delete(p);
                  }
                }}
                className={`flex ${verticalPageWidthClass} aspect-[68/100]`}
              >
                {withinWindow ? (
                  <MushafPage
                    pageNumber={p}
                    theme={theme}
                    selectedVerseKey={selectedVerse?.verseKey ?? null}
                    playingVerseKey={playingVerseKey}
                    isPageBookmarked={isPageBookmarked(p)}
                    onSelectVerse={handleSelectVerse}
                    onToggleBookmark={onToggleBookmark}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => goToPage(p)}
                    className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-[#EAE3D5] bg-[#FAF7F0]/70 p-6 text-center text-sm text-[#78716C] hover:bg-[#F3EFE6] dark:border-[#24282E] dark:bg-[#16191D]/60 dark:text-[#A8A29E] dark:hover:bg-[#181B1F] cursor-pointer"
                  >
                    <span className="font-mushaf-title text-lg font-bold text-[#1C1917] dark:text-[#ECE8DF]">
                      سورة {getSurahForPage(p).name}
                    </span>
                    <span className="tabular-nums">صفحة {p}</span>
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Floating Bottom Stack: Selected Verse Actions + Compact Page Turn Controls */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center gap-1.5 px-2 ${
          isFullscreen ? 'bottom-2' : 'bottom-[4.25rem]'
        }`}
      >
        {selectedVerse && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[#D8D0C1]/90 bg-[#FAF7F0]/94 px-2.5 py-1 text-[11px] shadow-md backdrop-blur-md dark:border-[#323840]/90 dark:bg-[#14171B]/94">
            <span className="font-semibold text-[#1C1917] tabular-nums dark:text-[#ECE8DF]">
              سورة {getSurahById(selectedVerse.surahId).name} · آية {selectedVerse.verseNumber}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {canVerseSync && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onPlayFromVerse(selectedVerse.surahId, selectedVerse.verseNumber)
                    }
                    className="flex h-7 items-center gap-1 rounded bg-[#1E5631] px-2 text-white hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>تشغيل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetRangeStart(selectedVerse.surahId, selectedVerse.verseNumber)
                    }
                    className="h-7 rounded px-1.5 text-[#1E5631] hover:bg-[#1E5631]/10 dark:text-[#34D399] dark:hover:bg-[#34D399]/10 cursor-pointer"
                  >
                    بداية النطاق
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetRangeEnd(selectedVerse.surahId, selectedVerse.verseNumber)
                    }
                    className="h-7 rounded px-1.5 text-[#1E5631] hover:bg-[#1E5631]/10 dark:text-[#34D399] dark:hover:bg-[#34D399]/10 cursor-pointer"
                  >
                    نهاية النطاق
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleCopySelectedVerse}
                className="flex h-7 items-center gap-1 rounded px-1.5 text-[#1E5631] hover:bg-[#1E5631]/10 dark:text-[#34D399] dark:hover:bg-[#34D399]/10 cursor-pointer"
              >
                {copiedVerseKey === selectedVerse.verseKey ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleOpenRecitation}
                className="flex h-7 items-center gap-1 rounded px-1.5 text-[#1E5631] hover:bg-[#1E5631]/10 dark:text-[#34D399] dark:hover:bg-[#34D399]/10 cursor-pointer"
              >
                <Mic className="h-3 w-3" aria-hidden="true" />
                <span>تسميع من هنا</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark({
                    surah: selectedVerse.surahId,
                    verse: selectedVerse.verseNumber,
                    page: selectedVerse.pageNumber,
                  })
                }
                className="flex h-7 items-center gap-1 rounded px-1.5 text-[#1E5631] hover:bg-[#1E5631]/10 dark:text-[#34D399] dark:hover:bg-[#34D399]/10 cursor-pointer"
              >
                <Bookmark className="h-3 w-3" aria-hidden="true" />
                <span>حفظ</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedVerse(null)}
                aria-label="إغلاق شريط الآية"
                className="flex h-7 w-7 items-center justify-center rounded text-[#57534E] hover:bg-[#EBE5D9] dark:text-[#A8A29E] dark:hover:bg-[#22262B] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {navMode === 'horizontal' && (
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-[#D8D0C1]/80 bg-[#FAF7F0]/85 px-1.5 py-0.5 text-[11px] opacity-85 shadow-sm backdrop-blur-md transition-opacity hover:opacity-100 dark:border-[#323840]/80 dark:bg-[#14171B]/85">
            <button
              type="button"
              disabled={(isTwoPageSpread ? rightSpreadPage : position.page) <= 1}
              onClick={() => stepPage('prev')}
              className="flex h-7 items-center gap-1 rounded px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] disabled:pointer-events-none disabled:opacity-35 dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>السابقة</span>
            </button>

            <span className="px-1.5 text-[11px] font-medium tabular-nums text-[#57534E] dark:text-[#A8A29E]">
              {isTwoPageSpread && leftSpreadPage
                ? `${rightSpreadPage}–${leftSpreadPage}`
                : position.page}{' '}
              / {TOTAL_PAGES}
            </span>

            <button
              type="button"
              disabled={
                isTwoPageSpread
                  ? (leftSpreadPage ?? rightSpreadPage) >= TOTAL_PAGES
                  : position.page >= TOTAL_PAGES
              }
              onClick={() => stepPage('next')}
              className="flex h-7 items-center gap-1 rounded px-2 font-medium text-[#1C1917] hover:bg-[#EBE5D9] disabled:pointer-events-none disabled:opacity-35 dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
            >
              <span>التالية</span>
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <TajweedGuideModal
        isOpen={isTajweedGuideOpen}
        onClose={() => setIsTajweedGuideOpen(false)}
      />

      {isRecitationOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recitation-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setIsRecitationOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#E5DFD3] bg-[#FAF7F0] shadow-xl sm:rounded-2xl dark:border-[#262A30] dark:bg-[#181B1F]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-3.5 dark:border-[#262A30]">
              <h2
                id="recitation-modal-title"
                className="font-mushaf-title text-xl font-bold text-[#1C1917] dark:text-[#ECE8DF]"
              >
                التسميع — سورة {getSurahById(recitationStart.surahId).name}
              </h2>
              <button
                type="button"
                onClick={() => setIsRecitationOpen(false)}
                aria-label="إغلاق نافذة التسميع"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#57534E] transition-colors hover:bg-[#EBE5D9] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#22262B] dark:hover:text-[#ECE8DF] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
              <Suspense
                fallback={
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F0] p-6 text-xs text-[#57534E] dark:border-[#262A30] dark:bg-[#16191D] dark:text-[#A8A29E]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>جاري تحميل أداة التسميع...</span>
                  </div>
                }
              >
                <RecitationChecker
                  surah={recitationStart.surahId}
                  fromAyah={recitationStart.verseNumber}
                  toAyah={recitationToAyah}
                />
              </Suspense>

              <div className="rounded-xl border border-[#E5DFD3] bg-[#F3EFE6]/70 p-3.5 dark:border-[#262A30] dark:bg-[#14171B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                    نص الآيات برواية حفص (من الآية {recitationStart.verseNumber} إلى {recitationToAyah})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRecitationVerses((prev) => !prev)}
                    aria-expanded={showRecitationVerses}
                    className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
                  >
                    {showRecitationVerses ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إخفاء الآيات</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إظهار الآيات</span>
                      </>
                    )}
                  </button>
                </div>

                {showRecitationVerses && (
                  <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] p-3.5 dark:border-[#262A30] dark:bg-[#16191D]">
                    {recitationVersesLoading ? (
                      <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>جاري تحميل نص الآيات...</span>
                      </div>
                    ) : recitationVersesError ? (
                      <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                        {recitationVersesError}
                      </p>
                    ) : visibleRecitationVerses.length > 0 ? (
                      <p
                        dir="rtl"
                        className="font-mushaf-title text-lg leading-[2.2] text-[#1C1917] dark:text-[#ECE8DF]"
                      >
                        {visibleRecitationVerses.map((v) => (
                          <span key={v.verseKey}>
                            {v.textUthmani}{' '}
                            <span className="mx-0.5 text-sm font-semibold text-[#1E5631] tabular-nums dark:text-[#34D399]">
                              ﴿{v.verseNumber}﴾
                            </span>{' '}
                          </span>
                        ))}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
