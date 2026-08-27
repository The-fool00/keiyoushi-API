import React, { useState, useEffect, useMemo } from 'react';
import { MangaItem, ExtensionItem } from '../types';
import { api } from '../services/api';
import { ExtensionDetailsModal } from './ExtensionDetailsModal';
import {
  ArrowLeft,
  Search,
  Grid2X2,
  Grid3X3,
  List,
  ExternalLink,
  Settings,
  Heart,
  Zap,
  SlidersHorizontal,
  Plus,
  Check,
  Star,
  BookOpen,
  Filter,
  X,
  RefreshCw,
  Compass,
  Layers,
  ChevronRight,
  Sparkles,
  Info,
} from 'lucide-react';

interface BrowseViewProps {
  onSelectManga: (manga: MangaItem) => void;
  onOpenReader: (manga: MangaItem) => void;
  onToggleLibrary: (manga: MangaItem) => void;
  libraryMangaIds: Set<string>;
  globalSearchQuery?: string;
  activeSourceId?: string;
  onBackToSources?: () => void;
}

export const BrowseView: React.FC<BrowseViewProps> = ({
  onSelectManga,
  onOpenReader,
  onToggleLibrary,
  libraryMangaIds,
  globalSearchQuery = '',
  activeSourceId = 'asurascans',
  onBackToSources,
}) => {
  const [sources, setSources] = useState<{ id: string; name: string; lang: string; icon?: string; baseUrl?: string }[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>(activeSourceId);
  const [viewMode, setViewMode] = useState<'sources' | 'catalog'>('catalog');
  
  // Catalog states
  const [activeFilterTab, setActiveFilterTab] = useState<'popular' | 'latest'>('popular');
  const [gridStyle, setGridStyle] = useState<'comfortable' | 'compact' | 'list'>('comfortable');
  const [showSearchInput, setShowSearchInput] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>(globalSearchQuery);
  const [showFilterDrawer, setShowFilterDrawer] = useState<boolean>(false);
  const [showSourceSettingsModal, setShowSourceSettingsModal] = useState<boolean>(false);
  const [showExtensionInfoModal, setShowExtensionInfoModal] = useState<boolean>(false);

  // Filter criteria
  const [selectedGenres, setSelectedGenres] = useState<Set<string>>(new Set());
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedSort, setSelectedSort] = useState<string>('popularity');
  const [contentRating, setContentRating] = useState<string>('all');

  // Manga list state
  const [mangaList, setMangaList] = useState<MangaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);

  // Available genres for filter drawer
  const availableGenres = [
    'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Isekai',
    'Martial Arts', 'Murim', 'Mystery', 'Psychological', 'Reincarnation',
    'Romance', 'Sci-Fi', 'Shounen', 'Slice of Life', 'Supernatural',
    'System', 'Webtoon'
  ];

  // Load installed sources
  useEffect(() => {
    async function loadSources() {
      try {
        const list = await api.getInstalledSources();
        if (list.length > 0) {
          setSources(list);
          if (!list.some((s) => s.id === selectedSourceId)) {
            setSelectedSourceId(list[0].id);
          }
        } else {
          const defaults = [
            { id: 'asurascans', name: 'Asura Scans', lang: 'en', baseUrl: 'https://asuracomic.net' },
            { id: 'mangadex', name: 'MangaDex', lang: 'all', baseUrl: 'https://mangadex.org' },
            { id: 'comick', name: 'ComicK', lang: 'all', baseUrl: 'https://comick.io' },
            { id: 'mangasee', name: 'MangaSee', lang: 'en', baseUrl: 'https://mangasee123.com' },
          ];
          setSources(defaults);
        }
      } catch (err) {
        console.error('Failed to load sources:', err);
      }
    }
    loadSources();
  }, []);

  // Update selected source when activeSourceId prop changes
  useEffect(() => {
    if (activeSourceId) {
      setSelectedSourceId(activeSourceId);
      setViewMode('catalog');
    }
  }, [activeSourceId]);

  // Fetch manga whenever source, activeFilterTab, or search changes
  const fetchManga = async (resetPage = true) => {
    setLoading(true);
    try {
      let results: MangaItem[] = [];
      if (searchQuery.trim()) {
        results = await api.searchManga(selectedSourceId, searchQuery.trim());
      } else if (activeFilterTab === 'popular') {
        results = await api.getPopularManga(selectedSourceId, resetPage ? 1 : page);
      } else {
        results = await api.getLatestManga(selectedSourceId, resetPage ? 1 : page);
      }

      // Filter locally by drawer genres/status if set
      if (selectedGenres.size > 0) {
        results = results.filter((m) =>
          m.genres?.some((g) => selectedGenres.has(g))
        );
      }

      if (selectedStatus !== 'all') {
        results = results.filter((m) => m.status === selectedStatus);
      }

      if (selectedSort === 'rating') {
        results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (selectedSort === 'title') {
        results.sort((a, b) => a.title.localeCompare(b.title));
      }

      setMangaList(results);
    } catch (err) {
      console.error('Failed to fetch manga from source:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManga();
  }, [selectedSourceId, activeFilterTab, searchQuery, selectedGenres, selectedStatus, selectedSort]);

  // Current active source info
  const currentSource = useMemo(() => {
    const found = sources.find((s) => s.id === selectedSourceId);
    if (found) return found;
    return {
      id: selectedSourceId,
      name: selectedSourceId.includes('asura') ? 'Asura Scans' : selectedSourceId.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      lang: 'en',
      baseUrl: 'https://asuracomic.net',
    };
  }, [sources, selectedSourceId]);

  const sourceDisplayName = useMemo(() => {
    const langSuffix = currentSource.lang ? ` (${currentSource.lang.toUpperCase()})` : ' (EN)';
    return `${currentSource.name}${langSuffix}`;
  }, [currentSource]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) => {
      const next = new Set(prev);
      if (next.has(genre)) next.delete(genre);
      else next.add(genre);
      return next;
    });
  };

  const handleOpenSourceWebsite = () => {
    const url = currentSource.baseUrl || (currentSource.id.includes('asura') ? 'https://asuracomic.net' : currentSource.id.includes('mangadex') ? 'https://mangadex.org' : 'https://comick.io');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4 -mx-2 sm:mx-0">

      {/* Top Bar for the active Source/Extension View (Matching the uploaded image) */}
      <div className="bg-[#171427] border-b border-[#26213f] px-3 sm:px-5 py-3 rounded-2xl flex flex-col gap-3 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          
          {/* Back button & Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              id="source-back-btn"
              onClick={() => {
                if (onBackToSources) onBackToSources();
                else setViewMode((prev) => (prev === 'catalog' ? 'sources' : 'catalog'));
              }}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#231e3d] transition-colors shrink-0"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight truncate flex items-center gap-2">
                <span>{sourceDisplayName}</span>
              </h2>
            </div>
          </div>

          {/* Right Action Icons: Search, Grid View, Webview, Settings */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            
            {/* Search toggle */}
            <button
              id="source-search-toggle"
              onClick={() => setShowSearchInput(!showSearchInput)}
              className={`p-2 rounded-xl transition-colors ${
                showSearchInput || searchQuery
                  ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-[#231e3d]'
              }`}
              title="Search in this source"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Grid view switcher */}
            <button
              id="grid-mode-toggle"
              onClick={() => {
                if (gridStyle === 'comfortable') setGridStyle('compact');
                else if (gridStyle === 'compact') setGridStyle('list');
                else setGridStyle('comfortable');
              }}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#231e3d] transition-colors"
              title={`View Mode: ${gridStyle.toUpperCase()}`}
            >
              {gridStyle === 'comfortable' ? (
                <Grid2X2 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
              ) : gridStyle === 'compact' ? (
                <Grid3X3 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
              ) : (
                <List className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
              )}
            </button>

            {/* Extension Information Modal Opener */}
            <button
              id="source-info-btn"
              onClick={() => setShowExtensionInfoModal(true)}
              className="p-2 rounded-xl text-purple-300 hover:text-white hover:bg-[#231e3d] bg-purple-600/10 border border-purple-500/20 transition-colors"
              title="View Extension Details (Package, Version, Kotlin Source Code)"
            >
              <Info className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
            </button>

            {/* Webview / Open external site */}
            <button
              id="source-webview-btn"
              onClick={handleOpenSourceWebsite}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#231e3d] transition-colors"
              title="Open Source Website in Browser"
            >
              <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Source settings gear */}
            <button
              id="source-settings-btn"
              onClick={() => setShowSourceSettingsModal(true)}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#231e3d] transition-colors"
              title="Source Settings"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Expandable Search Input */}
        {showSearchInput && (
          <div className="relative pt-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search titles in ${currentSource.name}...`}
              className="w-full bg-[#0d0b17] border border-[#30294e] rounded-xl pl-10 pr-10 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Sub-bar with POPULAR, LATEST, and FILTER pills (Exact match to screenshot) */}
        <div className="flex items-center gap-2 pt-1 overflow-x-auto no-scrollbar">
          
          {/* POPULAR button */}
          <button
            id="tab-popular-btn"
            onClick={() => {
              setActiveFilterTab('popular');
              setSearchQuery('');
            }}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              activeFilterTab === 'popular' && !searchQuery
                ? 'bg-[#7c3aed] text-white shadow-lg shadow-purple-600/30'
                : 'bg-[#221c38] text-slate-300 hover:bg-[#2c2449] hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${activeFilterTab === 'popular' && !searchQuery ? 'fill-current text-white' : 'text-purple-400'}`} />
            <span>POPULAR</span>
          </button>

          {/* LATEST button */}
          <button
            id="tab-latest-btn"
            onClick={() => {
              setActiveFilterTab('latest');
              setSearchQuery('');
            }}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              activeFilterTab === 'latest' && !searchQuery
                ? 'bg-[#7c3aed] text-white shadow-lg shadow-purple-600/30'
                : 'bg-[#221c38] text-slate-300 hover:bg-[#2c2449] hover:text-white'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${activeFilterTab === 'latest' && !searchQuery ? 'fill-current text-white' : 'text-purple-400'}`} />
            <span>LATEST</span>
          </button>

          {/* FILTER button (opens filter drawer) */}
          <button
            id="tab-filter-btn"
            onClick={() => setShowFilterDrawer(true)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              selectedGenres.size > 0 || selectedStatus !== 'all' || selectedSort !== 'popularity'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-[#221c38] text-slate-300 hover:bg-[#2c2449] hover:text-white border border-[#332b53]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-purple-400" />
            <span>FILTER</span>
            {selectedGenres.size > 0 && (
              <span className="w-4 h-4 rounded-full bg-white text-purple-900 text-[10px] font-black flex items-center justify-center">
                {selectedGenres.size}
              </span>
            )}
          </button>

          {/* Quick source badge picker on the right */}
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 hidden md:inline">Source:</span>
            <select
              value={selectedSourceId}
              onChange={(e) => setSelectedSourceId(e.target.value)}
              className="bg-[#221c38] border border-[#332b53] rounded-lg px-2.5 py-1 text-xs text-purple-300 font-semibold focus:outline-none focus:border-purple-500 cursor-pointer"
            >
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.lang.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Main Manga Grid (Matching the layout and cards in the uploaded image) */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 p-1">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="relative aspect-[3/4.5] rounded-2xl bg-[#161324] border border-[#26203d] overflow-hidden flex items-center justify-center"
            >
              {/* Spinner on card like in screenshot */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
                <span className="text-[10px] text-purple-300/60 font-mono">Loading...</span>
              </div>
            </div>
          ))}
        </div>
      ) : mangaList.length === 0 ? (
        <div className="text-center py-20 bg-[#141122] rounded-3xl border border-dashed border-[#2b2446] p-8 space-y-4">
          <Compass className="w-12 h-12 text-purple-400/60 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-200">No manga found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No titles matched your query or filters in {currentSource.name}.
            </p>
          </div>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedGenres(new Set());
              setSelectedStatus('all');
              setSelectedSort('popularity');
              setActiveFilterTab('popular');
            }}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className={
            gridStyle === 'list'
              ? 'space-y-3 p-1'
              : gridStyle === 'compact'
              ? 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-2.5 p-1'
              : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 p-1'
          }
        >
          {mangaList.map((manga) => {
            const inLibrary = libraryMangaIds.has(manga.id);

            if (gridStyle === 'list') {
              return (
                <div
                  key={manga.id}
                  id={`manga-item-${manga.id}`}
                  onClick={() => onSelectManga(manga)}
                  className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-[#171427] border border-[#272140] hover:border-purple-500/50 hover:bg-[#1e1a33] transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-[#0d0b17] shrink-0 border border-[#2f274c]">
                      <img
                        src={manga.coverUrl}
                        alt={manga.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e: any) => {
                          e.target.src = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-100 truncate group-hover:text-purple-300 transition-colors">
                          {manga.title}
                        </h4>
                        {inLibrary && (
                          <span className="px-2 py-0.5 rounded-md bg-[#6d28d9] text-white text-[10px] font-bold shrink-0">
                            In Library
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">{manga.author || currentSource.name}</p>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {manga.genres?.slice(0, 3).map((g) => (
                          <span key={g} className="px-1.5 py-0.5 rounded bg-[#251f3b] text-purple-300 text-[10px] font-medium">
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReader(manga);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white text-xs font-semibold border border-purple-500/30 transition-all flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLibrary(manga);
                      }}
                      className={`p-2 rounded-xl text-xs font-semibold transition-all ${
                        inLibrary
                          ? 'bg-[#6d28d9] text-white'
                          : 'bg-[#251f3b] text-slate-300 hover:bg-purple-600 hover:text-white'
                      }`}
                      title={inLibrary ? 'Remove from Library' : 'Add to Library'}
                    >
                      {inLibrary ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={manga.id}
                id={`manga-card-${manga.id}`}
                onClick={() => onSelectManga(manga)}
                className="group relative aspect-[3/4.4] rounded-2xl overflow-hidden bg-[#161324] border border-[#272140] hover:border-purple-500/60 hover:shadow-2xl hover:shadow-purple-950/50 transition-all duration-300 cursor-pointer flex flex-col justify-end select-none"
              >
                {/* Full-bleed Manga Cover Art */}
                <img
                  src={manga.coverUrl}
                  alt={manga.title}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                  loading="lazy"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&auto=format&fit=crop&q=80';
                  }}
                />

                {/* Dark Gradient Overlay for title readability (Matching screenshot) */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0814] via-[#0a0814]/40 to-transparent opacity-90 group-hover:opacity-95 transition-opacity" />

                {/* Top Badges: 'In Library' purple pill and scanlator badge */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10 pointer-events-none">
                  {inLibrary ? (
                    <span className="px-2 py-0.5 rounded-md bg-[#6d28d9] text-white font-bold text-[10px] tracking-wide shadow-md shadow-purple-950/60 border border-purple-400/30">
                      In Library
                    </span>
                  ) : <span />}

                  {manga.rating ? (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-md text-amber-300 font-bold text-[10px] border border-white/10">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      <span>{manga.rating}</span>
                    </span>
                  ) : null}
                </div>

                {/* Bottom Overlay Title & Subtext */}
                <div className="relative z-10 p-3 pt-6 space-y-1">
                  <h3
                    className="font-bold text-xs sm:text-sm text-white leading-snug line-clamp-2 drop-shadow-md group-hover:text-purple-300 transition-colors"
                    title={manga.title}
                  >
                    {manga.title}
                  </h3>

                  {/* Fast Action Buttons on Hover */}
                  <div className="flex items-center justify-between pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReader(manga);
                      }}
                      className="flex items-center gap-1 text-[11px] font-bold text-purple-300 hover:text-white"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read Ch. 1</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLibrary(manga);
                      }}
                      className={`p-1.5 rounded-lg text-xs font-bold shadow-md transition-all ${
                        inLibrary
                          ? 'bg-[#6d28d9] text-white'
                          : 'bg-[#251f3b] text-white hover:bg-purple-600'
                      }`}
                      title={inLibrary ? 'In Library' : 'Add to Library'}
                    >
                      {inLibrary ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Filter Drawer / Slideout Modal (Triggered by FILTER button) */}
      {showFilterDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="bg-[#161324] border-l border-[#272140] w-full max-w-md h-full flex flex-col shadow-2xl p-6 space-y-5 overflow-y-auto">
            
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#272140]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-base text-white">Source Filters ({currentSource.name})</h3>
              </div>
              <button
                onClick={() => setShowFilterDrawer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#251f3b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sort Criteria */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                Sort By
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'popularity', label: 'Popularity' },
                  { id: 'latest', label: 'Latest Updates' },
                  { id: 'rating', label: 'Rating' },
                  { id: 'title', label: 'Alphabetical' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSort(s.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-all ${
                      selectedSort === s.id
                        ? 'bg-[#7c3aed] text-white shadow-md'
                        : 'bg-[#221c38] text-slate-300 hover:bg-[#2b2448]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Criteria */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                Publication Status
              </label>
              <div className="flex flex-wrap gap-2">
                {['all', 'ongoing', 'completed', 'hiatus'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                      selectedStatus === st
                        ? 'bg-[#7c3aed] text-white'
                        : 'bg-[#221c38] text-slate-300 hover:bg-[#2b2448]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Genre Filter Tags */}
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                  Genres ({selectedGenres.size} selected)
                </label>
                {selectedGenres.size > 0 && (
                  <button
                    onClick={() => setSelectedGenres(new Set())}
                    className="text-[11px] text-purple-400 hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto no-scrollbar p-1">
                {availableGenres.map((genre) => {
                  const isSelected = selectedGenres.has(genre);
                  return (
                    <button
                      key={genre}
                      onClick={() => toggleGenre(genre)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-[#7c3aed] text-white shadow-sm'
                          : 'bg-[#221c38] text-slate-300 hover:bg-[#2b2448]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-[#272140] flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  setSelectedGenres(new Set());
                  setSelectedStatus('all');
                  setSelectedSort('popularity');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#221c38] text-slate-300 hover:text-white text-xs font-semibold"
              >
                Reset All
              </button>

              <button
                onClick={() => {
                  setShowFilterDrawer(false);
                  fetchManga(true);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30"
              >
                Apply Filters
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Source Settings Modal */}
      {showSourceSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#171427] border border-[#2a2346] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2346]">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-base text-white">{currentSource.name} Settings</h3>
              </div>
              <button
                onClick={() => setShowSourceSettingsModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-[#0f0d1a] p-3 rounded-xl border border-[#272140] space-y-1">
                <div className="text-slate-400">Base Website URL:</div>
                <div className="font-mono text-purple-300 truncate">{currentSource.baseUrl || 'https://asuracomic.net'}</div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0f0d1a] border border-[#272140]">
                <div>
                  <div className="font-semibold text-slate-200">Cache Images &amp; Chapters</div>
                  <div className="text-[11px] text-slate-500">Speed up chapter loading times</div>
                </div>
                <input type="checkbox" defaultChecked className="accent-purple-500 w-4 h-4 rounded cursor-pointer" />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0f0d1a] border border-[#272140]">
                <div>
                  <div className="font-semibold text-slate-200">Include NSFW (18+) Results</div>
                  <div className="text-[11px] text-slate-500">Allow adult/mature chapter releases</div>
                </div>
                <input type="checkbox" defaultChecked className="accent-purple-500 w-4 h-4 rounded cursor-pointer" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSourceSettingsModal(false)}
                className="px-4 py-2 rounded-xl bg-[#7c3aed] text-white text-xs font-semibold hover:bg-purple-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extension Full Details Modal */}
      {showExtensionInfoModal && (
        <ExtensionDetailsModal
          extension={{
            name: currentSource.name,
            pkg: (currentSource as any).pkg || `eu.kanade.tachiyomi.extension.${currentSource.lang || 'en'}.${currentSource.id}`,
            apk: '',
            lang: currentSource.lang || 'en',
            version: '1.6.67',
            versionCode: 1,
            icon: currentSource.icon || `https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/eu.kanade.tachiyomi.extension.${currentSource.lang || 'en'}.${currentSource.id}.png`,
            nsfw: 0,
            nsfwRating: 'No (Safe)',
            sources: [
              {
                id: currentSource.id,
                name: `${currentSource.name} [${(currentSource.lang || 'EN').toUpperCase()}]`,
                lang: currentSource.lang || 'en',
                baseUrl: currentSource.baseUrl || 'https://asurascans.com',
              }
            ],
            installed: true,
            isInstalled: true,
          }}
          onClose={() => setShowExtensionInfoModal(false)}
          onBrowseSource={(srcId) => {
            setSelectedSourceId(srcId);
            setShowExtensionInfoModal(false);
          }}
        />
      )}

    </div>
  );
};
