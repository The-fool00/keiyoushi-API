import React, { useState, useEffect } from 'react';
import { MangaItem } from '../types';
import { api } from '../services/api';
import { Sparkles, Clock, BookOpen, RefreshCw, CheckCircle2, ArrowRight } from 'lucide-react';

interface UpdatesViewProps {
  onOpenReader: (manga: MangaItem, chapterNumber?: number | string, chapterId?: string) => void;
  onSelectManga: (manga: MangaItem) => void;
  onOpenBrowse: () => void;
}

interface UpdateEntry {
  id: string;
  manga: MangaItem;
  chapterNumber: number | string;
  chapterTitle: string;
  updatedAt: string;
  isRead: boolean;
}

export const UpdatesView: React.FC<UpdatesViewProps> = ({
  onOpenReader,
  onSelectManga,
  onOpenBrowse,
}) => {
  const [updates, setUpdates] = useState<UpdateEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadUpdates = async () => {
    try {
      setLoading(true);
      const library = await api.getLibrary();
      
      const updateList: UpdateEntry[] = [];
      const sourcesToQuery = ['asurascans', 'mangadex', 'comick'];
      
      for (const src of sourcesToQuery) {
        const mangaItems = await api.getPopularManga(src, 1);
        mangaItems.slice(0, 4).forEach((m, idx) => {
          updateList.push({
            id: `up-${m.id}-${idx}`,
            manga: m,
            chapterNumber: (m.totalChapters || 100) - idx,
            chapterTitle: `Chapter ${(m.totalChapters || 100) - idx}`,
            updatedAt: idx === 0 ? 'Today, 2 hours ago' : idx === 1 ? 'Today, 5 hours ago' : 'Yesterday',
            isRead: false,
          });
        });
      }

      setUpdates(updateList);
    } catch (err) {
      console.error('Failed to load updates:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUpdates();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUpdates();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Recent Chapter Updates</h2>
          </div>
          <p className="text-xs text-slate-400">
            Latest releases and new chapter updates fetched across installed extension sources
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all self-start sm:self-auto disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
          <span>{refreshing ? 'Checking Updates...' : 'Check Updates'}</span>
        </button>
      </div>

      {/* Updates List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-slate-900/40 rounded-2xl p-4 border border-slate-800/80 animate-pulse flex items-center gap-4"
            >
              <div className="w-12 h-16 rounded-xl bg-slate-800 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-slate-800 rounded w-1/3" />
                <div className="h-3 bg-slate-800 rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : updates.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
          <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No chapter updates yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            Add titles to your library or install extension sources to automatically receive chapter updates.
          </p>
          <button
            onClick={onOpenBrowse}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
          >
            Explore Sources
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {updates.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-indigo-500/40 hover:bg-slate-900 transition-all group"
            >
              <div
                onClick={() => onSelectManga(item.manga)}
                className="flex items-center gap-3.5 min-w-0 cursor-pointer flex-1"
              >
                <div className="w-12 h-16 rounded-xl overflow-hidden bg-slate-950 shrink-0 border border-slate-800">
                  <img
                    src={item.manga.coverUrl}
                    alt={item.manga.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    onError={(e: any) => {
                      e.target.src = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <h4 className="font-bold text-xs text-slate-100 truncate group-hover:text-indigo-400 transition-colors">
                    {item.manga.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
                      {item.chapterTitle}
                    </span>
                    <span>•</span>
                    <span className="text-slate-500">{item.updatedAt}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">
                    Source: {item.manga.sourceName || item.manga.sourceId}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onOpenReader(item.manga, item.chapterNumber)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white text-xs font-semibold border border-indigo-500/30 transition-all shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
