import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MangaItem,
  ChapterDetails,
  ReaderSettings,
  ChapterPage,
} from '../types';
import { api } from '../services/api';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Sliders,
  Settings,
  Sun,
  Moon,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Play,
  Pause,
  Layers,
  Sparkles,
} from 'lucide-react';

interface MangaReaderProps {
  manga: MangaItem;
  initialChapterNumber: number | string;
  initialChapterId?: string;
  onClose: () => void;
  onChapterChange?: (chapterNum: number | string) => void;
}

export const MangaReader: React.FC<MangaReaderProps> = ({
  manga,
  initialChapterNumber,
  initialChapterId,
  onClose,
  onChapterChange,
}) => {
  const [chapterDetails, setChapterDetails] = useState<ChapterDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [autoScrolling, setAutoScrolling] = useState<boolean>(false);

  const [readerSettings, setReaderSettings] = useState<ReaderSettings>({
    readerMode: 'webtoon',
    readingDirection: 'vertical',
    background: 'black',
    fitMode: 'width',
    preloadPages: 3,
    showPageNumber: true,
    seamlessWebtoon: true,
    autoScroll: false,
    autoScrollSpeed: 2,
    zoomLevel: 100,
    invertColors: false,
  });

  const readerContainerRef = useRef<HTMLDivElement>(null);
  const webtoonScrollRef = useRef<HTMLDivElement>(null);
  const autoScrollTimerRef = useRef<any>(null);
  const controlsTimeoutRef = useRef<any>(null);

  // Load chapter data
  const loadChapter = useCallback(
    async (chNumber: number | string, chId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const targetChId = chId || `ch-${manga.id}-${chNumber}`;
        const data = await api.getChapterPages(manga.sourceId, manga.id, targetChId);
        setChapterDetails(data);
        setCurrentPage(1);
        if (onChapterChange) onChapterChange(chNumber);

        // Preload next images
        if (data.pages && data.pages.length > 0) {
          const preloadLimit = Math.min(4, data.pages.length);
          for (let i = 0; i < preloadLimit; i++) {
            const img = new Image();
            img.src = data.pages[i].url;
          }
        }
      } catch (err: any) {
        console.error('Failed to load chapter pages:', err);
        setError(err.message || 'Failed to load chapter');
      } finally {
        setLoading(false);
      }
    },
    [manga.id, manga.sourceId, onChapterChange]
  );

  useEffect(() => {
    loadChapter(initialChapterNumber, initialChapterId);
  }, [initialChapterNumber, initialChapterId, loadChapter]);

  // Load persistent reader settings
  useEffect(() => {
    api.getSettings().then((s) => {
      if (s) setReaderSettings((prev) => ({ ...prev, ...s }));
    });
  }, []);

  // Record reading progress periodically
  useEffect(() => {
    if (!chapterDetails || !chapterDetails.pages.length) return;
    const total = chapterDetails.pages.length;
    const isCompleted = currentPage >= total;

    api.saveProgress({
      sourceId: manga.sourceId,
      mangaId: manga.id,
      chapterId: chapterDetails.chapter.id,
      chapterNumber: chapterDetails.chapter.chapterNumber,
      mangaTitle: manga.title,
      chapterTitle: chapterDetails.chapter.title || `Chapter ${chapterDetails.chapter.chapterNumber}`,
      coverUrl: manga.coverUrl,
      page: currentPage,
      totalPages: total,
      completed: isCompleted,
    }).catch(console.warn);
  }, [currentPage, chapterDetails, manga]);

  // Handle Controls auto-hide
  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!showSettingsDrawer && !autoScrolling) {
        setShowControls(false);
      }
    }, 4000);
  };

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [showSettingsDrawer, autoScrolling]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSettingsDrawer) setShowSettingsDrawer(false);
        else onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        if (readerSettings.readingDirection === 'rtl') prevPage();
        else nextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        if (readerSettings.readingDirection === 'rtl') nextPage();
        else prevPage();
      } else if (e.key === 'f') {
        toggleFullscreen();
      } else if (e.key === 'h') {
        setShowControls((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [readerSettings.readingDirection, showSettingsDrawer, currentPage, chapterDetails]);

  // Auto-scroll loop for Webtoon mode
  useEffect(() => {
    if (autoScrolling && readerSettings.readerMode === 'webtoon') {
      autoScrollTimerRef.current = setInterval(() => {
        if (webtoonScrollRef.current) {
          webtoonScrollRef.current.scrollTop += readerSettings.autoScrollSpeed * 1.5;
        }
      }, 30);
    } else {
      if (autoScrollTimerRef.current) clearInterval(autoScrollTimerRef.current);
    }
    return () => {
      if (autoScrollTimerRef.current) clearInterval(autoScrollTimerRef.current);
    };
  }, [autoScrolling, readerSettings.autoScrollSpeed, readerSettings.readerMode]);

  // Track Webtoon Scroll Page Position
  const handleWebtoonScroll = () => {
    if (!webtoonScrollRef.current || !chapterDetails) return;
    const el = webtoonScrollRef.current;
    const totalHeight = el.scrollHeight - el.clientHeight;
    if (totalHeight <= 0) return;
    const progress = el.scrollTop / totalHeight;
    const pageEst = Math.min(
      chapterDetails.pages.length,
      Math.max(1, Math.ceil(progress * chapterDetails.pages.length))
    );
    setCurrentPage(pageEst);
  };

  const nextPage = () => {
    if (!chapterDetails) return;
    const step = readerSettings.readerMode === 'double' ? 2 : 1;
    if (currentPage + step <= chapterDetails.pages.length) {
      setCurrentPage((p) => p + step);
    } else if (chapterDetails.nextChapterId) {
      loadChapter(Number(chapterDetails.chapter.chapterNumber) + 1, chapterDetails.nextChapterId);
    }
  };

  const prevPage = () => {
    if (!chapterDetails) return;
    const step = readerSettings.readerMode === 'double' ? 2 : 1;
    if (currentPage - step >= 1) {
      setCurrentPage((p) => p - step);
    } else if (chapterDetails.prevChapterId) {
      loadChapter(Number(chapterDetails.chapter.chapterNumber) - 1, chapterDetails.prevChapterId);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      readerContainerRef.current?.requestFullscreen().catch(console.warn);
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.warn);
      setIsFullscreen(false);
    }
  };

  const getBackgroundColor = () => {
    switch (readerSettings.background) {
      case 'black':
        return 'bg-black text-white';
      case 'dark':
        return 'bg-slate-950 text-slate-100';
      case 'sepia':
        return 'bg-[#2b261f] text-[#f4ecd8]';
      case 'white':
        return 'bg-white text-slate-900';
      default:
        return 'bg-black text-white';
    }
  };

  return (
    <div
      ref={readerContainerRef}
      id="suwayomi-reader-container"
      onMouseMove={resetControlsTimeout}
      className={`fixed inset-0 z-50 overflow-hidden flex flex-col select-none transition-colors duration-300 ${getBackgroundColor()}`}
    >
      {/* Top Floating Control Bar */}
      <div
        className={`absolute top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/90 via-black/60 to-transparent p-4 transition-all duration-300 ${
          showControls ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              id="reader-back-btn"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 shadow-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <h3 className="font-bold text-xs sm:text-sm text-white truncate">{manga.title}</h3>
              <p className="text-[11px] text-sky-400 font-medium truncate">
                {chapterDetails?.chapter.title || `Chapter ${initialChapterNumber}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Auto-scroll toggle (Webtoon mode) */}
            {readerSettings.readerMode === 'webtoon' && (
              <button
                onClick={() => setAutoScrolling(!autoScrolling)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  autoScrolling
                    ? 'bg-sky-500 text-white border-sky-400'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                }`}
              >
                {autoScrolling ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Auto-Scroll</span>
              </button>
            )}

            {/* Display Mode Pills */}
            <div className="hidden md:flex items-center bg-slate-900/80 p-0.5 rounded-xl border border-slate-700/60">
              <button
                onClick={() => setReaderSettings((s) => ({ ...s, readerMode: 'webtoon' }))}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                  readerSettings.readerMode === 'webtoon' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Webtoon
              </button>
              <button
                onClick={() => setReaderSettings((s) => ({ ...s, readerMode: 'single' }))}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                  readerSettings.readerMode === 'single' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Single Page
              </button>
              <button
                onClick={() => setReaderSettings((s) => ({ ...s, readerMode: 'double' }))}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                  readerSettings.readerMode === 'double' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Double
              </button>
            </div>

            <button
              onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
              title="Reader Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
              title="Toggle Fullscreen (F)"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Canvas / Image Viewing Stage */}
      <div
        onClick={() => setShowControls((p) => !p)}
        className="flex-1 relative overflow-hidden flex items-center justify-center cursor-pointer"
      >
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold tracking-wide">Fetching Chapter Stream...</p>
          </div>
        ) : error ? (
          <div className="text-center p-6 max-w-sm bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <p className="text-sm text-rose-400 font-semibold">{error}</p>
            <button
              onClick={() => loadChapter(initialChapterNumber, initialChapterId)}
              className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-semibold shadow-md"
            >
              Retry Chapter
            </button>
          </div>
        ) : !chapterDetails || chapterDetails.pages.length === 0 ? (
          <p className="text-sm text-slate-400">No pages available in this chapter.</p>
        ) : readerSettings.readerMode === 'webtoon' ? (
          /* Webtoon Continuous Vertical Scroll View */
          <div
            ref={webtoonScrollRef}
            onScroll={handleWebtoonScroll}
            className="w-full h-full overflow-y-auto overflow-x-hidden flex flex-col items-center no-scrollbar"
            style={{
              filter: readerSettings.invertColors ? 'invert(1)' : 'none',
            }}
          >
            <div
              className={`w-full max-w-3xl flex flex-col items-center ${
                readerSettings.seamlessWebtoon ? 'gap-0' : 'gap-3 py-6'
              }`}
              style={{
                width: `${readerSettings.zoomLevel}%`,
              }}
            >
              {chapterDetails.pages.map((p, idx) => (
                <div key={idx} className="relative w-full flex justify-center bg-black/20">
                  <img
                    src={p.url}
                    alt={`Page ${idx + 1}`}
                    className="w-full object-contain select-none"
                    loading="lazy"
                    onError={(e: any) => {
                      if (p.originalUrl && e.target.src !== p.originalUrl) {
                        e.target.src = p.originalUrl;
                      }
                    }}
                  />
                  {readerSettings.showPageNumber && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-[10px] text-white/80 font-mono pointer-events-none">
                      {idx + 1}
                    </span>
                  )}
                </div>
              ))}

              {/* End of Chapter Banner */}
              <div className="py-16 text-center space-y-4">
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  End of {chapterDetails.chapter.title || `Chapter ${chapterDetails.chapter.chapterNumber}`}
                </p>
                {chapterDetails.nextChapterId ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      loadChapter(
                        Number(chapterDetails.chapter.chapterNumber) + 1,
                        chapterDetails.nextChapterId!
                      );
                    }}
                    className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-xs shadow-lg shadow-sky-500/20"
                  >
                    Next Chapter →
                  </button>
                ) : (
                  <p className="text-xs text-slate-500">You are caught up to the latest chapter.</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Single / Double Page View */
          <div
            className="w-full h-full flex items-center justify-center p-4"
            style={{
              filter: readerSettings.invertColors ? 'invert(1)' : 'none',
            }}
          >
            <div
              className="flex items-center justify-center gap-2 max-h-full max-w-full"
              style={{
                width: `${readerSettings.zoomLevel}%`,
              }}
            >
              {/* Main Page Image */}
              <img
                src={chapterDetails.pages[currentPage - 1]?.url}
                alt={`Page ${currentPage}`}
                className="max-h-[88vh] max-w-full object-contain rounded-lg shadow-2xl select-none"
              />

              {/* Spread Second Page if Double Mode */}
              {readerSettings.readerMode === 'double' &&
                currentPage < chapterDetails.pages.length && (
                  <img
                    src={chapterDetails.pages[currentPage]?.url}
                    alt={`Page ${currentPage + 1}`}
                    className="max-h-[88vh] max-w-full object-contain rounded-lg shadow-2xl select-none"
                  />
                )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Side Tap Click Zones for Single Page Mode */}
      {readerSettings.readerMode !== 'webtoon' && (
        <>
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (readerSettings.readingDirection === 'rtl') nextPage();
              else prevPage();
            }}
            className="absolute left-0 top-16 bottom-20 w-1/4 z-30 cursor-w-resize hover:bg-white/5 transition-colors"
          />
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (readerSettings.readingDirection === 'rtl') prevPage();
              else nextPage();
            }}
            className="absolute right-0 top-16 bottom-20 w-1/4 z-30 cursor-e-resize hover:bg-white/5 transition-colors"
          />
        </>
      )}

      {/* Bottom Floating Control Bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-4 transition-all duration-300 ${
          showControls ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-4">
            
            {/* Prev Chapter Button */}
            <button
              onClick={() => prevPage()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700/60 shadow-lg"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            {/* Interactive Page Progress Slider */}
            {chapterDetails && (
              <div className="flex-1 flex items-center gap-3 max-w-md">
                <span className="text-xs font-mono text-slate-300 font-semibold">
                  {currentPage}
                </span>

                <input
                  type="range"
                  min="1"
                  max={chapterDetails.pages.length}
                  value={currentPage}
                  onChange={(e) => {
                    const targetP = parseInt(e.target.value, 10);
                    setCurrentPage(targetP);
                    if (readerSettings.readerMode === 'webtoon' && webtoonScrollRef.current) {
                      const totalHeight =
                        webtoonScrollRef.current.scrollHeight -
                        webtoonScrollRef.current.clientHeight;
                      webtoonScrollRef.current.scrollTop =
                        (targetP / chapterDetails.pages.length) * totalHeight;
                    }
                  }}
                  className="flex-1 accent-sky-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />

                <span className="text-xs font-mono text-slate-400">
                  {chapterDetails.pages.length}
                </span>
              </div>
            )}

            {/* Next Chapter Button */}
            <button
              onClick={() => nextPage()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-lg shadow-sky-500/20"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Reader Settings Drawer */}
      {showSettingsDrawer && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-4 top-16 z-50 bg-slate-900/95 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl max-w-xs w-full space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-sky-400" />
              <span>Reader Settings</span>
            </h4>
            <button
              onClick={() => setShowSettingsDrawer(false)}
              className="text-slate-400 hover:text-slate-200 text-xs"
            >
              ✕
            </button>
          </div>

          {/* Background Theme */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
              Canvas Theme
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'black', label: 'Black', bg: 'bg-black border-slate-700' },
                { id: 'dark', label: 'Slate', bg: 'bg-slate-950 border-slate-700' },
                { id: 'sepia', label: 'Sepia', bg: 'bg-[#2b261f] border-amber-900' },
                { id: 'white', label: 'White', bg: 'bg-white border-slate-300 text-black' },
              ].map((th) => (
                <button
                  key={th.id}
                  onClick={() =>
                    setReaderSettings((s) => ({ ...s, background: th.id as any }))
                  }
                  className={`py-1.5 rounded-lg text-[10px] font-bold border ${th.bg} ${
                    readerSettings.background === th.id
                      ? 'ring-2 ring-sky-400'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reading Direction */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
              Reading Direction
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'vertical', label: 'Vertical' },
                { id: 'rtl', label: 'RTL (Manga)' },
                { id: 'ltr', label: 'LTR (Comic)' },
              ].map((dir) => (
                <button
                  key={dir.id}
                  onClick={() =>
                    setReaderSettings((s) => ({ ...s, readingDirection: dir.id as any }))
                  }
                  className={`py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                    readerSettings.readingDirection === dir.id
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>

          {/* Zoom Level Slider */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-400 mb-1">
              <span>Zoom Scale</span>
              <span className="font-mono text-sky-400">{readerSettings.zoomLevel}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="150"
              step="5"
              value={readerSettings.zoomLevel}
              onChange={(e) =>
                setReaderSettings((s) => ({
                  ...s,
                  zoomLevel: parseInt(e.target.value, 10),
                }))
              }
              className="w-full accent-sky-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Invert Colors Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-300">Invert Colors (Darken Art)</span>
            <button
              onClick={() =>
                setReaderSettings((s) => ({ ...s, invertColors: !s.invertColors }))
              }
              className={`w-10 h-5 rounded-full transition-colors relative ${
                readerSettings.invertColors ? 'bg-sky-500' : 'bg-slate-800'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  readerSettings.invertColors ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Seamless Webtoon Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-300">Seamless Gapless Webtoon</span>
            <button
              onClick={() =>
                setReaderSettings((s) => ({
                  ...s,
                  seamlessWebtoon: !s.seamlessWebtoon,
                }))
              }
              className={`w-10 h-5 rounded-full transition-colors relative ${
                readerSettings.seamlessWebtoon ? 'bg-sky-500' : 'bg-slate-800'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  readerSettings.seamlessWebtoon ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

        </div>
      )}
    </div>
  );
};
