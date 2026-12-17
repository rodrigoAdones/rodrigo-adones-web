// Domain DSL: the built site (what `pnpm build` produces), as files and as the pages they hold.
// Acceptance tests use only this; never the driver or raw selectors.
import type { Page } from '@playwright/test';
import { BuiltDocument, entryKind, listBuiltFiles, readBuiltFile, type PageSnapshot } from '../driver/built-files';

// A made-up origin to resolve the built pages' relative links against.
const PAGE_ORIGIN = 'http://built-site.test';

interface BuiltPage extends PageSnapshot {
  file: string;
  url: URL;
}

// Where a visitor finds a built file: a directory index at the directory, any other file at its own path.
function urlOf(file: string): string {
  if (file === 'index.html') return '/';
  return file.endsWith('/index.html') ? `/${file.slice(0, -'index.html'.length)}` : `/${file}`;
}

// A path as a link may write it: with or without the trailing slash, or naming the index file.
function pathForms(path: string): string[] {
  const directory = path.endsWith('/') ? path : `${path}/`;
  return [directory, directory.slice(0, -1), `${directory}index.html`];
}

function safeDecode(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export interface RunningTextLink {
  href: string | null;
  lang: string | null;
  text: string;
}

export class BuiltSite {
  private readonly document: BuiltDocument;

  constructor(page: Page) {
    this.document = new BuiltDocument(page);
  }

  hasFile(path: string) {
    return entryKind(path) === 'file';
  }

  hasDirectory(path: string) {
    return entryKind(path) === 'directory';
  }

  // Opens a built HTML file as a page; false when there is no such file.
  async openFile(path: string): Promise<boolean> {
    if (!this.hasFile(path)) return false;
    await this.document.load(readBuiltFile(path));
    return true;
  }

  // Every file of the build, as a path relative to it.
  files() {
    return listBuiltFiles();
  }

  // Slugs of the post pages of this language: one page per directory under the blog that holds an index.html.
  postPageSlugs(lang: 'es' | 'en'): string[] {
    const root = lang === 'es' ? 'blog/' : 'en/blog/';
    const slugs = new Set<string>();
    for (const file of listBuiltFiles()) {
      if (!file.startsWith(root)) continue;
      const parts = file.slice(root.length).split('/');
      if (parts.length === 2 && parts[1] === 'index.html') slugs.add(parts[0]);
    }
    return [...slugs].sort();
  }

  // Every built HTML page: where a visitor finds it, and what its links and entries show. Read once per instance.
  private pagesRead: Promise<BuiltPage[]> | null = null;

  private pages(): Promise<BuiltPage[]> {
    this.pagesRead ??= (async () => {
      const found: BuiltPage[] = [];
      for (const file of listBuiltFiles().filter((f) => f.endsWith('.html'))) {
        await this.document.load(readBuiltFile(file));
        found.push({ file, url: new URL(urlOf(file), PAGE_ORIGIN), ...(await this.document.snapshot()) });
      }
      return found;
    })();
    return this.pagesRead;
  }

  // Built pages with a link whose target, resolved against the page's own address, is one of these paths.
  // A path written in text (a code sample, a quotation) is not a link, so it does not count. Links to other
  // sites do not count either; the site's own origins are the page's and those its alternate links name.
  async linksToPaths(paths: string[]): Promise<string[]> {
    const pages = await this.pages();
    const own = new Set<string>([PAGE_ORIGIN]);
    for (const page of pages) {
      for (const link of page.links.filter((l) => l.alternate)) {
        try {
          own.add(new URL(link.href).origin);
        } catch {
          // a relative alternate link has the page's own origin
        }
      }
    }
    const targets = new Set(paths.flatMap(pathForms));
    const hits: string[] = [];
    for (const page of pages) {
      for (const link of page.links) {
        let target: URL;
        try {
          target = new URL(link.href, page.url);
        } catch {
          continue;
        }
        if (own.has(target.origin) && targets.has(safeDecode(target.pathname)))
          hits.push(`${page.file} -> ${link.href}`);
      }
    }
    return hits;
  }

  // Built pages that show one of these titles in a post-list entry, a language switch or an alternate link.
  async pagesShowingTitles(titles: string[]): Promise<string[]> {
    const hits: string[] = [];
    for (const page of await this.pages()) {
      for (const title of titles) {
        const entry = page.listEntryTitles.includes(title);
        const labelled = [...page.switchLabels, ...page.alternateLabels].some((label) => label.includes(title));
        if (entry || labelled) hits.push(`${page.file}: "${title}"`);
      }
    }
    return hits;
  }

  pageLanguage() {
    return this.document.documentLang();
  }

  documentTitle() {
    return this.document.documentTitle();
  }

  notFoundMessage() {
    return this.document.textOf('not-found');
  }

  kicker() {
    return this.document.textOf('kicker');
  }

  runningTextLinks(): Promise<RunningTextLink[]> {
    return this.document.linksIn('running-text');
  }

  languageSwitchTarget() {
    return this.document.hrefOf('lang-switch');
  }
}
