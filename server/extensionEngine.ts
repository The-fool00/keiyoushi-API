import https from 'https';
import http from 'http';
import zlib from 'zlib';
import protobuf from 'protobufjs';
import { ExtensionItem, ExtensionRepo, ExtensionSource, MangaItem, ChapterItem, ChapterDetails } from '../src/types';

export interface ParsedRepoResult {
  repo: ExtensionRepo;
  meta: {
    name: string;
    shortName?: string;
    fingerprint?: string;
    website?: string;
  };
  extensions: ExtensionItem[];
  totalSources: number;
}

// In-memory state cache
let cachedExtensions: ExtensionItem[] = [];
let configuredRepos: ExtensionRepo[] = [
  {
    id: 'keiyoushi-official',
    name: 'Keiyoushi Extensions (Official)',
    url: 'https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb',
    isActive: true,
    lastUpdated: new Date().toISOString(),
    extensionCount: 0,
  },
];

let installedPackageNames = new Set<string>([
  'eu.kanade.tachiyomi.extension.all.mangadex',
  'eu.kanade.tachiyomi.extension.en.asurascans',
  'eu.kanade.tachiyomi.extension.all.comick',
]);

export function setInstalledPackageNames(pkgs: Set<string>) {
  installedPackageNames = pkgs;
}

// Helper to normalize any repo URL (e.g. github web URLs to raw URLs)
export function normalizeRepoUrl(inputUrl: string): string {
  let url = inputUrl.trim();
  if (url.includes('github.com') && url.includes('/blob/')) {
    url = url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
  }
  if (url.includes('github.com') && url.includes('/raw/')) {
    url = url.replace('github.com', 'raw.githubusercontent.com').replace('/raw/', '/');
  }
  return url;
}

// Fetch a buffer over HTTPS/HTTP with redirect support
export function fetchUrlBuffer(targetUrl: string, maxRedirects = 5): Promise<{ buffer: Buffer; contentType: string }> {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(targetUrl);
    const client = urlObj.protocol === 'https:' ? https : http;

    const req = client.get(
      targetUrl,
      {
        headers: {
          'User-Agent': 'Suwayomi-Web/1.2.0 (Tachiyomi/Keiyoushi Compatible)',
          'Accept': 'application/octet-stream, application/json, text/plain, */*',
        },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          if (maxRedirects <= 0) {
            return reject(new Error('Too many redirects'));
          }
          const redirectUrl = new URL(res.headers.location, targetUrl).toString();
          return resolve(fetchUrlBuffer(redirectUrl, maxRedirects - 1));
        }

        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`HTTP Error ${res.statusCode}: ${res.statusMessage}`));
        }

        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const contentType = res.headers['content-type'] || '';
          resolve({ buffer, contentType });
        });
      }
    );

    req.on('error', (err) => reject(err));
    req.setTimeout(20000, () => {
      req.destroy();
      reject(new Error('Connection timed out while fetching extension repository'));
    });
  });
}

export function deriveExtensionMetadata(pkg: string, lang: string, name: string, isNsfw: boolean | number) {
  const parts = pkg.split('.');
  const lastPart = parts[parts.length - 1] || 'extension';
  const extLang = parts.length >= 5 ? parts[4] : lang || 'en';
  
  // Format ClassName in PascalCase e.g. asurascans -> AsuraScans, mangadex -> MangaDex
  let className = lastPart
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  
  if (lastPart === 'asurascans') className = 'AsuraScans';
  if (lastPart === 'mangadex') className = 'MangaDex';
  if (lastPart === 'comick') className = 'ComicK';
  if (lastPart === 'mangasee') className = 'MangaSee';
  if (lastPart === 'flamecomics' || lastPart === 'flamescans') className = 'FlameScans';
  if (lastPart === 'reaperscans') className = 'ReaperScans';

  const sourceCodeUrl = `https://raw.githubusercontent.com/keiyoushi/extensions-source/main/src/${extLang}/${lastPart}/src/eu/kanade/tachiyomi/extension/${extLang}/${lastPart}/${className}.kt`;
  const githubUrl = `https://github.com/keiyoushi/extensions-source/tree/main/src/${extLang}/${lastPart}`;
  const nsfwRating = (isNsfw === 1 || isNsfw === true) ? '18+ (NSFW)' : 'No (Safe)';

  let defaultBaseUrl = 'https://' + lastPart + '.com';
  if (lastPart === 'asurascans') defaultBaseUrl = 'https://asurascans.com';
  if (lastPart === 'mangadex') defaultBaseUrl = 'https://mangadex.org';
  if (lastPart === 'comick') defaultBaseUrl = 'https://comick.io';
  if (lastPart === 'mangasee') defaultBaseUrl = 'https://mangasee123.com';

  return { sourceCodeUrl, githubUrl, nsfwRating, defaultBaseUrl };
}

/**
 * Parses Keiyoushi Protobuf index.pb (Gzipped or raw) into ExtensionItem records
 */
export function parseIndexPbBuffer(buffer: Buffer, repoUrl: string): { meta: any; extensions: ExtensionItem[] } {
  // Check if GZIP compressed (0x1f 0x8b)
  let uncompressed: Buffer;
  if (buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b) {
    uncompressed = zlib.gunzipSync(buffer);
  } else {
    uncompressed = buffer;
  }

  const meta: any = { name: 'Keiyoushi', shortName: 'KEI' };
  const extensions: ExtensionItem[] = [];

  const reader = protobuf.Reader.create(uncompressed);

  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const fieldNo = tag >>> 3;
    const wireType = tag & 7;

    if (fieldNo === 1) {
      meta.name = reader.string();
    } else if (fieldNo === 2) {
      meta.shortName = reader.string();
    } else if (fieldNo === 3) {
      meta.fingerprint = reader.string();
    } else if (fieldNo === 4) {
      meta.website = reader.string();
    } else if (fieldNo === 101 || fieldNo === 100) {
      // Repeated Extension object
      const extBytes = reader.bytes();
      const extR = protobuf.Reader.create(extBytes);

      while (extR.pos < extR.len) {
        const itemTag = extR.uint32();
        const itemBytes = extR.bytes();
        const r = protobuf.Reader.create(itemBytes);

        let name = '';
        let pkgName = '';
        let apkUrl = '';
        let iconUrl = '';
        let libVersion = '';
        let versionCode = 0;
        let versionName = '';
        let lang = 'all';
        let isNsfw = false;
        const sources: ExtensionSource[] = [];

        while (r.pos < r.len) {
          const t = r.uint32();
          const f = t >>> 3;
          const w = t & 7;

          if (f === 1) {
            name = r.string();
          } else if (f === 2) {
            pkgName = r.string();
          } else if (f === 3) {
            // Artifacts message: 1: apk, 2: icon, 3: jar
            const artBuf = r.bytes();
            const ar = protobuf.Reader.create(artBuf);
            while (ar.pos < ar.len) {
              const at = ar.uint32();
              const af = at >>> 3;
              if (af === 1) apkUrl = ar.string();
              else if (af === 2) iconUrl = ar.string();
              else ar.skipType(at & 7);
            }
          } else if (f === 4) {
            libVersion = r.string();
          } else if (f === 5) {
            versionCode = Number(r.uint64().toString());
          } else if (f === 6) {
            versionName = r.string();
          } else if (f === 7) {
            const lCode = r.uint32();
            if (pkgName.includes('.all.')) lang = 'all';
            else if (pkgName.includes('.en.')) lang = 'en';
            else if (pkgName.includes('.ja.')) lang = 'ja';
            else if (pkgName.includes('.es.')) lang = 'es';
            else if (pkgName.includes('.fr.')) lang = 'fr';
            else if (pkgName.includes('.ko.')) lang = 'ko';
            else if (pkgName.includes('.zh.')) lang = 'zh';
            else if (pkgName.includes('.id.')) lang = 'id';
            else if (pkgName.includes('.pt.')) lang = 'pt';
            else if (pkgName.includes('.ru.')) lang = 'ru';
          } else if (f === 8) {
            // Source message
            const sBuf = r.bytes();
            const sr = protobuf.Reader.create(sBuf);
            let sId = '';
            let sName = '';
            let sLang = '';
            let sBaseUrl = '';
            while (sr.pos < sr.len) {
              const st = sr.uint32();
              const sf = st >>> 3;
              if (sf === 1) sId = sr.int64().toString();
              else if (sf === 2) sName = sr.string();
              else if (sf === 3) sLang = sr.string();
              else if (sf === 4) sBaseUrl = sr.string();
              else sr.skipType(st & 7);
            }
            if (sName) {
              sources.push({
                id: sId || `${pkgName}-${sources.length}`,
                name: sName,
                lang: sLang || lang,
                baseUrl: sBaseUrl,
              });
            }
          } else if (f === 9) {
            isNsfw = r.bool();
          } else {
            r.skipType(w);
          }
        }

        // Derive language from package name if not explicitly set
        if (!lang || lang === 'all') {
          const parts = pkgName.split('.');
          if (parts.length >= 5) {
            const candidateLang = parts[4];
            if (candidateLang && candidateLang.length <= 4) {
              lang = candidateLang;
            }
          }
        }

        // Fallback default icon if none provided
        if (!iconUrl) {
          iconUrl = `https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/${pkgName}.png`;
        }

        if (pkgName) {
          const derived = deriveExtensionMetadata(pkgName, lang, name, isNsfw);
          const extName = name || pkgName.split('.').pop() || 'Manga Extension';
          const resolvedSources = sources.length > 0 ? sources : [
            {
              id: pkgName.split('.').pop() || pkgName,
              name: `${extName} [${(lang || 'EN').toUpperCase()}]`,
              lang: lang || 'all',
              baseUrl: derived.defaultBaseUrl,
            }
          ];

          extensions.push({
            name: extName,
            pkg: pkgName,
            apk: apkUrl,
            lang: lang || 'all',
            version: versionName || '1.6.67',
            versionCode: versionCode || 1,
            icon: iconUrl,
            nsfw: isNsfw ? 1 : 0,
            nsfwRating: derived.nsfwRating,
            sourceCodeUrl: derived.sourceCodeUrl,
            githubUrl: derived.githubUrl,
            hasReadme: true,
            hasChangelog: true,
            sources: resolvedSources,
            installed: installedPackageNames.has(pkgName),
            isInstalled: installedPackageNames.has(pkgName),
            repoUrl,
          });
        }
      }
    } else {
      reader.skipType(wireType);
    }
  }

  return { meta, extensions };
}

/**
 * Parses JSON formatted index.min.json or index.json
 */
export function parseIndexJson(jsonText: string, repoUrl: string): { meta: any; extensions: ExtensionItem[] } {
  const data = JSON.parse(jsonText);
  const rawList = Array.isArray(data) ? data : data.extensions || [];
  
  const extensions: ExtensionItem[] = rawList.map((item: any) => {
    const pkg = item.pkg || item.pkgName || '';
    const lang = item.lang || 'all';
    const isNsfw = item.nsfw ? 1 : item.isNsfw ? 1 : 0;
    const name = item.name || pkg.split('.').pop() || 'Manga Extension';
    const derived = deriveExtensionMetadata(pkg, lang, name, isNsfw);

    const resolvedSources = Array.isArray(item.sources) && item.sources.length > 0 ? item.sources.map((s: any) => ({
      id: String(s.id || s.name || pkg),
      name: s.name || `${name} [${(lang || 'EN').toUpperCase()}]`,
      lang: s.lang || lang || 'all',
      baseUrl: s.baseUrl || derived.defaultBaseUrl,
    })) : [
      {
        id: pkg.split('.').pop() || pkg,
        name: `${name} [${(lang || 'EN').toUpperCase()}]`,
        lang: lang || 'all',
        baseUrl: derived.defaultBaseUrl,
      }
    ];

    return {
      name,
      pkg,
      apk: item.apk || item.apkUrl || '',
      lang,
      version: item.version || item.versionName || '1.6.67',
      versionCode: item.versionCode || 1,
      icon: item.icon || `https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/${pkg}.png`,
      nsfw: isNsfw,
      nsfwRating: derived.nsfwRating,
      sourceCodeUrl: derived.sourceCodeUrl,
      githubUrl: derived.githubUrl,
      sources: resolvedSources,
      installed: installedPackageNames.has(pkg),
      isInstalled: installedPackageNames.has(pkg),
      repoUrl,
    };
  });

  return {
    meta: {
      name: data.name || 'Keiyoushi Repository',
      shortName: data.shortName || 'KEI',
    },
    extensions,
  };
}

/**
 * Loads and parses repository from a given URL (.pb or .json)
 */
export async function loadRepositoryFromUrl(inputUrl: string, customName?: string): Promise<ParsedRepoResult> {
  const normalizedUrl = normalizeRepoUrl(inputUrl);
  console.log(`[ExtensionEngine] Fetching repository from: ${normalizedUrl}`);

  const { buffer } = await fetchUrlBuffer(normalizedUrl);
  let parsed: { meta: any; extensions: ExtensionItem[] };

  // Detect format: .pb (binary/gzip) vs .json
  const isJson = normalizedUrl.endsWith('.json') || (buffer[0] === 0x7b || buffer[0] === 0x5b); // starts with '{' or '['

  if (isJson) {
    const jsonStr = buffer.toString('utf-8');
    parsed = parseIndexJson(jsonStr, normalizedUrl);
  } else {
    parsed = parseIndexPbBuffer(buffer, normalizedUrl);
  }

  // Update in-memory state
  const repoId = `repo-${Buffer.from(normalizedUrl).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
  const repoName = customName || parsed.meta.name || 'Extension Repository';

  const newRepo: ExtensionRepo = {
    id: repoId,
    name: repoName,
    url: normalizedUrl,
    isActive: true,
    lastUpdated: new Date().toISOString(),
    extensionCount: parsed.extensions.length,
  };

  // Replace or add to configured repos
  const existingIdx = configuredRepos.findIndex((r) => r.url === normalizedUrl || r.id === repoId);
  if (existingIdx >= 0) {
    configuredRepos[existingIdx] = newRepo;
  } else {
    configuredRepos.push(newRepo);
  }

  // Merge into cached extensions
  // Filter out any previous entries from this repoUrl and add the newly parsed ones
  const otherExtensions = cachedExtensions.filter((e) => e.repoUrl !== normalizedUrl);
  cachedExtensions = [...otherExtensions, ...parsed.extensions];

  const totalSources = parsed.extensions.reduce((acc, e) => acc + (e.sources?.length || 0), 0);
  console.log(`[ExtensionEngine] Successfully loaded ${parsed.extensions.length} extensions with ${totalSources} sources from ${normalizedUrl}`);

  return {
    repo: newRepo,
    meta: parsed.meta,
    extensions: parsed.extensions,
    totalSources,
  };
}

// Get all extensions
export function getLoadedExtensions(): ExtensionItem[] {
  return cachedExtensions.map((e) => ({
    ...e,
    installed: installedPackageNames.has(e.pkg),
    isInstalled: installedPackageNames.has(e.pkg),
  }));
}

// Get configured repositories
export function getConfiguredRepos(): ExtensionRepo[] {
  return configuredRepos;
}

// Remove a repository
export function removeRepository(repoId: string): boolean {
  const repo = configuredRepos.find((r) => r.id === repoId);
  if (!repo) return false;
  configuredRepos = configuredRepos.filter((r) => r.id !== repoId);
  cachedExtensions = cachedExtensions.filter((e) => e.repoUrl !== repo.url);
  return true;
}

// Install extension package
export function installPackage(pkg: string): boolean {
  installedPackageNames.add(pkg);
  return true;
}

// Uninstall extension package
export function uninstallPackage(pkg: string): boolean {
  installedPackageNames.delete(pkg);
  return true;
}

// Get active sources from installed extensions
export function getActiveMangaSources(): { id: string; name: string; lang: string; icon?: string; pkg: string; baseUrl?: string }[] {
  const activeSources: { id: string; name: string; lang: string; icon?: string; pkg: string; baseUrl?: string }[] = [];

  // Default core sources always available
  activeSources.push(
    {
      id: 'mangadex',
      name: 'MangaDex (All Languages)',
      lang: 'all',
      icon: 'https://mangadex.org/favicon.ico',
      pkg: 'eu.kanade.tachiyomi.extension.all.mangadex',
      baseUrl: 'https://mangadex.org',
    },
    {
      id: 'comick',
      name: 'ComicK (Multi)',
      lang: 'all',
      icon: 'https://comick.io/favicon.ico',
      pkg: 'eu.kanade.tachiyomi.extension.all.comick',
      baseUrl: 'https://comick.io',
    },
    {
      id: 'asurascans',
      name: 'Asura Scans',
      lang: 'en',
      icon: 'https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/eu.kanade.tachiyomi.extension.en.asurascans.png',
      pkg: 'eu.kanade.tachiyomi.extension.en.asurascans',
      baseUrl: 'https://asuracomic.net',
    }
  );

  // Add sources from all installed packages
  for (const ext of cachedExtensions) {
    if (installedPackageNames.has(ext.pkg)) {
      if (ext.sources && ext.sources.length > 0) {
        for (const s of ext.sources) {
          const sourceId = s.id ? s.id.toLowerCase().replace(/[^a-z0-9_-]/g, '') : ext.pkg;
          if (!activeSources.some((existing) => existing.id === sourceId || existing.name === s.name)) {
            activeSources.push({
              id: sourceId,
              name: s.name,
              lang: s.lang || ext.lang,
              icon: ext.icon,
              pkg: ext.pkg,
              baseUrl: s.baseUrl,
            });
          }
        }
      }
    }
  }

  return activeSources;
}

// Initial bootstrap: load official Keiyoushi index.pb on boot
(async () => {
  try {
    await loadRepositoryFromUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.pb', 'Keiyoushi Extensions (Official)');
  } catch (err) {
    console.warn('[ExtensionEngine] Initial index.pb load failed, falling back to min.json:', err);
    try {
      await loadRepositoryFromUrl('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json', 'Keiyoushi Extensions (Official)');
    } catch (e) {
      console.error('[ExtensionEngine] Fallback also failed:', e);
    }
  }
})();
