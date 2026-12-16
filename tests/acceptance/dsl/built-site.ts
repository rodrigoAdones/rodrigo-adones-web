// Domain DSL: the built site (what `pnpm build` produces), as files and as the pages they hold.
// Acceptance tests use only this; never the driver or raw selectors.
import type { Page } from '@playwright/test';
import { BuiltDocument, entryKind, listBuiltFiles, readBuiltFile } from '../driver/built-files';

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

  // Built HTML files whose text contains this string, optionally only among the given files.
  htmlFilesContaining(text: string, among?: string[]): string[] {
    return (among ?? listBuiltFiles())
      .filter((f) => f.endsWith('.html'))
      .filter((f) => readBuiltFile(f).includes(text));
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
