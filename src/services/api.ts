import {
  ExtensionItem,
  ExtensionRepo,
  MangaItem,
  ChapterItem,
  ChapterDetails,
  ReaderSettings,
  Category,
  HistoryItem,
  DownloadItem,
} from '../types';

export const api = {
  // Repos
  async getRepos(): Promise<ExtensionRepo[]> {
    const res = await fetch('/api/repos');
    const data = await res.json();
    return data.repos || [];
  },

  async loadRepoUrl(url: string, name?: string): Promise<{ success: boolean; repo: ExtensionRepo; extensionCount: number; totalSources: number }> {
    const res = await fetch('/api/repos/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, name }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to load repository from URL');
    }
    return data;
  },

  async addRepo(name: string, url: string): Promise<ExtensionRepo> {
    const res = await fetch('/api/repos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, url }),
    });
    const data = await res.json();
    return data.repo;
  },

  async removeRepo(repoId: string): Promise<boolean> {
    const res = await fetch(`/api/repos/${repoId}`, { method: 'DELETE' });
    const data = await res.json();
    return data.success;
  },

  // Extensions
  async getExtensions(q?: string, lang?: string, nsfw?: boolean, refresh = false): Promise<ExtensionItem[]> {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (lang && lang !== 'all') params.set('lang', lang);
    if (nsfw !== undefined) params.set('nsfw', String(nsfw));
    if (refresh) params.set('refresh', 'true');

    const res = await fetch(`/api/extensions?${params.toString()}`);
    const data = await res.json();
    return data.extensions || [];
  },

  async installExtension(pkg: string): Promise<boolean> {
    const res = await fetch('/api/extensions/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pkg }),
    });
    const data = await res.json();
    return data.success;
  },

  async uninstallExtension(pkg: string): Promise<boolean> {
    const res = await fetch('/api/extensions/uninstall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pkg }),
    });
    const data = await res.json();
    return data.success;
  },

  async getInstalledSources(): Promise<{ id: string; name: string; lang: string; icon?: string; pkg: string }[]> {
    const res = await fetch('/api/sources');
    const data = await res.json();
    return data.sources || [];
  },

  async getV1Sources(params?: {
    search?: string;
    lang?: string;
    nsfw?: boolean;
    installed?: boolean;
    outdated?: boolean;
    format?: string;
  } | string): Promise<any> {
    if (typeof params === 'string') {
      const res = await fetch(params === 'text' ? '/v1/sources?format=text' : '/v1/sources');
      if (params === 'text') return await res.text();
      return await res.json();
    }

    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.lang) query.set('lang', params.lang);
    if (params?.nsfw !== undefined) query.set('nsfw', String(params.nsfw));
    if (params?.installed !== undefined) query.set('installed', String(params.installed));
    if (params?.outdated !== undefined) query.set('outdated', String(params.outdated));
    if (params?.format) query.set('format', params.format);

    const queryString = query.toString();
    const url = `/v1/sources${queryString ? `?${queryString}` : ''}`;
    const res = await fetch(url);
    if (params?.format === 'text') {
      return await res.text();
    }
    return await res.json();
  },

  async getServerStatus(): Promise<any> {
    const res = await fetch('/status?format=json');
    return await res.json();
  },

  async getBackgroundFetcherStatus(): Promise<any> {
    const res = await fetch('/api/background-fetcher/status');
    return await res.json();
  },

  async triggerBackgroundFetcher(): Promise<any> {
    const res = await fetch('/api/background-fetcher/trigger', { method: 'POST' });
    return await res.json();
  },

  async updateBackgroundFetcherSettings(enabled?: boolean, intervalMinutes?: number): Promise<any> {
    const res = await fetch('/api/background-fetcher/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled, intervalMinutes }),
    });
    return await res.json();
  },

  async getInstalledExtensionRecords(): Promise<any> {
    const res = await fetch('/api/background-fetcher/installed');
    return await res.json();
  },

  async upgradeExtensionPackage(pkg: string): Promise<any> {
    const res = await fetch(`/api/background-fetcher/upgrade/${encodeURIComponent(pkg)}`, {
      method: 'POST',
    });
    return await res.json();
  },

  async upgradeAllExtensions(): Promise<any> {
    const res = await fetch('/api/background-fetcher/upgrade-all', { method: 'POST' });
    return await res.json();
  },

  async getOpenApiSpec(): Promise<any> {
    const res = await fetch('/openapi.json');
    return await res.json();
  },

  async getSourceDetails(idOrPkg: string): Promise<ExtensionItem> {
    const res = await fetch(`/v1/source/${encodeURIComponent(idOrPkg)}`);
    const data = await res.json();
    return data;
  },

  async getKotlinSourceCode(url?: string, pkg?: string): Promise<{ url: string; code: string; isFallback: boolean }> {
    const params = new URLSearchParams();
    if (url) params.set('url', url);
    if (pkg) params.set('pkg', pkg);
    const res = await fetch(`/api/extension/source-code?${params.toString()}`);
    const data = await res.json();
    return data;
  },

  // Sources & Manga
  async getPopularManga(sourceId: string, page = 1): Promise<MangaItem[]> {
    const res = await fetch(`/api/source/${sourceId}/popular?page=${page}`);
    const data = await res.json();
    return data.manga || [];
  },

  async getLatestManga(sourceId: string, page = 1): Promise<MangaItem[]> {
    const res = await fetch(`/api/source/${sourceId}/latest?page=${page}`);
    const data = await res.json();
    return data.manga || [];
  },

  async searchManga(sourceId: string, query: string): Promise<MangaItem[]> {
    const res = await fetch(`/api/source/${sourceId}/search?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    return data.manga || [];
  },

  async getMangaDetails(sourceId: string, mangaId: string): Promise<{ manga: MangaItem; chapters: ChapterItem[] }> {
    const res = await fetch(`/api/manga/${sourceId}/${mangaId}`);
    const data = await res.json();
    return data;
  },

  async getChapterPages(sourceId: string, mangaId: string, chapterId: string): Promise<ChapterDetails> {
    const res = await fetch(`/api/chapter/${sourceId}/${mangaId}/${chapterId}`);
    const data = await res.json();
    return data;
  },

  // Library
  async getLibrary(): Promise<MangaItem[]> {
    const res = await fetch('/api/library');
    const data = await res.json();
    return data.library || [];
  },

  async addToLibrary(manga: MangaItem, category = 'default'): Promise<MangaItem> {
    const res = await fetch('/api/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manga, category }),
    });
    const data = await res.json();
    return data.manga;
  },

  async removeFromLibrary(sourceId: string, mangaId: string): Promise<boolean> {
    const res = await fetch(`/api/library/${sourceId}/${mangaId}`, { method: 'DELETE' });
    const data = await res.json();
    return data.success;
  },

  async toggleFavorite(sourceId: string, mangaId: string): Promise<boolean> {
    const res = await fetch('/api/library/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceId, mangaId }),
    });
    const data = await res.json();
    return data.favorite;
  },

  async updateCategory(sourceId: string, mangaId: string, categoryId: string): Promise<boolean> {
    const res = await fetch('/api/library/category', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceId, mangaId, categoryId }),
    });
    const data = await res.json();
    return data.success;
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const res = await fetch('/api/categories');
    const data = await res.json();
    return data.categories || [];
  },

  async addCategory(name: string): Promise<Category> {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    return data.category;
  },

  // Progress & History
  async saveProgress(params: {
    sourceId: string;
    mangaId: string;
    chapterId: string;
    chapterNumber: number | string;
    mangaTitle: string;
    chapterTitle: string;
    coverUrl: string;
    page: number;
    totalPages: number;
    completed: boolean;
  }): Promise<void> {
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  },

  async getHistory(): Promise<HistoryItem[]> {
    const res = await fetch('/api/history');
    const data = await res.json();
    return data.history || [];
  },

  async clearHistory(): Promise<void> {
    await fetch('/api/history', { method: 'DELETE' });
  },

  // Downloads
  async getDownloads(): Promise<DownloadItem[]> {
    const res = await fetch('/api/downloads');
    const data = await res.json();
    return data.downloads || [];
  },

  async queueDownload(manga: MangaItem, chapterNumber: number | string, chapterId: string, totalPages = 20): Promise<DownloadItem> {
    const res = await fetch('/api/downloads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manga, chapterNumber, chapterId, totalPages }),
    });
    const data = await res.json();
    return data.download;
  },

  async removeDownload(downloadId: string): Promise<boolean> {
    const res = await fetch(`/api/downloads/${downloadId}`, { method: 'DELETE' });
    const data = await res.json();
    return data.success;
  },

  // Settings
  async getSettings(): Promise<ReaderSettings> {
    const res = await fetch('/api/settings');
    const data = await res.json();
    return data.settings;
  },

  async updateSettings(settings: Partial<ReaderSettings>): Promise<ReaderSettings> {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    return data.settings;
  },
};
