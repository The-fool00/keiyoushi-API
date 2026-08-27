import { ExtensionItem, ExtensionRepo } from '../../src/types';
import {
  loadRepositoryFromUrl,
  getLoadedExtensions,
  getConfiguredRepos,
  removeRepository,
  installPackage,
  uninstallPackage,
  getActiveMangaSources,
  normalizeRepoUrl,
} from '../extensionEngine';

export class ExtensionService {
  public getRepos(): ExtensionRepo[] {
    return getConfiguredRepos();
  }

  public async addRepo(name: string, url: string): Promise<ExtensionRepo> {
    const result = await loadRepositoryFromUrl(url, name);
    return result.repo;
  }

  public removeRepo(repoId: string): boolean {
    return removeRepository(repoId);
  }

  public async getAllExtensions(query?: string, lang?: string, nsfw?: boolean, forceRefresh = false): Promise<ExtensionItem[]> {
    if (forceRefresh) {
      const repos = getConfiguredRepos();
      for (const r of repos) {
        if (r.isActive) {
          try {
            await loadRepositoryFromUrl(r.url, r.name);
          } catch (e) {
            console.error(`Failed to refresh repo ${r.url}:`, e);
          }
        }
      }
    }

    let list = getLoadedExtensions();

    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (ext) =>
          ext.name.toLowerCase().includes(q) ||
          ext.pkg.toLowerCase().includes(q) ||
          ext.sources?.some((s) => s.name.toLowerCase().includes(q))
      );
    }

    if (lang && lang !== 'all') {
      list = list.filter((ext) => ext.lang === lang || ext.lang === 'all');
    }

    if (nsfw === false) {
      list = list.filter((ext) => !ext.nsfw || ext.nsfw === 0);
    }

    // Sort: Installed first, then alphabetically
    return list.sort((a, b) => {
      const aInstalled = a.installed || a.isInstalled;
      const bInstalled = b.installed || b.isInstalled;
      if (aInstalled && !bInstalled) return -1;
      if (!aInstalled && bInstalled) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  public installExtension(pkg: string): boolean {
    return installPackage(pkg);
  }

  public uninstallExtension(pkg: string): boolean {
    return uninstallPackage(pkg);
  }

  public getInstalledSources() {
    return getActiveMangaSources();
  }
}

export const extensionManager = new ExtensionService();
