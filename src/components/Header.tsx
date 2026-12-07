import { BookOpen, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types/quran';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeView: 'home' | 'reader';
  theme: ThemeMode;
  lastPage: number;
  lastSurahName: string;
  onNavigateHome: (sectionId?: string) => void;
  onContinueReading: () => void;
  onToggleTheme: () => void;
}

export function Header({
  activeView,
  theme,
  lastPage,
  lastSurahName,
  onNavigateHome,
  onContinueReading,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E5DFD3] bg-[#FAF7F0]/95 backdrop-blur-sm dark:border-[#262A30] dark:bg-[#111315]/95">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHome()}
          className="flex min-h-[44px] items-center gap-2 text-lg font-bold tracking-tight text-[#1C1917] transition-colors hover:text-[#1E5631] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:text-[#ECE8DF] dark:hover:text-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="h-5 w-5 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
          <span className="font-mushaf-title text-xl">مصحف المدينة</span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#A8A29E]"
        >
          <button
            type="button"
            onClick={() => onNavigateHome()}
            className="min-h-[40px] px-1 transition-colors hover:text-[#1C1917] dark:hover:text-[#ECE8DF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => onNavigateHome('index-section')}
            className="min-h-[40px] px-1 transition-colors hover:text-[#1C1917] dark:hover:text-[#ECE8DF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            السور والأجزاء
          </button>
          <button
            type="button"
            onClick={() => onNavigateHome('reciters-section')}
            className="min-h-[40px] px-1 transition-colors hover:text-[#1C1917] dark:hover:text-[#ECE8DF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            القراء
          </button>
          <button
            type="button"
            onClick={() => onNavigateHome('bookmarks-section')}
            className="min-h-[40px] px-1 transition-colors hover:text-[#1C1917] dark:hover:text-[#ECE8DF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            العلامات
          </button>
        </nav>

        {/* Zone 3: Theme Toggle, Install & Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
            title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E5DFD3] bg-[#F3EFE6]/60 text-[#1C1917] transition-colors hover:bg-[#EBE5D9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
            )}
          </button>

          {activeView === 'home' ? (
            <button
              type="button"
              onClick={onContinueReading}
              className="min-h-[44px] rounded-lg bg-[#1E5631] px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#164225] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631] dark:bg-[#166534] dark:hover:bg-[#15803D] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="hidden sm:inline">متابعة القراءة · ص </span>
              <span className="sm:hidden">متابعة · ص </span>
              <span className="tabular-nums">{lastPage}</span>
              <span className="sr-only"> ({lastSurahName})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateHome()}
              className="min-h-[44px] rounded-lg border border-[#E5DFD3] bg-[#F3EFE6] px-4 py-2 text-xs sm:text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              الفهرس الرئيسي
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
