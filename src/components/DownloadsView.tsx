import React, { useState, useEffect } from 'react';
import { DownloadItem } from '../types';
import { api } from '../services/api';
import { Download, Trash2, BookOpen, HardDrive, CheckCircle2 } from 'lucide-react';

interface DownloadsViewProps {
  onOpenReader: (manga: any, chapterNumber: number | string, chapterId: string) => void;
  onOpenBrowse: () => void;
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({ onOpenReader, onOpenBrowse }) => {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadDownloads = async () => {
    setLoading(true);
    try {
      const items = await api.getDownloads();
      setDownloads(items);
    } catch (err) {
      console.error('Failed to load downloads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDownloads();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await api.removeDownload(id);
      setDownloads((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      console.error('Failed to delete download:', err);
    }
  };

  const totalStorage = downloads.reduce((acc, d) => acc + (d.sizeBytes || 6 * 1024 * 1024), 0);
  const storageMb = (totalStorage / (1024 * 1024)).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Download className="w-4 h-4 text-sky-400" />
            <span>Downloaded Chapters</span>
          </h2>
          <p className="text-xs text-slate-400">Read cached manga chapters without an internet connection</p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs font-mono text-slate-300">
          <HardDrive className="w-3.5 h-3.5 text-sky-400" />
          <span>Storage: {storageMb} MB</span>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-16 bg-slate-900/60 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : downloads.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
          <Download className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No downloaded chapters</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
            Click the download button on any manga chapter list to cache chapters for offline reading.
          </p>
          <button
            onClick={onOpenBrowse}
            className="px-4 py-2 rounded-xl bg-sky-500 text-white font-medium text-xs shadow-md shadow-sky-500/20"
          >
            Browse Manga
          </button>
        </div>
      ) : (
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800/80 divide-y divide-slate-800/80 overflow-hidden">
          {downloads.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-4 hover:bg-slate-800/40 transition-colors gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.coverUrl}
                  alt={item.mangaTitle}
                  className="w-12 h-16 object-cover rounded-lg bg-slate-950 shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-200 truncate">{item.mangaTitle}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-semibold text-sky-400">Chapter {item.chapterNumber}</span>
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.downloadedPages} pages offline</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Added: {new Date(item.dateAdded).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() =>
                    onOpenReader(
                      { id: item.mangaId, sourceId: 'mangadex', title: item.mangaTitle, coverUrl: item.coverUrl },
                      item.chapterNumber,
                      item.chapterId
                    )
                  }
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-sky-500/20"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read</span>
                </button>

                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 text-xs transition-colors"
                  title="Delete Download"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
