import React, { useState, useEffect } from 'react';
import { ExtensionItem } from '../types';
import { api } from '../services/api';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  Code,
  Globe,
  ShieldCheck,
  ShieldAlert,
  Download,
  Trash2,
  Zap,
  FileCode,
  Terminal,
  RefreshCw,
  Info,
  Sparkles,
} from 'lucide-react';

interface ExtensionDetailsModalProps {
  extension: ExtensionItem;
  onClose: () => void;
  onBrowseSource?: (sourceId: string) => void;
  onToggleInstall?: (pkg: string, isInstalled: boolean) => void;
}

export const ExtensionDetailsModal: React.FC<ExtensionDetailsModalProps> = ({
  extension,
  onClose,
  onBrowseSource,
  onToggleInstall,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'kotlin' | 'api'>('overview');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  // Kotlin source code state
  const [kotlinCode, setKotlinCode] = useState<string>('');
  const [loadingCode, setLoadingCode] = useState<boolean>(false);
  const [codeUrl, setCodeUrl] = useState<string>('');
  const [isFallbackCode, setIsFallbackCode] = useState<boolean>(false);

  // Full source details state
  const [detailedExt, setDetailedExt] = useState<ExtensionItem>(extension);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(true);

  // Compute and format metadata
  const isSafe = !extension.nsfw || extension.nsfw === 0;
  const nsfwRating = extension.nsfwRating || (isSafe ? 'No (Safe)' : '18+ (NSFW)');

  const pkgParts = (extension.pkg || '').split('.');
  const lastPart = pkgParts[pkgParts.length - 1] || 'asurascans';
  const extLang = pkgParts.length >= 5 ? pkgParts[4] : extension.lang || 'en';

  const defaultKotlinUrl =
    extension.sourceCodeUrl ||
    `https://raw.githubusercontent.com/keiyoushi/extensions-source/main/src/${extLang}/${lastPart}/src/eu/kanade/tachiyomi/extension/${extLang}/${lastPart}/${extension.name.replace(/[^a-zA-Z0-9]/g, '') || 'Source'}.kt`;

  const defaultGithubUrl =
    extension.githubUrl ||
    `https://github.com/keiyoushi/extensions-source/tree/main/src/${extLang}/${lastPart}`;

  const defaultBaseUrl =
    lastPart === 'asurascans'
      ? 'https://asurascans.com'
      : lastPart === 'mangadex'
      ? 'https://mangadex.org'
      : lastPart === 'comick'
      ? 'https://comick.io'
      : `https://${lastPart}.com`;

  // Fetch full details and Kotlin code
  useEffect(() => {
    let mounted = true;

    const loadDetails = async () => {
      try {
        setLoadingDetails(true);
        const data = await api.getSourceDetails(extension.pkg);
        if (mounted && data && data.pkg) {
          setDetailedExt((prev) => ({ ...prev, ...data }));
        }
      } catch (e) {
        console.error('Failed to load source details:', e);
      } finally {
        if (mounted) setLoadingDetails(false);
      }
    };

    loadDetails();
    return () => {
      mounted = false;
    };
  }, [extension.pkg]);

  // Load Kotlin source when switching to kotlin tab or on mount
  useEffect(() => {
    if (activeTab === 'kotlin' && !kotlinCode) {
      fetchKotlinCode();
    }
  }, [activeTab]);

  const fetchKotlinCode = async () => {
    try {
      setLoadingCode(true);
      const res = await api.getKotlinSourceCode(detailedExt.sourceCodeUrl || defaultKotlinUrl, detailedExt.pkg);
      setKotlinCode(res.code);
      setCodeUrl(res.url);
      setIsFallbackCode(res.isFallback);
    } catch (e) {
      console.error('Failed to fetch Kotlin code:', e);
      setKotlinCode('// Unable to fetch Kotlin source code from repository');
    } finally {
      setLoadingCode(false);
    }
  };

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const sourcesList = detailedExt.sources && detailedExt.sources.length > 0
    ? detailedExt.sources
    : [
        {
          id: lastPart,
          name: `${detailedExt.name} [${detailedExt.lang.toUpperCase()}]`,
          lang: detailedExt.lang,
          baseUrl: defaultBaseUrl,
        },
      ];

  const rawApiJson = JSON.stringify(
    {
      id: detailedExt.pkg,
      name: detailedExt.name,
      pkg: detailedExt.pkg,
      version: detailedExt.version || '1.6.67',
      lang: detailedExt.lang,
      sourceCodeUrl: detailedExt.sourceCodeUrl || defaultKotlinUrl,
      githubUrl: detailedExt.githubUrl || defaultGithubUrl,
      nsfwRating: detailedExt.nsfwRating || nsfwRating,
      isNsfw: !isSafe,
      registeredSources: sourcesList.map((s) => ({
        id: s.id,
        name: s.name.includes('[') ? s.name : `${s.name} [${(s.lang || detailedExt.lang).toUpperCase()}]`,
        lang: s.lang || detailedExt.lang,
        baseUrl: s.baseUrl || defaultBaseUrl,
      })),
      installed: detailedExt.installed || detailedExt.isInstalled || false,
    },
    null,
    2
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div
        id="extension-details-modal"
        className="bg-[#151226] border border-[#2d264a] w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Header */}
        <div className="p-5 bg-[#19152e] border-b border-[#2d264a] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#221c3d] border border-[#372f5c] p-2 flex items-center justify-center shrink-0 shadow-md">
              <img
                src={detailedExt.icon || `https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/${detailedExt.pkg}.png`}
                alt={detailedExt.name}
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-white truncate">
                  {detailedExt.name}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-300 border border-purple-500/40 text-[11px] font-bold">
                  v{detailedExt.version || '1.6.67'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] font-semibold uppercase">
                  {detailedExt.lang}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-1 truncate select-all">
                {detailedExt.pkg}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Browse button */}
            <button
              id="ext-details-browse-btn"
              onClick={() => {
                const targetSrc = sourcesList[0]?.id || lastPart;
                if (onBrowseSource) {
                  onBrowseSource(targetSrc);
                  onClose();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Browse Catalog</span>
            </button>

            {/* Close Button */}
            <button
              id="ext-details-close-btn"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#251f42] transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 py-2.5 bg-[#120f21] border-b border-[#26203f]">
          <button
            id="tab-ext-overview"
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[#201a38]'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Extension Details</span>
          </button>

          <button
            id="tab-ext-kotlin"
            onClick={() => setActiveTab('kotlin')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'kotlin'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[#201a38]'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Kotlin Source Code</span>
          </button>

          <button
            id="tab-ext-api"
            onClick={() => setActiveTab('api')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'api'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[#201a38]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>API Response (/v1/sources)</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* TAB 1: OVERVIEW (EXACT USER SPECIFICATION) */}
          {activeTab === 'overview' && (
            <div className="space-y-5 animate-fadeIn">
              
              {/* Primary Key-Value Specifications */}
              <div className="bg-[#19152e] border border-[#2d264a] rounded-2xl p-4 sm:p-5 space-y-4">
                
                {/* Site Name */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#2d264a] gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Site Name
                  </span>
                  <span className="text-sm font-black text-white">
                    {detailedExt.name}
                  </span>
                </div>

                {/* Package */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#2d264a] gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Package Identifier
                  </span>
                  <div className="flex items-center gap-2">
                    <code className="text-xs font-mono text-purple-300 bg-[#231c3f] px-2.5 py-1 rounded-lg border border-[#3b2f66] select-all">
                      {detailedExt.pkg}
                    </code>
                    <button
                      onClick={() => copyToClipboard(detailedExt.pkg, 'pkg')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#2e2652] transition-colors"
                      title="Copy package ID"
                    >
                      {copiedField === 'pkg' ? (
                        <Check className="w-3.5 h-3.5 text-green-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Version */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#2d264a] gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Version
                  </span>
                  <span className="text-sm font-bold font-mono text-emerald-400">
                    {detailedExt.version || '1.6.67'}
                  </span>
                </div>

                {/* Language */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-[#2d264a] gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Language
                  </span>
                  <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-md bg-purple-600/20 text-purple-300 border border-purple-500/30">
                    {detailedExt.lang}
                  </span>
                </div>

                {/* Kotlin Source Code URL */}
                <div className="flex flex-col pb-3.5 border-b border-[#2d264a] gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Source Code Repository Link
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(detailedExt.sourceCodeUrl || defaultKotlinUrl, 'sourceUrl')}
                        className="flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-300 font-semibold"
                      >
                        {copiedField === 'sourceUrl' ? (
                          <>
                            <Check className="w-3 h-3 text-green-400" />
                            <span className="text-green-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setActiveTab('kotlin')}
                        className="flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-300 font-semibold cursor-pointer"
                      >
                        <Code className="w-3 h-3" />
                        <span>View Code</span>
                      </button>
                    </div>
                  </div>
                  <a
                    href={detailedExt.sourceCodeUrl || defaultKotlinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono text-purple-300 hover:text-purple-200 bg-[#211a3b] p-2.5 rounded-xl border border-[#372c5e] break-all flex items-center justify-between group hover:border-purple-500/60 transition-all"
                  >
                    <span>{detailedExt.sourceCodeUrl || defaultKotlinUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2 text-slate-500 group-hover:text-purple-400" />
                  </a>
                </div>

                {/* NSFW Rating */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    NSFW Rating
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isSafe ? (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>No (Safe)</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 text-xs font-bold">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>18+ (NSFW)</span>
                      </span>
                    )}
                  </div>
                </div>

              </div>

              {/* Registered Manga Sources Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-purple-400" />
                    <span>Registered Manga Sources</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-semibold">
                    {sourcesList.length} source{sourcesList.length > 1 ? 's' : ''} available
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {sourcesList.map((src) => {
                    const srcBaseUrl = src.baseUrl || defaultBaseUrl;
                    return (
                      <div
                        key={src.id}
                        className="bg-[#19152e] border border-[#2d264a] hover:border-purple-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white truncate">
                              {src.name.includes('[') ? src.name : `${src.name} [${(src.lang || detailedExt.lang).toUpperCase()}]`}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 text-[10px] font-bold border border-purple-800/60 uppercase">
                              {src.lang || detailedExt.lang}
                            </span>
                          </div>
                          <a
                            href={srcBaseUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-mono text-purple-400 hover:text-purple-300 hover:underline flex items-center gap-1"
                          >
                            <span>{srcBaseUrl}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            id={`browse-source-${src.id}`}
                            onClick={() => {
                              if (onBrowseSource) {
                                onBrowseSource(src.id);
                                onClose();
                              }
                            }}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-bold transition-all cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Browse Catalog</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Install / Uninstall Controls */}
              <div className="p-4 rounded-2xl bg-[#120f21] border border-[#26203f] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Extension State</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {detailedExt.installed || detailedExt.isInstalled
                      ? 'Installed and active in Suwayomi engine'
                      : 'Available in repository (click install to activate)'}
                  </p>
                </div>

                {onToggleInstall && (
                  <button
                    onClick={() => onToggleInstall(detailedExt.pkg, detailedExt.installed || detailedExt.isInstalled || false)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      detailedExt.installed || detailedExt.isInstalled
                        ? 'bg-rose-950/60 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-800/60'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20'
                    }`}
                  >
                    {detailedExt.installed || detailedExt.isInstalled ? (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Uninstall</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Install Extension</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: KOTLIN SOURCE CODE VIEWER */}
          {activeTab === 'kotlin' && (
            <div className="space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between bg-[#19152e] p-3 rounded-xl border border-[#2d264a]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-xs font-mono text-purple-300 truncate">
                    {codeUrl || defaultKotlinUrl}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={fetchKotlinCode}
                    disabled={loadingCode}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#251f42] transition-colors"
                    title="Refresh code from GitHub"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingCode ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={() => copyToClipboard(kotlinCode, 'kotlinFull')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#251f42] hover:bg-[#342b5c] text-xs font-bold text-slate-200 transition-colors"
                  >
                    {copiedField === 'kotlinFull' ? (
                      <>
                        <Check className="w-3 h-3 text-green-400" />
                        <span className="text-green-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {loadingCode ? (
                <div className="h-64 flex flex-col items-center justify-center gap-2 bg-[#0c0a17] border border-[#26203f] rounded-2xl">
                  <RefreshCw className="w-6 h-6 text-purple-500 animate-spin" />
                  <span className="text-xs text-slate-400">Fetching Kotlin source code from repository...</span>
                </div>
              ) : (
                <div className="relative bg-[#0b0914] border border-[#26203f] rounded-2xl p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-[450px]">
                  {isFallbackCode && (
                    <div className="mb-3 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Displaying extension Kotlin definition structure</span>
                    </div>
                  )}
                  <pre className="leading-relaxed whitespace-pre font-mono selection:bg-purple-800">
                    <code>{kotlinCode}</code>
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: API RESPONSE PREVIEW */}
          {activeTab === 'api' && (
            <div className="space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between bg-[#19152e] p-3 rounded-xl border border-[#2d264a]">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                    GET
                  </span>
                  <code className="text-xs font-mono text-purple-300">
                    /v1/source/{detailedExt.pkg}
                  </code>
                </div>
                <button
                  onClick={() => copyToClipboard(rawApiJson, 'apiJson')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#251f42] hover:bg-[#342b5c] text-xs font-bold text-slate-200 transition-colors"
                >
                  {copiedField === 'apiJson' ? (
                    <>
                      <Check className="w-3 h-3 text-green-400" />
                      <span className="text-green-400">Copied JSON</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-[#0b0914] border border-[#26203f] rounded-2xl p-4 font-mono text-xs text-purple-200 overflow-x-auto max-h-[450px]">
                <pre className="leading-relaxed whitespace-pre font-mono">
                  <code>{rawApiJson}</code>
                </pre>
              </div>
            </div>
          )}

        </div>

        {/* Footer info bar */}
        <div className="p-3 px-5 bg-[#100d1e] border-t border-[#26203f] flex items-center justify-between text-[11px] text-slate-500">
          <span>Suwayomi Engine • Keiyoushi v1.2</span>
          <a
            href={detailedExt.githubUrl || defaultGithubUrl}
            target="_blank"
            rel="noreferrer"
            className="text-purple-400 hover:text-purple-300 flex items-center gap-1"
          >
            <span>GitHub Repository</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
