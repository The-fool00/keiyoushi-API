import React from 'react';
import { BookOpen, ExternalLink, ShieldCheck, Zap, Github, Layers, Heart, Sparkles, Terminal } from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Brand Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 border border-slate-800 p-6 md:p-8 shadow-xl text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 mx-auto flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <BookOpen className="w-8 h-8 text-white" />
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-white tracking-tight">Suwayomi Web Reader</h2>
          <p className="text-xs text-indigo-300 font-mono">v1.2.0 • Keiyoushi Extension Engine</p>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
          A high-performance Tachiyomi &amp; Mihon compatible manga reader and extension ecosystem. Direct protobuf repository index parsing with support for 1,300+ community extensions.
        </p>

        <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Protobuf (.pb) Active
          </span>
          <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 text-xs font-semibold border border-indigo-500/20 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            Webtoon Stream Engine
          </span>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
            <Layers className="w-4 h-4" />
            <span>Keiyoushi Repository Integration</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Full support for binary Protobuf (<code className="text-indigo-300 font-mono text-[11px]">index.pb</code>) and JSON (<code className="text-indigo-300 font-mono text-[11px]">index.min.json</code>) repository indices. Seamlessly parses APK metadata and registers live manga sources.
          </p>
        </div>

        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>Interactive Source Browsing</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Explore manga catalogs with Popular, Latest, and Filter drawer views. Supports genre filtering, status criteria, sorting, and comfortable grid layouts matching Mihon/Suwayomi.
          </p>
        </div>
      </div>

      {/* External Links */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex items-center justify-between flex-wrap gap-4">
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-slate-200">Keiyoushi Extensions</h4>
          <p className="text-[11px] text-slate-400">Official community extension repository for Tachiyomi &amp; Mihon ecosystem</p>
        </div>
        <a
          href="https://github.com/keiyoushi/extensions"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
        >
          <Github className="w-4 h-4" />
          <span>GitHub Repo</span>
          <ExternalLink className="w-3 h-3 text-slate-400" />
        </a>
      </div>
    </div>
  );
};
