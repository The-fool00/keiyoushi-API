import React, { useState, useEffect } from 'react';
import { MangaItem, ChapterItem, Category } from '../types';
import { api } from '../services/api';
import {
  X,
  BookOpen,
  Heart,
  Plus,
  Check,
  Star,
  Calendar,
  Layers,
  ArrowUpDown,
  Search,
  CheckSquare,
  Square,
  Download,
  Share2,
  FolderPlus,
} from 'lucide-react';

interface MangaDetailModalProps {
  manga: MangaItem;
  categories: Category[];
  onClose: () => void;
  onOpenReader: (manga: MangaItem, chapterNumber: number | string, chapterId?: string) => void;
  onToggleLibrary: (manga: MangaItem) => void;
  onToggleFavorite: (manga: MangaItem) => void;
  onUpdateCategory: (manga: MangaItem, categoryId: string) => void;
  inLibrary: boolean;
}

export const MangaDetailModal: React.FC<MangaDetailModalProps> = ({
  manga,
  categories,
  onClose,
  onOpenReader,
  onToggleLibrary,
  onToggleFavorite,
  onUpdateCategory,
  inLibrary,
}) => {
  const [details, setDetails] = useState<MangaItem>(manga);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [chapterSearch, setChapterSearch] = useState<string>('');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [expandedDesc, setExpandedDesc] = useState<boolean>(false);
  const [showCategoryMenu, setShowCategoryMenu] = useState<boolean>(false);

  useEffect(() => {
    let isCancelled = false;
    async function loadData() {
      setLoading(true);
      try {
        const res = await api.getMangaDetails(manga.sourceId, manga.id);
        if (!isCancelled) {
          setDetails(res.manga);
          setChapters(res.chapters);
        }
      } catch (err) {
        console.error('Failed to load manga details:', err);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      isCancelled = true;
    };
  }, [manga.id, manga.sourceId]);

  const filteredChapters = chapters
    .filter((ch) => {
      if (!chapterSearch.trim()) return true;
      const q = chapterSearch.toLowerCase();
      return (
        String(ch.chapterNumber).includes(q) ||
        (ch.title && ch.title.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const numA = typeof a.chapterNumber === 'number' ? a.chapterNumber : parseFloat(a.chapterNumber) || 0;
      const numB = typeof b.chapterNumber === 'number' ? b.chapterNumber : parseFloat(b.chapterNumber) || 0;
      return sortAsc ? numA - numB : numB - numA;
    });

  const toggleChapterRead = (chapterId: string) => {
    setChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, read: !c.read } : c))
    );
  };

  const markAllRead = (readStatus: boolean) => {
    setChapters((prev) => prev.map((c) => ({ ...c, read: readStatus })));
  };

  const handleDownload = async (ch: ChapterItem) => {
    try {
      await api.queueDownload(details, ch.chapterNumber, ch.id, ch.pageCount || 20);
      setChapters((prev) =>
        prev.map((c) => (c.id === ch.id ? { ...c, downloaded: true } : c))
      );
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  const firstChapter = chapters[chapters.length - 1];
  const resumeChapter = details.lastChapterNumber
    ? chapters.find((c) => String(c.chapterNumber) === String(details.lastChapterNumber)) || chapters[0]
    : firstChapter || chapters[0];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6">
      <div
        id="manga-detail-modal"
        className="relative bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Top Floating Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition-colors shadow-lg"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable Container */}
        <div className="overflow-y-auto flex-1 space-y-6">
          
          {/* Header Banner & Metadata */}
          <div className="relative p-6 sm:p-8 bg-gradient-to-b from-slate-800/80 via-slate-900/60 to-slate-900 border-b border-slate-800">
            <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-center sm:items-start">
              
              {/* Cover Image */}
              <div className="w-40 sm:w-48 aspect-[3/4.2] rounded-2xl overflow-hidden shadow-2xl bg-slate-950 border border-slate-700/80 shrink-0">
                <img
                  src={details.coverUrl}
                  alt={details.title}
                  className="w-full h-full object-cover"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&auto=format&fit=crop&q=80';
                  }}
                />
              </div>

              {/* Info Details */}
              <div className="flex-1 space-y-3 text-center sm:text-left min-w-0">
                <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-semibold border border-sky-500/30">
                    {details.sourceName || details.sourceId}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                      details.status === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {details.status}
                  </span>
                  {details.rating && (
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{details.rating}</span>
                    </span>
                  )}
                </div>

                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight">
                  {details.title}
                </h2>

                <div className="text-xs sm:text-sm text-slate-300 flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                  <span>Author: <strong className="text-slate-100">{details.author || 'Unknown'}</strong></span>
                  {details.artist && <span>• Artist: <strong className="text-slate-100">{details.artist}</strong></span>}
                </div>

                {/* Genre Tags */}
                {details.genres && details.genres.length > 0 && (
                  <div className="flex items-center gap-1.5 justify-center sm:justify-start flex-wrap pt-1">
                    {details.genres.map((g) => (
                      <span
                        key={g}
                        className="px-2.5 py-0.5 rounded-lg bg-slate-800/90 text-slate-300 text-xs border border-slate-700/60"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-3 justify-center sm:justify-start flex-wrap">
                  {resumeChapter && (
                    <button
                      onClick={() => onOpenReader(details, resumeChapter.chapterNumber, resumeChapter.id)}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-xs sm:text-sm shadow-lg shadow-sky-500/25 transition-all hover:scale-105"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>
                        {details.lastChapterNumber
                          ? `Resume Ch. ${details.lastChapterNumber}`
                          : `Start Reading (Ch. ${resumeChapter.chapterNumber})`}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => onToggleLibrary(details)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                      inLibrary
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {inLibrary ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    <span>{inLibrary ? 'In Library' : 'Add to Library'}</span>
                  </button>

                  <button
                    onClick={() => onToggleFavorite(details)}
                    className={`p-2.5 rounded-xl border transition-all ${
                      details.favorite
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-rose-400'
                    }`}
                    title="Favorite"
                  >
                    <Heart className={`w-4 h-4 ${details.favorite ? 'fill-current' : ''}`} />
                  </button>

                  {/* Category Dropdown */}
                  {inLibrary && (
                    <div className="relative">
                      <button
                        onClick={() => setShowCategoryMenu(!showCategoryMenu)}
                        className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium border border-slate-700"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        <span>Category</span>
                      </button>

                      {showCategoryMenu && (
                        <div className="absolute left-0 mt-2 w-44 rounded-2xl bg-slate-950 border border-slate-800 p-2 shadow-2xl z-30 space-y-1">
                          {categories.map((cat) => (
                            <button
                              key={cat.id}
                              onClick={() => {
                                onUpdateCategory(details, cat.id);
                                setShowCategoryMenu(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                                details.category === cat.id
                                  ? 'bg-sky-500 text-white'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {cat.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>

            </div>

            {/* Synopsis */}
            {details.description && (
              <div className="mt-6 pt-6 border-t border-slate-800/80">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Synopsis
                </h3>
                <p
                  className={`text-xs sm:text-sm text-slate-300 leading-relaxed ${
                    expandedDesc ? '' : 'line-clamp-3'
                  }`}
                >
                  {details.description}
                </p>
                {details.description.length > 200 && (
                  <button
                    onClick={() => setExpandedDesc(!expandedDesc)}
                    className="text-xs text-sky-400 hover:text-sky-300 font-semibold mt-1"
                  >
                    {expandedDesc ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Chapter List Section */}
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <span>Chapters ({chapters.length})</span>
                </h3>
                <p className="text-xs text-slate-400">Select any chapter to launch reader</p>
              </div>

              {/* Chapter Controls */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={chapterSearch}
                    onChange={(e) => setChapterSearch(e.target.value)}
                    placeholder="Search chapter..."
                    className="bg-slate-950 border border-slate-700/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 w-36 sm:w-44"
                  />
                </div>

                <button
                  onClick={() => setSortAsc(!sortAsc)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                  title="Toggle Ascending / Descending"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{sortAsc ? 'Asc' : 'Desc'}</span>
                </button>

                <button
                  onClick={() => markAllRead(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                  title="Mark all as read"
                >
                  Mark All Read
                </button>
              </div>
            </div>

            {/* Chapters Table */}
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="h-12 bg-slate-800/60 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredChapters.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs bg-slate-950/40 rounded-2xl border border-slate-800">
                No chapters matching search query
              </div>
            ) : (
              <div className="space-y-1.5 divide-y divide-slate-800/60">
                {filteredChapters.map((ch) => (
                  <div
                    key={ch.id}
                    id={`chapter-row-${ch.id}`}
                    className={`flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/60 transition-colors group cursor-pointer ${
                      ch.read ? 'opacity-60' : ''
                    }`}
                  >
                    <div
                      onClick={() => onOpenReader(details, ch.chapterNumber, ch.id)}
                      className="flex items-center gap-3 flex-1 min-w-0"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleChapterRead(ch.id);
                        }}
                        className="text-slate-500 hover:text-sky-400"
                      >
                        {ch.read ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <h4 className="font-semibold text-xs sm:text-sm text-slate-200 group-hover:text-sky-400 truncate">
                          {ch.title || `Chapter ${ch.chapterNumber}`}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          {ch.uploadDate && <span>{ch.uploadDate}</span>}
                          {ch.pageCount && <span>• {ch.pageCount} pages</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleDownload(ch)}
                        className={`p-2 rounded-lg text-xs transition-colors ${
                          ch.downloaded
                            ? 'text-emerald-400 bg-emerald-500/10'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                        }`}
                        title={ch.downloaded ? 'Downloaded' : 'Download Chapter'}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onOpenReader(details, ch.chapterNumber, ch.id)}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-sky-500 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
                      >
                        Read
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
