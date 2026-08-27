import React, { useState, useEffect } from 'react';
import { ReaderSettings, ExtensionRepo } from '../types';
import { api } from '../services/api';
import {
  Settings,
  Database,
  Server,
  Sliders,
  Shield,
  Trash2,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<ReaderSettings>({
    readerMode: 'webtoon',
    readingDirection: 'vertical',
    background: 'black',
    fitMode: 'width',
    preloadPages: 3,
    showPageNumber: true,
    seamlessWebtoon: true,
    autoScroll: false,
    autoScrollSpeed: 3,
    zoomLevel: 100,
    invertColors: false,
  });

  const [repos, setRepos] = useState<ExtensionRepo[]>([]);
  const [savedMessage, setSavedMessage] = useState<boolean>(false);
  const [serverHealth, setServerHealth] = useState<{ status: string; version: string; service: string } | null>(null);

  useEffect(() => {
    api.getSettings().then((s) => setSettings(s));
    api.getRepos().then((r) => setRepos(r));
    fetch('/api/health')
      .then((res) => res.json())
      .then((h) => setServerHealth(h))
      .catch(console.warn);
  }, []);

  const handleUpdate = async (newSettings: Partial<ReaderSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    await api.updateSettings(updated);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Top Banner */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Settings className="w-4 h-4 text-sky-400" />
            <span>Suwayomi System & Reader Settings</span>
          </h2>
          <p className="text-xs text-slate-400">Configure default preferences, repositories, and server options</p>
        </div>

        {savedMessage && (
          <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 animate-fade-in">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Saved</span>
          </span>
        )}
      </div>

      {/* Reader Default Preferences */}
      <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 p-6 space-y-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 pb-3 border-b border-slate-800">
          <Sliders className="w-4 h-4 text-sky-400" />
          <span>Default Reader Preferences</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Default Reader Mode */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Default Reading Mode
            </label>
            <select
              value={settings.readerMode}
              onChange={(e) => handleUpdate({ readerMode: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="webtoon">Webtoon (Continuous Vertical)</option>
              <option value="single">Single Page</option>
              <option value="double">Double Page (Spread)</option>
            </select>
            <p className="text-[11px] text-slate-500">
              Select your preferred canvas layout when opening chapters.
            </p>
          </div>

          {/* Reading Direction */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Default Reading Direction
            </label>
            <select
              value={settings.readingDirection}
              onChange={(e) => handleUpdate({ readingDirection: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="vertical">Vertical (Top to Bottom)</option>
              <option value="rtl">Right to Left (Japanese Manga)</option>
              <option value="ltr">Left to Right (Western Comic / Manhua)</option>
            </select>
          </div>

          {/* Background Canvas Theme */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Canvas Background Color
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'black', label: 'Pure Black' },
                { id: 'dark', label: 'Dark Slate' },
                { id: 'sepia', label: 'Sepia' },
                { id: 'white', label: 'Clean White' },
              ].map((th) => (
                <button
                  key={th.id}
                  onClick={() => handleUpdate({ background: th.id as any })}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    settings.background === th.id
                      ? 'bg-sky-500 text-white border-sky-400 shadow-md shadow-sky-500/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
          </div>

          {/* Preload count */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Page Preload Ahead</span>
              <span className="font-mono text-sky-400">{settings.preloadPages} pages</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={settings.preloadPages}
              onChange={(e) => handleUpdate({ preloadPages: parseInt(e.target.value, 10) })}
              className="w-full accent-sky-500 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">
              Pre-buffers next pages in background for instant page transitions.
            </p>
          </div>

        </div>
      </div>

      {/* Server & Extension Store Info */}
      <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 pb-3 border-b border-slate-800">
          <Server className="w-4 h-4 text-emerald-400" />
          <span>Suwayomi Server Diagnostics</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-500">Server Service</span>
            <p className="text-sm font-bold text-slate-200 mt-0.5">
              {serverHealth?.service || 'Suwayomi Web Engine'}
            </p>
          </div>
          <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-500">Extension Engine</span>
            <p className="text-sm font-bold text-sky-400 mt-0.5">Keiyoushi Compatible (.pb & .json)</p>
          </div>
          <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-500">Configured Repositories</span>
            <p className="text-sm font-bold text-emerald-400 mt-0.5">{repos.length} Active Stores</p>
          </div>
        </div>

        <div className="pt-2 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300">Default Keiyoushi URL:</p>
          <code className="text-sky-300 font-mono text-[11px] block bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            https://github.com/keiyoushi/extensions/raw/repo/index.pb
          </code>
        </div>
      </div>

    </div>
  );
};
