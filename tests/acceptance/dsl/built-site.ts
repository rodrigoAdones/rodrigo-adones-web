// Domain DSL: the built site (what `pnpm build` produces), as files and as the pages they hold.
// Acceptance tests use only this; never the driver or raw selectors.
import type { Page } from '@playwright/test';
import { BuiltDocument, entryKind, readBuiltFile } from '../driver/built-files';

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
