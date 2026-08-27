import React, { useState, useEffect } from 'react';
import { HistoryItem } from '../types';
import { api } from '../services/api';
import { History, Trash2, BookOpen, Clock, Calendar } from 'lucide-react';

interface HistoryViewProps {
  onOpenReader: (manga: any, chapterNumber: number | string, chapterId: string) => void;
  onOpenBrowse: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ onOpenReader, onOpenBrowse }) => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const items = await api.getHistory();
      setHistory(items);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleClear = async () => {
    try {
      await api.clearHistory();
      setHistory([]);
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            <span>Reading History</span>
          </h2>
          <p className="text-xs text-slate-400">Track and resume your recent chapters</p>
        </div>

        {history.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-20 bg-slate-900/60 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
          <Clock className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No reading history yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
            Chapters you read will appear here with page progress.
          </p>
          <button
            onClick={onOpenBrowse}
            className="px-4 py-2 rounded-xl bg-sky-500 text-white font-medium text-xs shadow-md shadow-sky-500/20"
          >
            Start Reading Manga
          </button>
        </div>
      ) : (
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800/80 divide-y divide-slate-800/80 overflow-hidden">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-4 hover:bg-slate-800/40 transition-colors gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.coverUrl}
                  alt={item.mangaTitle}
                  className="w-12 h-16 object-cover rounded-lg bg-slate-950 shrink-0"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-200 truncate">{item.mangaTitle}</h4>
                  <p className="text-xs text-sky-400 font-semibold mt-0.5">
                    {item.chapterTitle || `Chapter ${item.chapterNumber}`}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                    <span>
                      Page {item.lastPageRead} of {item.totalPages} ({item.progressPercent}%)
                    </span>
                    <span>•</span>
                    <span>{new Date(item.readAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() =>
                  onOpenReader(
                    {
                      id: item.mangaId,
                      sourceId: item.sourceId,
                      title: item.mangaTitle,
                      coverUrl: item.coverUrl,
                    },
                    item.chapterNumber,
                    item.chapterId
                  )
                }
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-xs shadow-md shadow-sky-500/20 shrink-0 transition-all hover:scale-105"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Continue</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
