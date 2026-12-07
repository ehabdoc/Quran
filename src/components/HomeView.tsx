import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Columns2,
  Headphones,
  Rows3,
  Trash2,
} from 'lucide-react';
import {
  HIZBS,
  JUZS,
  RECITERS,
  SURAHS,
  TOTAL_PAGES,
  getSurahById,
} from '../data/quranMetadata';
import type {
  BookmarkItem,
  NavMode,
  ReadingPosition,
} from '../types/quran';

interface HomeViewProps {
  lastPosition: ReadingPosition;
  navMode: NavMode;
  reciterId: string;
  bookmarks: BookmarkItem[];
  onOpenPage: (position: ReadingPosition) => void;
  onSetNavMode: (mode: NavMode) => void;
  onSelectReciter: (reciterId: string) => void;
  onRemoveBookmark: (item: BookmarkItem) => void;
}

type IndexTab = 'surahs' | 'juz-hizb';

export function HomeView({
  lastPosition,
  navMode,
  reciterId,
  bookmarks,
  onOpenPage,
  onSetNavMode,
  onSelectReciter,
  onRemoveBookmark,
}: HomeViewProps) {
  const [activeTab, setActiveTab] = useState<IndexTab>('surahs');
  const [pageInput, setPageInput] = useState<string>(String(lastPosition.page));
  const [pageError, setPageError] = useState<string | null>(null);

  const lastSurah = getSurahById(lastPosition.surah);

  const handlePageJump = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(pageInput.trim());
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > TOTAL_PAGES) {
      setPageError(`أدخل رقم صفحة صحيح من ١ إلى ${TOTAL_PAGES}`);
      return;
    }
    setPageError(null);
    // Resolve surah starting or spanning that page
    let targetSurah = SURAHS[0];
    for (const s of SURAHS) {
      if (s.startPage <= parsed) {
        targetSurah = s;
      } else {
        break;
      }
    }
    onOpenPage({
      page: parsed,
      surah: targetSurah.id,
      verse: 1,
    });
  };

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Focal Hero Section */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-[#F3EFE6]/70 p-5 sm:p-8 dark:border-[#262A30] dark:bg-[#181B1F]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A8A29E]">
              <span>٦٠٤ صفحات</span>
              <span aria-hidden="true"> · </span>
              <span>١١٤ سورة</span>
              <span aria-hidden="true"> · </span>
              <span>٣٠ جزءاً</span>
              <span aria-hidden="true"> · </span>
              <span>رواية حفص عن عاصم</span>
            </p>
            <h1 className="font-mushaf-title text-3xl sm:text-4xl font-bold leading-snug text-[#1C1917] dark:text-[#ECE8DF]">
              القرآن الكريم — مصحف المدينة المنورة
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
              قارئ خفيف وسريع يحافظ على تخطيط مصحف المدينة المنورة ويدعم التلاوة الصوتية الموثوقة.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenPage(lastPosition)}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1E5631] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#164225] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                متابعة القراءة (سورة {lastSurah.name} · ص <span className="tabular-nums">{lastPosition.page}</span>)
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPage({ page: 1, surah: 1, verse: 1 })}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D8D0C1] bg-[#FAF7F0] px-5 py-3 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
            >
              <span>البدء من الفاتحة</span>
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Direct Page Jump + Navigation Mode Strip */}
        <div className="mt-6 flex flex-col gap-4 border-t border-[#E5DFD3] pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#262A30]">
          <form onSubmit={handlePageJump} className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="direct-page-input"
              className="text-sm font-medium text-[#57534E] dark:text-[#A8A29E]"
            >
              الانتقال المباشر لصفحة:
            </label>
            <input
              id="direct-page-input"
              type="number"
              min={1}
              max={TOTAL_PAGES}
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => {
                setPageInput(e.target.value);
                if (pageError) setPageError(null);
              }}
              className="h-11 w-24 rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-3 text-center text-sm font-medium tabular-nums text-[#1C1917] focus:border-[#1E5631] focus:outline-none dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:focus:border-[#34D399]"
              aria-describedby={pageError ? 'page-jump-error' : undefined}
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-lg border border-[#D8D0C1] bg-[#FAF7F0] px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#323840] dark:bg-[#111315] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap cursor-pointer"
            >
              فتح الصفحة
            </button>
            {pageError && (
              <span
                id="page-jump-error"
                role="alert"
                className="text-xs text-[#B91C1C] dark:text-[#F87171]"
              >
                {pageError}
              </span>
            )}
          </form>

          {/* Navigation Mode Toggle */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-[#57534E] dark:text-[#A8A29E]">
              وضع التصفح:
            </span>
            <div
              role="group"
              aria-label="وضع التصفح المفضل"
              className="inline-flex rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] p-1 dark:border-[#262A30] dark:bg-[#111315]"
            >
              <button
                type="button"
                onClick={() => onSetNavMode('horizontal')}
                aria-pressed={navMode === 'horizontal'}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  navMode === 'horizontal'
                    ? 'bg-[#1E5631] text-white dark:bg-[#166534]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#ECE8DF]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>أفقي (صفحات)</span>
              </button>
              <button
                type="button"
                onClick={() => onSetNavMode('vertical')}
                aria-pressed={navMode === 'vertical'}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  navMode === 'vertical'
                    ? 'bg-[#1E5631] text-white dark:bg-[#166534]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#ECE8DF]'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>عمودي (تمرير)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bookmarks Section */}
      <section id="bookmarks-section" className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 dark:border-[#262A30]">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
              العلامات المرجعية
            </h2>
          </div>
          <span className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
            {bookmarks.length} علامة محفوظة
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D8D0C1] px-4 py-5 text-sm text-[#57534E] dark:border-[#2C3138] dark:text-[#A8A29E]">
            لا توجد علامات مرجعية محفوظة بعد. يمكنك حفظ عدة علامات أثناء تصفح الصفحات للعودة إليها سريعاً.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((bm) => {
              const surah = getSurahById(bm.surah);
              return (
                <div
                  key={`${bm.surah}-${bm.verse}-${bm.page}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-[#F3EFE6]/50 px-4 py-2.5 dark:border-[#262A30] dark:bg-[#181B1F]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPage({
                        page: bm.page,
                        surah: bm.surah,
                        verse: bm.verse,
                      })
                    }
                    className="flex min-h-[44px] flex-1 flex-col items-start justify-center text-right cursor-pointer"
                  >
                    <span className="font-mushaf-title text-base font-bold text-[#1C1917] dark:text-[#ECE8DF]">
                      سورة {surah.name}
                    </span>
                    <span className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                      آية {bm.verse} · صفحة {bm.page}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm)}
                    aria-label={`حذف علامة سورة ${surah.name} آية ${bm.verse}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#78716C] transition-colors hover:bg-[#EBE5D9] hover:text-[#B91C1C] dark:text-[#A8A29E] dark:hover:bg-[#22262B] dark:hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reciter Selection Section */}
      <section id="reciters-section" className="space-y-4">
        <div className="flex flex-col gap-1 border-b border-[#E5DFD3] pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#262A30]">
          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
              اختيار القارئ
            </h2>
          </div>
          <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            القراء المعتمدون · ٥ قراء متاحون
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {RECITERS.map((reciter) => {
            const isSelected = reciter.id === reciterId;
            return (
              <button
                key={reciter.id}
                type="button"
                onClick={() => onSelectReciter(reciter.id)}
                aria-pressed={isSelected}
                className={`flex min-h-[80px] flex-col items-start justify-between gap-2 rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1E5631] bg-[#1E5631]/8 dark:border-[#34D399] dark:bg-[#166534]/20'
                    : 'border-[#E5DFD3] bg-[#FAF7F0] hover:bg-[#F3EFE6] dark:border-[#262A30] dark:bg-[#181B1F]/60 dark:hover:bg-[#181B1F]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-base font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
                    {reciter.name}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isSelected
                        ? 'text-[#1E5631] dark:text-[#34D399]'
                        : 'text-[#78716C] dark:text-[#A8A29E]'
                    }`}
                  >
                    {isSelected ? 'محدد' : reciter.style}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                  <p>
                    <span>{reciter.style}</span>
                    <span aria-hidden="true"> · </span>
                    <span>رواية {reciter.riwayah}</span>
                  </p>
                  {reciter.note ? (
                    <p className="text-[#9A3412] dark:text-[#FBBF24]">{reciter.note}</p>
                  ) : (
                    <p>تلاوة متزامنة بالآيات · ١١٤ سورة</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Surah, Juz, and Hizb Index Section */}
      <section id="index-section" className="space-y-5">
        <div className="flex flex-col gap-3 border-b border-[#E5DFD3] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#262A30]">
          <h2 className="text-lg font-semibold text-[#1C1917] dark:text-[#ECE8DF]">
            فهرس المصحف
          </h2>

          <div
            role="tablist"
            aria-label="فهارس القرآن الكريم"
            className="inline-flex rounded-lg border border-[#E5DFD3] bg-[#F3EFE6] p-1 dark:border-[#262A30] dark:bg-[#181B1F]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'surahs'}
              onClick={() => setActiveTab('surahs')}
              className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'surahs'
                  ? 'bg-[#FAF7F0] text-[#1C1917] shadow-xs dark:bg-[#111315] dark:text-[#ECE8DF]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#ECE8DF]'
              }`}
            >
              فهرس السور (١١٤)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'juz-hizb'}
              onClick={() => setActiveTab('juz-hizb')}
              className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'juz-hizb'
                  ? 'bg-[#FAF7F0] text-[#1C1917] shadow-xs dark:bg-[#111315] dark:text-[#ECE8DF]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#ECE8DF]'
              }`}
            >
              الأجزاء والأحزاب (٣٠ / ٦٠)
            </button>
          </div>
        </div>

        {activeTab === 'surahs' ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {SURAHS.map((surah) => (
              <button
                key={surah.id}
                type="button"
                onClick={() =>
                  onOpenPage({
                    page: surah.startPage,
                    surah: surah.id,
                    verse: 1,
                  })
                }
                className="group flex min-h-[64px] items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] px-4 py-3 text-right transition-colors hover:border-[#1E5631]/50 hover:bg-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:border-[#262A30] dark:bg-[#181B1F]/60 dark:hover:border-[#34D399]/50 dark:hover:bg-[#181B1F] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE6] text-xs font-semibold tabular-nums text-[#57534E] group-hover:bg-[#1E5631] group-hover:text-white dark:bg-[#22262B] dark:text-[#A8A29E] dark:group-hover:bg-[#166534] dark:group-hover:text-white">
                    {surah.id}
                  </span>
                  <div className="min-w-0">
                    <div className="font-mushaf-title truncate text-lg font-bold text-[#1C1917] dark:text-[#ECE8DF]">
                      سورة {surah.name}
                    </div>
                    <div className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                      <span>{surah.revelationPlace === 'makkah' ? 'مكية' : 'مدنية'}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{surah.versesCount} آية</span>
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-xs font-medium tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                  ص {surah.startPage}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {JUZS.map((juz) => {
              const startSurah = getSurahById(juz.startSurah);
              const juzHizbs = HIZBS.filter((h) => h.juzId === juz.id);
              return (
                <div
                  key={juz.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-4 dark:border-[#262A30] dark:bg-[#181B1F]/60"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPage({
                        page: juz.startPage,
                        surah: juz.startSurah,
                        verse: juz.startVerse,
                      })
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 text-right transition-colors hover:text-[#1E5631] dark:hover:text-[#34D399] cursor-pointer"
                  >
                    <div>
                      <div className="text-base font-bold text-[#1C1917] dark:text-[#ECE8DF]">
                        الجزء <span className="tabular-nums">{juz.id}</span>
                      </div>
                      <div className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                        يبدأ من سورة {startSurah.name} · آية {juz.startVerse}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-[#1E5631] dark:text-[#34D399]">
                      صفحة {juz.startPage}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2 border-t border-[#E5DFD3] pt-3 dark:border-[#262A30]">
                    {juzHizbs.map((hizb) => {
                      const hizbSurah = getSurahById(hizb.startSurah);
                      return (
                        <button
                          key={hizb.id}
                          type="button"
                          onClick={() =>
                            onOpenPage({
                              page: hizb.startPage,
                              surah: hizb.startSurah,
                              verse: hizb.startVerse,
                            })
                          }
                          className="flex min-h-[48px] flex-col items-start justify-center rounded-lg border border-[#E5DFD3] bg-[#F3EFE6]/60 px-3 py-2 text-right transition-colors hover:border-[#1E5631]/50 hover:bg-[#EBE5D9] dark:border-[#262A30] dark:bg-[#111315] dark:hover:border-[#34D399]/50 dark:hover:bg-[#22262B] cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-[#1C1917] tabular-nums dark:text-[#ECE8DF]">
                            الحزب {hizb.id}
                          </span>
                          <span className="truncate w-full text-[11px] text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                            {hizbSurah.name} · ص {hizb.startPage}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
