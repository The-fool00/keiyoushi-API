export interface ExtensionSource {
  id: string;
  name: string;
  lang: string;
  baseUrl?: string;
  icon?: string;
}

export interface ExtensionItem {
  name: string;
  pkg: string;
  apk: string;
  lang: string;
  version: string;
  versionCode: number;
  icon: string;
  nsfw: number;
  nsfwRating: string;
  sourceCodeUrl: string;
  githubUrl: string;
  hasReadme: boolean;
  hasChangelog: boolean;
  sources: ExtensionSource[];
  installed: boolean;
  isInstalled: boolean;
  repoUrl: string;
}

export interface ExtensionRepo {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  lastUpdated: string;
  extensionCount: number;
}

export interface MangaItem {
  id: string;
  sourceId: string;
  sourceName?: string;
  title: string;
  url?: string;
  thumbnailUrl?: string;
  coverUrl?: string;
  author?: string;
  artist?: string;
  status?: string;
  description?: string;
  genres?: string[];
  totalChapters?: number;
  unreadCount?: number;
  releaseYear?: number;
  rating?: number;
  views?: string;
}

export interface ChapterItem {
  id: string;
  mangaId: string;
  sourceId?: string;
  url?: string;
  title?: string;
  name?: string;
  uploadDate?: string;
  dateUpload?: number;
  chapterNumber?: number | string;
  pageCount?: number;
  read?: boolean;
}

export interface ChapterPage {
  index: number;
  pageNumber: number;
  url: string;
  originalUrl?: string;
}

export interface ChapterDetails {
  chapter: ChapterItem;
  manga: MangaItem;
  pages: ChapterPage[];
  nextChapterId: string | null;
  prevChapterId: string | null;
}
