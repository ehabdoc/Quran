import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react';
import { Bookmark, RotateCcw } from 'lucide-react';
import { getJuzForPage, getSurahById, getSurahForPage } from '../data/quranMetadata';
import { ensureQcfPageFont, prefetchQcfFonts } from '../services/qcfFontLoader';
import { fetchMushafPage, prefetchAdjacentPages } from '../services/quranApi';
import type {
  BookmarkItem,
  MushafPageData,
  MushafWord,
  ThemeMode,
} from '../types/quran';

interface MushafPageProps {
  pageNumber: number;
  theme: ThemeMode;
  selectedVerseKey: string | null;
  playingVerseKey: string | null;
  isPageBookmarked: boolean;
  onSelectVerse: (
    verseKey: string,
    surahId: number,
    verseNumber: number,
    pageNumber: number,
    textUthmani: string
  ) => void;
  onToggleBookmark: (item: BookmarkItem) => void;
}

interface VerseBand {
  verseKey: string;
  kind: 'playing' | 'selected' | 'hovered';
  leftPct: number;
  widthPct: number;
}

export function MushafPage({
  pageNumber,
  theme,
  selectedVerseKey,
  playingVerseKey,
  isPageBookmarked,
  onSelectVerse,
  onToggleBookmark,
}: MushafPageProps) {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [fontReady, setFontReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredVerseKey, setHoveredVerseKey] = useState<string | null>(null);
  const [bandsByLine, setBandsByLine] = useState<Record<number, VerseBand[]>>({});

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const fallbackSurah = getSurahForPage(pageNumber);
  const fallbackJuz = getJuzForPage(pageNumber);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setFontReady(false);
    setHoveredVerseKey(null);

    Promise.all([
      fetchMushafPage(pageNumber),
      ensureQcfPageFont(pageNumber, theme),
    ])
      .then(([data]) => {
        if (cancelled) return;
        setPageData(data);
        setFontReady(true);
        prefetchAdjacentPages(pageNumber);
        prefetchQcfFonts(pageNumber, theme);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'تعذر تحميل بيانات الصفحة، تحقق من الاتصال بالإنترنت.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [pageNumber, theme]);

  const recomputeBands = useCallback(() => {
    if (!pageData || !fontReady) {
      setBandsByLine({});
      return;
    }

    const targets: Array<{ verseKey: string; kind: VerseBand['kind'] }> = [];
    if (playingVerseKey) {
      targets.push({ verseKey: playingVerseKey, kind: 'playing' });
    }
    if (selectedVerseKey && selectedVerseKey !== playingVerseKey) {
      targets.push({ verseKey: selectedVerseKey, kind: 'selected' });
    }
    if (
      hoveredVerseKey &&
      hoveredVerseKey !== playingVerseKey &&
      hoveredVerseKey !== selectedVerseKey
    ) {
      targets.push({ verseKey: hoveredVerseKey, kind: 'hovered' });
    }

    if (targets.length === 0) {
      setBandsByLine((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }

    const nextBands: Record<number, VerseBand[]> = {};

    lineRefs.current.forEach((lineEl, lineNumber) => {
      if (!lineEl.isConnected) return;
      const lineRect = lineEl.getBoundingClientRect();
      if (lineRect.width <= 0) return;

      const wordEls = Array.from(lineEl.querySelectorAll<HTMLElement>('[data-verse]'));
      if (wordEls.length === 0) return;

      const wordRects = wordEls.map((el) => ({
        verseKey: el.dataset.verse || '',
        rect: el.getBoundingClientRect(),
      }));

      const lineBands: VerseBand[] = [];

      for (const target of targets) {
        const matching = wordRects.filter((w) => w.verseKey === target.verseKey);
        if (matching.length === 0) continue;

        let minLeft = Infinity;
        let maxRight = -Infinity;
        for (const item of matching) {
          if (item.rect.left < minLeft) minLeft = item.rect.left;
          if (item.rect.right > maxRight) maxRight = item.rect.right;
        }

        // Prevent padding from overlapping neighboring verses on the same line
        let closestLeftNeighborRight = -Infinity;
        let closestRightNeighborLeft = Infinity;
        for (const other of wordRects) {
          if (other.verseKey === target.verseKey) continue;
          if (other.rect.right <= minLeft + 1 && other.rect.right > closestLeftNeighborRight) {
            closestLeftNeighborRight = other.rect.right;
          }
          if (other.rect.left >= maxRight - 1 && other.rect.left < closestRightNeighborLeft) {
            closestRightNeighborLeft = other.rect.left;
          }
        }

        const padLeft =
          closestLeftNeighborRight > -Infinity
            ? Math.min(4, Math.max(1, (minLeft - closestLeftNeighborRight) / 2))
            : 4;
        const padRight =
          closestRightNeighborLeft < Infinity
            ? Math.min(4, Math.max(1, (closestRightNeighborLeft - maxRight) / 2))
            : 4;

        const clampedLeft = Math.max(0, minLeft - lineRect.left - padLeft);
        const clampedRight = Math.min(lineRect.width, maxRight - lineRect.left + padRight);
        const width = Math.max(0, clampedRight - clampedLeft);

        if (width > 0) {
          lineBands.push({
            verseKey: target.verseKey,
            kind: target.kind,
            leftPct: (clampedLeft / lineRect.width) * 100,
            widthPct: (width / lineRect.width) * 100,
          });
        }
      }

      if (lineBands.length > 0) {
        nextBands[lineNumber] = lineBands;
      }
    });

    setBandsByLine(nextBands);
  }, [pageData, fontReady, playingVerseKey, selectedVerseKey, hoveredVerseKey]);

  useLayoutEffect(() => {
    recomputeBands();
  }, [recomputeBands]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      recomputeBands();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [recomputeBands]);

  const handleRetry = () => {
    setError(null);
    setFontReady(false);
    Promise.all([
      fetchMushafPage(pageNumber),
      ensureQcfPageFont(pageNumber, theme),
    ])
      .then(([data]) => {
        setPageData(data);
        setFontReady(true);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات الصفحة.');
      });
  };

  // Intercept browser copy on QCF glyphs and write real Uthmani Arabic text
  const handleCopy = (e: ClipboardEvent<HTMLDivElement>) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const wordNodes = e.currentTarget.querySelectorAll<HTMLElement>('[data-uthmani]');
    const selectedTokens: string[] = [];

    wordNodes.forEach((node) => {
      if (range.intersectsNode(node)) {
        const uthmani = node.dataset.uthmani || '';
        const charType = node.dataset.chartype || 'word';
        if (uthmani) {
          selectedTokens.push(charType === 'end' ? `﴿${uthmani}﴾` : uthmani);
        }
      }
    });

    if (selectedTokens.length > 0) {
      e.preventDefault();
      e.clipboardData.setData('text/plain', selectedTokens.join(' '));
    }
  };

  const headerSurahNames = pageData
    ? pageData.surahIds.map((id) => getSurahById(id).name).join(' · ')
    : fallbackSurah.name;
  const juzNumber = pageData?.juzNumber ?? fallbackJuz.id;
  const firstVerse = pageData?.verses[0];

  const getVerseTextUthmani = (verseKey: string): string =>
    pageData?.verses.find((v) => v.verseKey === verseKey)?.textUthmani ?? '';

  return (
    <article
      aria-label={`صفحة ${pageNumber} من مصحف المدينة المنورة`}
      className="flex h-full min-h-0 w-full flex-1 flex-col justify-between rounded-xl border border-[#DFD7C8] bg-[#FFFDF8] p-1.5 sm:p-2 shadow-xs dark:border-[#262A30] dark:bg-[#16191D]"
    >
      {/* Top Page Running Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EAE3D5] px-1 pb-1 text-[11px] font-medium text-[#57534E] dark:border-[#24282E] dark:text-[#A8A29E]">
        <span className="truncate">سورة {headerSurahNames}</span>
        <div className="flex items-center gap-1 shrink-0">
          <span className="tabular-nums">الجزء {juzNumber}</span>
          <button
            type="button"
            onClick={() =>
              onToggleBookmark({
                surah: firstVerse?.surahId ?? fallbackSurah.id,
                verse: firstVerse?.verseNumber ?? 1,
                page: pageNumber,
              })
            }
            aria-label={
              isPageBookmarked
                ? `إزالة علامة صفحة ${pageNumber}`
                : `حفظ علامة صفحة ${pageNumber}`
            }
            aria-pressed={isPageBookmarked}
            className={`flex min-h-[24px] min-w-[24px] items-center justify-center rounded transition-colors cursor-pointer ${
              isPageBookmarked
                ? 'text-[#1E5631] dark:text-[#34D399]'
                : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#ECE8DF]'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isPageBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </header>

      {/* Mushaf 15-Line Canvas — @container scales font-size strictly with the fixed-aspect card width */}
      <div
        ref={canvasRef}
        onCopy={handleCopy}
        onMouseLeave={() => setHoveredVerseKey(null)}
        dir="rtl"
        className={`@container relative my-1 flex min-h-0 flex-1 flex-col justify-center rounded-lg border border-[#EAE3D5] px-2 py-1.5 sm:px-3 sm:py-2 dark:border-[#24282E] ${
          pageData?.isCenteredPage
            ? 'items-center bg-[#FAF6EC]/60 dark:bg-[#181C21]'
            : 'bg-[#FFFDF8] dark:bg-[#16191D]'
        }`}
      >
        {error ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-[#B91C1C] dark:text-[#F87171]">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D8D0C1] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#323840] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : !pageData || !fontReady ? (
          <div
            aria-busy="true"
            aria-label="جاري تحميل صفحة المصحف"
            className="flex h-full w-full flex-col justify-between gap-1.5 py-1 animate-pulse"
          >
            {Array.from({ length: pageNumber <= 2 ? 7 : 15 }).map((_, idx) => (
              <div
                key={idx}
                className="h-3.5 w-full rounded bg-[#EFE9DC] dark:bg-[#22262C]"
              />
            ))}
          </div>
        ) : (
          <div
            className={`qcf-page-${pageNumber} flex h-full w-full flex-1 flex-col ${
              pageData.isCenteredPage
                ? 'justify-center gap-[0.45em]'
                : 'justify-between'
            } text-[clamp(10px,4.35cqi,48px)] leading-[1.45]`}
          >
            {pageData.lines.map((slot, index) => {
              if (slot.kind === 'surah-header') {
                return (
                  <div
                    key={`h-${slot.lineNumber}`}
                    className="flex h-[1.75em] w-full items-center justify-center rounded border border-[#C9BC9C] bg-[#F5EFE0] px-2 text-center dark:border-[#363B42] dark:bg-[#1F242B]"
                  >
                    <span className="font-mushaf-title text-[0.9em] font-bold leading-none text-[#1C1917] dark:text-[#ECE8DF]">
                      سورة {slot.surahName}
                    </span>
                  </div>
                );
              }

              if (slot.kind === 'bismillah') {
                return (
                  <div
                    key={`b-${slot.lineNumber}`}
                    className="flex h-[1.45em] w-full items-center justify-center text-center"
                  >
                    <span className="font-mushaf-title text-[0.88em] font-normal leading-none text-[#1C1917] dark:text-[#ECE8DF]">
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                    </span>
                  </div>
                );
              }

              if (slot.kind === 'empty') {
                return <div key={`e-${slot.lineNumber}`} className="h-[1.45em]" aria-hidden="true" />;
              }

              const nextSlot = pageData.lines[index + 1];
              const isShortEndingLine =
                slot.words.length <= 4 && (!nextSlot || nextSlot.kind !== 'words');
              const shouldCenter = pageData.isCenteredPage || isShortEndingLine;
              const lineBands = bandsByLine[slot.lineNumber] ?? [];

              return (
                <div
                  key={`l-${slot.lineNumber}`}
                  ref={(el) => {
                    if (el) {
                      lineRefs.current.set(slot.lineNumber, el);
                    } else {
                      lineRefs.current.delete(slot.lineNumber);
                    }
                  }}
                  className={`relative flex w-full flex-nowrap items-baseline whitespace-nowrap ${
                    shouldCenter ? 'justify-center gap-[0.2em]' : 'justify-between'
                  }`}
                >
                  {/* Continuous Verse Highlight Layer (spans entire verse without per-word boxes) */}
                  {lineBands.length > 0 && (
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
                    >
                      {lineBands.map((band) => (
                        <rect
                          key={`${band.verseKey}-${band.kind}`}
                          x={`${band.leftPct}%`}
                          y="2%"
                          width={`${band.widthPct}%`}
                          height="96%"
                          rx="6"
                          strokeWidth="1"
                          className={
                            band.kind === 'playing'
                              ? 'fill-[#1E5631]/18 stroke-[#1E5631]/30 dark:fill-[#34D399]/20 dark:stroke-[#34D399]/35'
                              : band.kind === 'selected'
                                ? 'fill-[#1E5631]/11 stroke-transparent dark:fill-[#34D399]/14'
                                : 'fill-[#1E5631]/7 stroke-transparent dark:fill-[#34D399]/10'
                          }
                        />
                      ))}
                    </svg>
                  )}

                  {slot.words.map((word: MushafWord) => (
                    <span
                      key={`${word.verseKey}-${word.id}-${word.position}`}
                      data-uthmani={word.textUthmani}
                      data-chartype={word.charType}
                      data-verse={word.verseKey}
                      onMouseEnter={() => setHoveredVerseKey(word.verseKey)}
                      onClick={() =>
                        onSelectVerse(
                          word.verseKey,
                          word.surahId,
                          word.verseNumber,
                          pageNumber,
                          getVerseTextUthmani(word.verseKey)
                        )
                      }
                      title={`سورة ${getSurahById(word.surahId).name} · آية ${word.verseNumber}`}
                      className="relative z-10 inline-block cursor-pointer px-[0.03em]"
                    >
                      {word.codeV2}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Page Number Footer */}
      <footer className="shrink-0 border-t border-[#EAE3D5] pt-0.5 text-center text-[11px] font-medium tabular-nums text-[#57534E] dark:border-[#24282E] dark:text-[#A8A29E]">
        {pageNumber}
      </footer>
    </article>
  );
}
