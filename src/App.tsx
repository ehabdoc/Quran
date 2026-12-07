import { useCallback, useRef, useState } from 'react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MushafReaderView } from './components/MushafReaderView';
import { OfflineBanner } from './components/OfflineBanner';
import { getReciterById, getSurahById } from './data/quranMetadata';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { usePreferences } from './hooks/usePreferences';
import type { ReadingPosition } from './types/quran';

export default function App() {
  const {
    prefs,
    setLastPosition,
    setNavMode,
    toggleTheme,
    setReciterId,
    toggleBookmark,
    removeBookmark,
  } = usePreferences();

  const [activeView, setActiveView] = useState<'home' | 'reader'>('home');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const lastPageRef = useRef<number>(prefs.lastPosition.page);
  lastPageRef.current = prefs.lastPosition.page;

  const handleVerseChanged = useCallback(
    (surahId: number, verseNumber: number, pageNumber: number | null) => {
      setLastPosition({
        page: pageNumber ?? lastPageRef.current,
        surah: surahId,
        verse: verseNumber,
      });
    },
    [setLastPosition]
  );

  const audioPlayer = useAudioPlayer({
    reciterId: prefs.reciterId,
    activeSurah: prefs.lastPosition.surah,
    activeVerse: prefs.lastPosition.verse,
    onVerseChanged: handleVerseChanged,
  });

  const handleOpenPage = (position: ReadingPosition) => {
    setLastPosition(position);
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHome = (sectionId?: string) => {
    setIsFullscreen(false);
    setActiveView('home');
    if (sectionId) {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSetRangeStart = useCallback(
    (surahId: number, verseNumber: number) => {
      const currentRange = audioPlayer.state.range;
      const keepExistingEnd =
        currentRange.mode !== 'continuous' &&
        (currentRange.endSurah > surahId ||
          (currentRange.endSurah === surahId && currentRange.endVerse >= verseNumber));

      audioPlayer.applyRange(
        {
          mode: 'custom',
          startSurah: surahId,
          startVerse: verseNumber,
          endSurah: keepExistingEnd ? currentRange.endSurah : surahId,
          endVerse: keepExistingEnd
            ? currentRange.endVerse
            : getSurahById(surahId).versesCount,
        },
        false
      );
    },
    [audioPlayer]
  );

  const handleSetRangeEnd = useCallback(
    (surahId: number, verseNumber: number) => {
      const currentRange = audioPlayer.state.range;
      const keepExistingStart =
        currentRange.mode !== 'continuous' &&
        (currentRange.startSurah < surahId ||
          (currentRange.startSurah === surahId && currentRange.startVerse <= verseNumber));

      audioPlayer.applyRange(
        {
          mode: 'custom',
          startSurah: keepExistingStart ? currentRange.startSurah : surahId,
          startVerse: keepExistingStart ? currentRange.startVerse : 1,
          endSurah: surahId,
          endVerse: verseNumber,
        },
        false
      );
    },
    [audioPlayer]
  );

  const lastSurah = getSurahById(prefs.lastPosition.surah);
  const canVerseSync = getReciterById(prefs.reciterId).capability === 'verse-synced';
  const hideChrome = activeView === 'reader' && isFullscreen;

  return (
    <div
      className={`flex min-h-screen flex-col bg-[#FAF7F0] text-[#1C1917] dark:bg-[#111315] dark:text-[#ECE8DF] ${
        hideChrome ? 'pb-0' : 'pb-16'
      }`}
    >
      {!hideChrome && (
        <>
          <Header
            activeView={activeView}
            theme={prefs.theme}
            lastPage={prefs.lastPosition.page}
            lastSurahName={lastSurah.name}
            onNavigateHome={handleNavigateHome}
            onContinueReading={() => handleOpenPage(prefs.lastPosition)}
            onToggleTheme={toggleTheme}
          />
          <OfflineBanner />
        </>
      )}

      <div className="flex-1 min-h-0 flex flex-col">
        {activeView === 'home' ? (
          <HomeView
            lastPosition={prefs.lastPosition}
            navMode={prefs.navMode}
            reciterId={prefs.reciterId}
            bookmarks={prefs.bookmarks}
            onOpenPage={handleOpenPage}
            onSetNavMode={setNavMode}
            onSelectReciter={setReciterId}
            onRemoveBookmark={removeBookmark}
          />
        ) : (
          <MushafReaderView
            position={prefs.lastPosition}
            navMode={prefs.navMode}
            theme={prefs.theme}
            bookmarks={prefs.bookmarks}
            playingVerseKey={audioPlayer.state.playingVerseKey}
            canVerseSync={canVerseSync}
            isFullscreen={isFullscreen}
            onUpdatePosition={setLastPosition}
            onSetNavMode={setNavMode}
            onToggleBookmark={toggleBookmark}
            onPlayFromVerse={audioPlayer.playFromVerse}
            onSetRangeStart={handleSetRangeStart}
            onSetRangeEnd={handleSetRangeEnd}
            onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
            onExitFullscreen={() => setIsFullscreen(false)}
            onBackHome={() => handleNavigateHome()}
          />
        )}
      </div>

      {(activeView === 'home' || (prefs.navMode === 'vertical' && !hideChrome)) && <Footer />}

      {!hideChrome && (
        <AudioPlayerBar
          state={audioPlayer.state}
          reciterId={prefs.reciterId}
          currentPage={prefs.lastPosition.page}
          onSelectReciter={setReciterId}
          onTogglePlayPause={audioPlayer.togglePlayPause}
          onNextTrack={audioPlayer.nextTrack}
          onPrevTrack={audioPlayer.prevTrack}
          onSeek={audioPlayer.seekToTime}
          onApplyRange={audioPlayer.applyRange}
          onUpdateVerseRepeat={audioPlayer.updateVerseRepeatCount}
          onUpdateRangeRepeat={audioPlayer.updateRangeRepeatCount}
        />
      )}
    </div>
  );
}
