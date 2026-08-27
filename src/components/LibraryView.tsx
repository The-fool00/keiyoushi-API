import React, { useState, useMemo } from 'react';
import {
  MangaItem,
  Category,
} from '../types';
import {
  Search,
  Filter,
  Grid,
  List,
  Heart,
  BookOpen,
  CheckCircle,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  Bookmark,
  MoreVertical,
} from 'lucide-react';

interface LibraryViewProps {
  library: MangaItem[];
  categories: Category[];
  onSelectManga: (manga: MangaItem) => void;
  onOpenReader: (manga: MangaItem, chapterNumber?: number | string) => void;
  onToggleFavorite: (manga: MangaItem) => void;
  onRemoveFromLibrary: (manga: MangaItem) => void;
  onOpenBrowse: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  library,
  categories,
  onSelectManga,
  onOpenReader,
  onToggleFavorite,
  onRemoveFromLibrary,
  onOpenBrowse,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'title' | 'lastRead' | 'unread' | 'total'>('lastRead');
  const [filterUnreadOnly, setFilterUnreadOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredManga = useMemo(() => {
    let result = [...library];

    // Category filter
    if (selectedCategory !== 'all') {
      if (selectedCategory === 'favorites') {
        result = result.filter((m) => m.favorite);
      } else {
        result = result.filter((m) => m.category === selectedCategory);
      }
    }

    // Unread filter
    if (filterUnreadOnly) {
      result = result.filter((m) => (m.unreadCount || 0) > 0);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.author?.toLowerCase().includes(q) ||
          m.genres?.some((g) => g.toLowerCase().includes(q))
      );
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'unread') return (b.unreadCount || 0) - (a.unreadCount || 0);
      if (sortBy === 'total') return (b.totalChapters || 0) - (a.totalChapters || 0);
      if (sortBy === 'lastRead') {
        const timeA = a.lastReadAt ? new Date(a.lastReadAt).getTime() : 0;
        const timeB = b.lastReadAt ? new Date(b.lastReadAt).getTime() : 0;
        return timeB - timeA;
      }
      return 0;
    });

    return result;
  }, [library, selectedCategory, filterUnreadOnly, searchQuery, sortBy]);

  return (
    <div className="space-y-6">
      {/* Category Pills & Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
        
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          <button
            id="cat-all-btn"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            All Manga ({library.length})
          </button>

          <button
            id="cat-fav-btn"
            onClick={() => setSelectedCategory('favorites')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'favorites'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5 fill-current text-rose-400" />
            <span>Favorites</span>
          </button>

          {categories.map((cat) => {
            const count = library.filter((m) => m.category === cat.id).length;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                id={`cat-btn-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {cat.name} {count > 0 && <span className="opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>

        {/* Filter / Search Controls */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter library..."
              className="w-full bg-slate-950/80 border border-slate-700/60 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-slate-950/80 border border-slate-700/60 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="lastRead">Recent Activity</option>
            <option value="title">Alphabetical (A-Z)</option>
            <option value="unread">Unread Chapters</option>
            <option value="total">Total Chapters</option>
          </select>

          <button
            onClick={() => setFilterUnreadOnly(!filterUnreadOnly)}
            className={`p-2 rounded-xl border text-xs font-medium transition-colors ${
              filterUnreadOnly
                ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                : 'bg-slate-950/80 text-slate-400 border-slate-700/60 hover:text-slate-200'
            }`}
            title="Toggle Unread Only"
          >
            <Clock className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center bg-slate-950/80 border border-slate-700/60 rounded-xl p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-slate-800 text-sky-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-slate-800 text-sky-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Manga Collection Grid / List */}
      {filteredManga.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No manga found in this collection</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
            {library.length === 0
              ? 'Your library is empty. Browse sources and install extensions to start reading.'
              : 'Try changing your category filter or search query.'}
          </p>
          <button
            id="empty-browse-btn"
            onClick={onOpenBrowse}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-medium text-xs shadow-lg shadow-sky-500/20 transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            <span>Explore Manga Catalog</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
          {filteredManga.map((manga) => (
            <div
              key={`${manga.sourceId}-${manga.id}`}
              id={`manga-card-${manga.id}`}
              className="group relative flex flex-col bg-slate-900/80 rounded-2xl overflow-hidden border border-slate-800/80 hover:border-sky-500/50 hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-300"
            >
              {/* Cover Art Container */}
              <div
                onClick={() => onSelectManga(manga)}
                className="relative aspect-[3/4.2] w-full overflow-hidden bg-slate-950 cursor-pointer"
              >
                <img
                  src={manga.coverUrl}
                  alt={manga.title}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/30 opacity-80 group-hover:opacity-60 transition-opacity" />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                  {manga.unreadCount !== undefined && manga.unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-sky-500 text-white font-bold text-[10px] shadow-md shadow-black/40">
                      {manga.unreadCount} unread
                    </span>
                  )}
                  {manga.favorite && (
                    <span className="p-1 rounded-md bg-rose-500/80 backdrop-blur-md text-white">
                      <Heart className="w-3 h-3 fill-current" />
                    </span>
                  )}
                </div>

                {/* Source Badge */}
                <div className="absolute bottom-2.5 left-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-900/80 backdrop-blur-md text-slate-300 text-[10px] font-medium border border-slate-700/60">
                    {manga.sourceName || manga.sourceId}
                  </span>
                </div>
              </div>

              {/* Info Body */}
              <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h4
                    onClick={() => onSelectManga(manga)}
                    className="font-semibold text-xs text-slate-100 line-clamp-2 cursor-pointer hover:text-sky-400 transition-colors"
                    title={manga.title}
                  >
                    {manga.title}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{manga.author || 'Manga'}</p>
                </div>

                {/* Bottom Quick Action */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => onOpenReader(manga, manga.lastChapterNumber || 1)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{manga.lastChapterNumber ? `Ch. ${manga.lastChapterNumber}` : 'Read'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleFavorite(manga)}
                      className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                      title="Favorite"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${manga.favorite ? 'text-rose-500 fill-rose-500' : ''}`}
                      />
                    </button>
                    <button
                      onClick={() => onRemoveFromLibrary(manga)}
                      className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                      title="Remove from Library"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List Mode */
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800/80 divide-y divide-slate-800/80 overflow-hidden">
          {filteredManga.map((manga) => (
            <div
              key={`${manga.sourceId}-${manga.id}`}
              className="flex items-center justify-between p-3.5 hover:bg-slate-800/40 transition-colors gap-4"
            >
              <div
                onClick={() => onSelectManga(manga)}
                className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0"
              >
                <img
                  src={manga.coverUrl}
                  alt={manga.title}
                  className="w-12 h-16 object-cover rounded-lg bg-slate-950 shrink-0"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-slate-100 hover:text-sky-400 truncate">
                    {manga.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
                    <span>{manga.author || 'Unknown Author'}</span>
                    <span>•</span>
                    <span className="text-sky-400 font-medium">{manga.sourceName || manga.sourceId}</span>
                    <span>•</span>
                    <span>{manga.totalChapters || 0} chapters</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {manga.unreadCount !== undefined && manga.unreadCount > 0 && (
                  <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-semibold border border-sky-500/30">
                    {manga.unreadCount} unread
                  </span>
                )}

                <button
                  onClick={() => onOpenReader(manga, manga.lastChapterNumber || 1)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-sky-500/20"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </button>

                <button
                  onClick={() => onToggleFavorite(manga)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                >
                  <Heart className={`w-4 h-4 ${manga.favorite ? 'text-rose-500 fill-rose-500' : ''}`} />
                </button>

                <button
                  onClick={() => onRemoveFromLibrary(manga)}
                  className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
