export interface ExtensionSource {
  id: string;
  name: string;
  lang: string;
  baseUrl?: string;
  isNsfw?: boolean;
  version?: string;
}

export interface ExtensionItem {
  name: string;
  pkg: string;
  apk: string;
  lang: string;
  version: string;
  versionCode: number;
  icon?: string;
  nsfw: number | boolean;
  nsfwRating?: 'No (Safe)' | '18+ (NSFW)' | string;
  hasReadme?: boolean;
  hasChangelog?: boolean;
  sources?: ExtensionSource[];
  installed?: boolean;
  isInstalled?: boolean;
  hasUpdate?: boolean;
  isOutdated?: boolean;
  installedVersion?: string;
  installedVersionCode?: number;
  latestVersion?: string;
  latestVersionCode?: number;
  repoUrl?: string;
  sourceCodeUrl?: string;
  githubUrl?: string;
  website?: string;
}

export interface ExtensionRepo {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  lastUpdated?: string;
  extensionCount?: number;
}

export interface MangaItem {
  id: string;
  sourceId: string;
  sourceName?: string;
  title: string;
  altTitles?: string[];
  coverUrl: string;
  author?: string;
  artist?: string;
  description?: string;
  status: 'ongoing' | 'completed' | 'hiatus' | 'cancelled' | 'unknown';
  genres?: string[];
  inLibrary?: boolean;
  unreadCount?: number;
  totalChapters?: number;
  favorite?: boolean;
  category?: string;
  lastReadAt?: string;
  lastChapterRead?: string;
  lastChapterNumber?: number;
  lastPageRead?: number;
  releaseYear?: number | string;
  rating?: number;
  views?: string;
}

export interface ChapterItem {
  id: string;
  mangaId: string;
  sourceId: string;
  chapterNumber: number | string;
  title?: string;
  uploadDate?: string;
  scanlator?: string;
  read?: boolean;
  bookmarked?: boolean;
  pageCount?: number;
  lastPageRead?: number;
  downloaded?: boolean;
  downloadProgress?: number;
}

export interface ChapterPage {
  index: number;
  url: string;
  originalUrl?: string;
  pageNumber: number;
}

export interface ChapterDetails {
  chapter: ChapterItem;
  manga: MangaItem;
  pages: ChapterPage[];
  nextChapterId?: string | null;
  prevChapterId?: string | null;
}

export type ReaderMode = 'webtoon' | 'single' | 'double' | 'continuous_horizontal';
export type ReadingDirection = 'ltr' | 'rtl' | 'vertical';
export type ReaderBackground = 'black' | 'dark' | 'sepia' | 'white';

export interface ReaderSettings {
  readerMode: ReaderMode;
  readingDirection: ReadingDirection;
  background: ReaderBackground;
  fitMode: 'width' | 'height' | 'both' | 'original';
  preloadPages: number;
  showPageNumber: boolean;
  seamlessWebtoon: boolean;
  autoScroll: boolean;
  autoScrollSpeed: number; // 1 - 10
  zoomLevel: number;
  invertColors: boolean;
}

export interface LibraryFilter {
  category: string;
  status: string;
  search: string;
  sortBy: 'title' | 'lastRead' | 'unread' | 'totalChapters' | 'latestUpdate';
  sortOrder: 'asc' | 'desc';
  unreadOnly: boolean;
  downloadedOnly: boolean;
}

export interface Category {
  id: string;
  name: string;
  count?: number;
  order: number;
}

export interface HistoryItem {
  id: string;
  mangaId: string;
  chapterId: string;
  sourceId: string;
  mangaTitle: string;
  chapterTitle: string;
  chapterNumber: number | string;
  coverUrl: string;
  readAt: string;
  progressPercent: number;
  lastPageRead: number;
  totalPages: number;
}

export interface DownloadItem {
  id: string;
  mangaId: string;
  chapterId: string;
  mangaTitle: string;
  chapterNumber: number | string;
  coverUrl: string;
  status: 'queued' | 'downloading' | 'completed' | 'error';
  progress: number;
  totalPages: number;
  downloadedPages: number;
  sizeBytes?: number;
  dateAdded: string;
}

export interface BackgroundFetcherLog {
  id: string;
  timestamp: string;
  type: 'info' | 'update' | 'warning' | 'error';
  message: string;
  details?: any;
}

export interface InstalledExtensionRecord {
  pkg: string;
  name: string;
  installedVersion: string;
  installedVersionCode: number;
  latestVersion?: string;
  latestVersionCode?: number;
  isOutdated: boolean;
  hasUpdate: boolean;
  installedAt: string;
  lastCheckedAt?: string;
}

export interface BackgroundFetcherState {
  enabled: boolean;
  status: 'idle' | 'running' | 'error';
  intervalMinutes: number;
  lastRunTime: string | null;
  nextRunTime: string | null;
  totalRuns: number;
  totalUpdatesFound: number;
  lastError: string | null;
  logs: BackgroundFetcherLog[];
}

export interface SystemStatusResponse {
  status: string;
  service: string;
  version: string;
  build_id: string;
  timestamp: string;
  uptime: {
    process_seconds: number;
    vps_seconds: number;
  };
  cpu: {
    cores: number;
    load_average: number[];
  };
  ram: {
    total_gb: number;
    free_gb: number;
    used_gb: number;
    used_percent: number;
  };
  disk: {
    total_gb: number;
    free_gb: number;
    used_gb: number;
    used_percent: number;
  };
  extensions?: {
    totalSources: number;
    totalInstalled: number;
    totalOutdated: number;
  };
  fetcher?: BackgroundFetcherState;
}

export type ServerStatusData = SystemStatusResponse;
