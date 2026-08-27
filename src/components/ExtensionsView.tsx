import React, { useState, useEffect, useMemo } from 'react';
import { ExtensionItem, ExtensionRepo } from '../types';
import { api } from '../services/api';
import { ExtensionDetailsModal } from './ExtensionDetailsModal';
import {
  Puzzle,
  Download,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  Plus,
  ExternalLink,
  ShieldAlert,
  Globe,
  Layers,
  Database,
  Info,
  Package,
  Zap,
  ArrowRight,
  Check,
  AlertCircle,
} from 'lucide-react';

interface ExtensionsViewProps {
  onExtensionInstalled?: () => void;
  onOpenSource?: (sourceId: string) => void;
}

export const ExtensionsView: React.FC<ExtensionsViewProps> = ({ onExtensionInstalled, onOpenSource }) => {
  const [extensions, setExtensions] = useState<ExtensionItem[]>([]);
  const [repos, setRepos] = useState<ExtensionRepo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [allowNsfw, setAllowNsfw] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'all' | 'installed' | 'repos'>('all');
  const [installingPkgs, setInstallingPkgs] = useState<Set<string>>(new Set());

  // URL loader bar state
  const [inputUrl, setInputUrl] = useState<string>('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb');
  const [customRepoName, setCustomRepoName] = useState<string>('Keiyoushi Extensions (PB Index)');
  const [urlLoading, setUrlLoading] = useState<boolean>(false);
  const [loadStatusMessage, setLoadStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal for new repo
  const [showAddRepoModal, setShowAddRepoModal] = useState<boolean>(false);
  const [newRepoName, setNewRepoName] = useState<string>('Keiyoushi Repository');
  const [newRepoUrl, setNewRepoUrl] = useState<string>('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb');

  // Modal for extension details
  const [selectedExtDetail, setSelectedExtDetail] = useState<ExtensionItem | null>(null);

  const loadData = async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);

      const [extList, repoList] = await Promise.all([
        api.getExtensions(undefined, undefined, undefined, forceRefresh),
        api.getRepos(),
      ]);

      setExtensions(extList);
      setRepos(repoList);
    } catch (err) {
      console.error('Failed to load extension repository:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLoadFromUrl = async (urlToLoad = inputUrl, nameToLoad = customRepoName) => {
    if (!urlToLoad.trim()) return;
    setUrlLoading(true);
    setLoadStatusMessage(null);
    try {
      const res = await api.loadRepoUrl(urlToLoad.trim(), nameToLoad.trim());
      setLoadStatusMessage({
        type: 'success',
        text: `Successfully parsed ${res.extensionCount} extensions & ${res.totalSources} manga sources from ${urlToLoad.endsWith('.pb') ? 'index.pb (Protobuf)' : 'index.min.json'}!`,
      });
      await loadData(true);
      if (onExtensionInstalled) onExtensionInstalled();
    } catch (err: any) {
      console.error('Failed to load repo from URL:', err);
      setLoadStatusMessage({
        type: 'error',
        text: err.message || 'Failed to fetch or parse repository from the provided URL.',
      });
    } finally {
      setUrlLoading(false);
    }
  };

  const handleInstall = async (ext: ExtensionItem) => {
    setInstallingPkgs((prev) => new Set(prev).add(ext.pkg));
    try {
      await api.installExtension(ext.pkg);
      setExtensions((prev) =>
        prev.map((e) => (e.pkg === ext.pkg ? { ...e, installed: true, isInstalled: true } : e))
      );
      if (onExtensionInstalled) onExtensionInstalled();
    } catch (err) {
      console.error('Failed to install extension:', err);
    } finally {
      setInstallingPkgs((prev) => {
        const next = new Set(prev);
        next.delete(ext.pkg);
        return next;
      });
    }
  };

  const handleUninstall = async (ext: ExtensionItem) => {
    setInstallingPkgs((prev) => new Set(prev).add(ext.pkg));
    try {
      await api.uninstallExtension(ext.pkg);
      setExtensions((prev) =>
        prev.map((e) => (e.pkg === ext.pkg ? { ...e, installed: false, isInstalled: false } : e))
      );
      if (onExtensionInstalled) onExtensionInstalled();
    } catch (err) {
      console.error('Failed to uninstall extension:', err);
    } finally {
      setInstallingPkgs((prev) => {
        const next = new Set(prev);
        next.delete(ext.pkg);
        return next;
      });
    }
  };

  const handleAddRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoUrl.trim()) return;
    try {
      setRefreshing(true);
      await api.loadRepoUrl(newRepoUrl, newRepoName);
      setShowAddRepoModal(false);
      await loadData(true);
    } catch (err) {
      console.error('Failed to add repo:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRemoveRepo = async (repoId: string) => {
    try {
      await api.removeRepo(repoId);
      setRepos((prev) => prev.filter((r) => r.id !== repoId));
      await loadData(false);
    } catch (err) {
      console.error('Failed to remove repo:', err);
    }
  };

  // Filtered extensions
  const filteredExtensions = useMemo(() => {
    let list = [...extensions];

    if (activeTab === 'installed') {
      list = list.filter((e) => e.installed || e.isInstalled);
    }

    if (selectedLang !== 'all') {
      list = list.filter((e) => e.lang === selectedLang || e.lang === 'all');
    }

    if (!allowNsfw) {
      list = list.filter((e) => !e.nsfw || e.nsfw === 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.pkg.toLowerCase().includes(q) ||
          e.sources?.some((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))
      );
    }

    return list;
  }, [extensions, activeTab, selectedLang, allowNsfw, searchQuery]);

  const installedCount = useMemo(() => {
    return extensions.filter((e) => e.installed || e.isInstalled).length;
  }, [extensions]);

  const totalSourcesCount = useMemo(() => {
    return extensions.reduce((acc, e) => acc + (e.sources?.length || 0), 0);
  }, [extensions]);

  const languages = [
    { code: 'all', label: 'All Languages' },
    { code: 'en', label: 'English' },
    { code: 'ja', label: 'Japanese' },
    { code: 'es', label: 'Spanish' },
    { code: 'fr', label: 'French' },
    { code: 'ko', label: 'Korean' },
    { code: 'zh', label: 'Chinese' },
    { code: 'id', label: 'Indonesian' },
    { code: 'pt', label: 'Portuguese' },
    { code: 'ru', label: 'Russian' },
    { code: 'de', label: 'German' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Keiyoushi Repository Header Banner & Live URL Loader */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-sky-950 border border-slate-800 p-6 md:p-8 shadow-xl">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-bold border border-sky-500/30 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-sky-400" />
                  Protobuf Engine (.pb) Active
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                  {extensions.length.toLocaleString()} Extensions ({totalSourcesCount.toLocaleString()} Sources)
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                Load Extensions from Repository URL
              </h2>
              <p className="text-xs md:text-sm text-slate-300 max-w-3xl leading-relaxed">
                Provide any repository URL (targeting Keiyoushi <code className="text-sky-300 font-mono text-xs bg-slate-950/60 px-1.5 py-0.5 rounded">index.pb</code> protobuf or <code className="text-sky-300 font-mono text-xs bg-slate-950/60 px-1.5 py-0.5 rounded">index.min.json</code>) to decompress, parse extension packages, and activate manga sources instantly.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="refresh-repo-btn"
                onClick={() => loadData(true)}
                disabled={refreshing || urlLoading}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700/80 transition-all disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-sky-400' : ''}`} />
                <span>{refreshing ? 'Syncing...' : 'Sync All'}</span>
              </button>

              <button
                id="add-repo-modal-btn"
                onClick={() => setShowAddRepoModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-md shadow-sky-500/20 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Repo</span>
              </button>
            </div>
          </div>

          {/* Quick Preset Badges */}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="text-[11px] font-semibold text-slate-400">Quick Presets:</span>
            <button
              onClick={() => {
                setInputUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb');
                setCustomRepoName('Keiyoushi Official (index.pb)');
                handleLoadFromUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb', 'Keiyoushi Official (index.pb)');
              }}
              className="px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 text-[11px] font-medium border border-sky-500/30 transition-colors flex items-center gap-1"
            >
              <span>index.pb (Official Keiyoushi)</span>
            </button>
            <button
              onClick={() => {
                setInputUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json');
                setCustomRepoName('Keiyoushi Official (index.min.json)');
                handleLoadFromUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json', 'Keiyoushi Official (index.min.json)');
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium border border-slate-700 transition-colors"
            >
              <span>index.min.json</span>
            </button>
          </div>

          {/* URL Input Form */}
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="relative flex-1">
              <Database className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-400" />
              <input
                id="repo-url-input"
                type="url"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="Enter repository index.pb or index.min.json URL..."
                className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 placeholder-slate-500"
              />
            </div>

            <button
              id="load-url-btn"
              onClick={() => handleLoadFromUrl()}
              disabled={urlLoading || !inputUrl.trim()}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 shrink-0"
            >
              {urlLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Parsing Protobuf...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4" />
                  <span>Load & Parse URL</span>
                </>
              )}
            </button>
          </div>

          {/* Feedback banner */}
          {loadStatusMessage && (
            <div
              className={`p-3 rounded-xl flex items-center gap-2 text-xs font-medium ${
                loadStatusMessage.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
              }`}
            >
              {loadStatusMessage.type === 'success' ? (
                <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{loadStatusMessage.text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs & Search Filters */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Tabs */}
          <div className="flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-700/60 w-fit">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Puzzle className="w-3.5 h-3.5" />
              <span>Available ({extensions.length.toLocaleString()})</span>
            </button>

            <button
              onClick={() => setActiveTab('installed')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'installed'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Installed Sources ({installedCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('repos')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'repos'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span>Repositories ({repos.length})</span>
            </button>
          </div>

          {/* Search Bar & Language Selector */}
          {activeTab !== 'repos' && (
            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap flex-1 md:max-w-md justify-end">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter 1,300+ extensions or sources..."
                  className="w-full bg-slate-950/80 border border-slate-700/60 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className="bg-slate-950/80 border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setAllowNsfw(!allowNsfw)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  allowNsfw
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-slate-950/80 text-slate-400 border-slate-700/60 hover:text-slate-200'
                }`}
                title="Toggle 18+ NSFW Extensions"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-[11px]">{allowNsfw ? 'NSFW: ON' : 'NSFW: OFF'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'repos' ? (
        /* Repository Manager Tab */
        <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-100">Configured Extension Repositories</h3>
              <p className="text-xs text-slate-400">
                Suwayomi fetches repository indexes from these URLs (supports .pb Protobuf and .min.json indices)
              </p>
            </div>
            <button
              onClick={() => setShowAddRepoModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors"
            >
              + Add Repository
            </button>
          </div>

          <div className="divide-y divide-slate-800">
            {repos.map((repo) => (
              <div key={repo.id} className="py-4 flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm text-slate-200 truncate">{repo.name}</h4>
                    {repo.isActive ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                        DISABLED
                      </span>
                    )}
                    {repo.url.endsWith('.pb') && (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 text-[10px] font-mono">
                        PROTOBUF
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-sky-400/90 truncate max-w-xl">{repo.url}</p>
                  <p className="text-[11px] text-slate-500">
                    Last synced: {repo.lastUpdated ? new Date(repo.lastUpdated).toLocaleString() : 'Just now'} • {repo.extensionCount || extensions.length} extensions parsed
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleLoadFromUrl(repo.url, repo.name)}
                    disabled={urlLoading}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                    title="Force reload index from URL"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  {repo.id !== 'keiyoushi-official' && (
                    <button
                      onClick={() => handleRemoveRepo(repo.id)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 text-xs transition-colors"
                      title="Remove repo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800/80 animate-pulse flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-800 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-slate-800 rounded w-3/4" />
                <div className="h-3 bg-slate-800 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredExtensions.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
          <Puzzle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No extensions matched your filter</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            Try searching for a different extension name, resetting language filters, or clicking "Load & Parse URL" above to reload the repository.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedLang('all');
              setAllowNsfw(true);
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Extension Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExtensions.map((ext) => {
            const isInstalled = ext.installed || ext.isInstalled;
            const isBusy = installingPkgs.has(ext.pkg);

            return (
              <div
                key={ext.pkg}
                id={`ext-card-${ext.pkg}`}
                className="flex flex-col justify-between bg-slate-900/80 rounded-2xl p-4 border border-slate-800/80 hover:border-slate-700 hover:shadow-lg transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center p-1.5">
                        <img
                          src={ext.icon}
                          alt={ext.name}
                          className="w-full h-full object-contain"
                          onError={(e: any) => {
                            e.target.src =
                              'https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/tachiyomi.default.png';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-sm text-slate-100 truncate">{ext.name}</h4>
                          {ext.nsfw ? (
                            <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 font-bold text-[9px] border border-rose-500/30">
                              18+
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] font-mono text-slate-400 truncate">{ext.pkg}</p>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono shrink-0">
                      v{ext.version}
                    </span>
                  </div>

                  {/* Sources Preview */}
                  {ext.sources && ext.sources.length > 0 && (
                    <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-500 font-medium">Sources:</span>
                      {ext.sources.slice(0, 3).map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            if (onOpenSource) onOpenSource(s.id);
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-950 hover:bg-purple-950 text-slate-400 hover:text-purple-300 text-[10px] font-medium border border-slate-800 hover:border-purple-600 transition-colors"
                          title={`Open ${s.name} catalog`}
                        >
                          {s.name} ({s.lang.toUpperCase()})
                        </button>
                      ))}
                      {ext.sources.length > 3 && (
                        <span className="text-[10px] text-slate-500 font-medium">
                          +{ext.sources.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Action Row */}
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[10px] uppercase font-bold">
                      {ext.lang}
                    </span>
                    <button
                      onClick={() => setSelectedExtDetail(ext)}
                      className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors"
                    >
                      <Info className="w-3 h-3" />
                      <span>Details</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Open / Browse Button */}
                    <button
                      onClick={() => {
                        const targetSourceId = ext.sources?.[0]?.id || ext.pkg.split('.').pop() || 'asurascans';
                        if (onOpenSource) onOpenSource(targetSourceId);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white text-xs font-semibold border border-purple-500/30 transition-all"
                      title="Open source manga catalog"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Browse</span>
                    </button>

                    {isInstalled ? (
                      <button
                        onClick={() => handleUninstall(ext)}
                        disabled={isBusy}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Uninstall</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleInstall(ext)}
                        disabled={isBusy}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-md shadow-sky-500/20 transition-all hover:scale-105 disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isBusy ? 'Installing...' : 'Install'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Repository Modal */}
      {showAddRepoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Database className="w-4 h-4 text-sky-400" />
                <span>Add Extension Repository URL</span>
              </h3>
              <button
                onClick={() => setShowAddRepoModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddRepo} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Repository Name
                </label>
                <input
                  type="text"
                  value={newRepoName}
                  onChange={(e) => setNewRepoName(e.target.value)}
                  placeholder="e.g. Keiyoushi Official"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Repository Index URL (.pb or .min.json)
                </label>
                <input
                  type="url"
                  value={newRepoUrl}
                  onChange={(e) => setNewRepoUrl(e.target.value)}
                  placeholder="https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                  required
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports Protobuf index files like: <br />
                  <code className="text-sky-300 font-mono text-[10px]">https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb</code>
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRepoModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-md shadow-sky-500/20"
                >
                  Parse & Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Extension Details Modal with Kotlin Code Viewer & API inspector */}
      {selectedExtDetail && (
        <ExtensionDetailsModal
          extension={selectedExtDetail}
          onClose={() => setSelectedExtDetail(null)}
          onBrowseSource={onOpenSource}
          onToggleInstall={(pkg, isInstalled) => {
            if (isInstalled) {
              handleUninstall(selectedExtDetail);
            } else {
              handleInstall(selectedExtDetail);
            }
          }}
        />
      )}

    </div>
  );
};
