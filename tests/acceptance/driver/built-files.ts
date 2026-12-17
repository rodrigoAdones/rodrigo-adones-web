// Driver: reads the built site (the output of `pnpm build`) from disk, and renders a built HTML file in a browser
// page so tests read it as a visitor's browser would. No network and no server.
// red-first builds a base worktree and exposes it as RED_FIRST_BASE_DIR; read its dist, not the cwd's.
import type { Page } from '@playwright/test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const DIST = resolve(process.env.RED_FIRST_BASE_DIR ?? process.cwd(), 'dist');

export type EntryKind = 'file' | 'directory' | 'absent';

export function entryKind(path: string): EntryKind {
  const full = resolve(DIST, path);
  if (!existsSync(full)) return 'absent';
  return statSync(full).isDirectory() ? 'directory' : 'file';
}

export function readBuiltFile(path: string): string {
  return readFileSync(resolve(DIST, path), 'utf8');
}

// Every file of the build, as a path relative to it with "/" separators; empty when there is no build.
export function listBuiltFiles(): string[] {
  if (!existsSync(DIST)) return [];
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else found.push(relative(DIST, full).split(sep).join('/'));
    }
  };
  walk(DIST);
  return found;
}

export interface PageSnapshot {
  // Every target of an anchor or a link element, as written, and whether it is an alternate-language link.
  links: { href: string; alternate: boolean }[];
  // What the post-list entries show.
  listEntryTitles: string[];
  // What the language switches show: their text, title and accessible label.
  switchLabels: string[];
  // What the alternate links carry besides their address: their title.
  alternateLabels: string[];
}

export class BuiltDocument {
  constructor(private readonly page: Page) {}

  async load(html: string): Promise<void> {
    await this.page.setContent(html, { waitUntil: 'domcontentloaded' });
  }

  async snapshot(): Promise<PageSnapshot> {
    return this.page.evaluate(() => {
      const attr = (e: Element, name: string) => e.getAttribute(name) ?? '';
      const byId = (id: string) => [...document.querySelectorAll(`[data-testid="${id}"]`)];
      const isAlternate = (e: Element) =>
        e.tagName === 'LINK' && attr(e, 'rel').toLowerCase().split(/\s+/).includes('alternate');
      const elements = [...document.querySelectorAll('a[href], link[href]')];
      return {
        links: elements.map((e) => ({ href: attr(e, 'href'), alternate: isAlternate(e) })),
        listEntryTitles: byId('post-link').map((e) => (e.textContent ?? '').trim()),
        switchLabels: byId('lang-switch').flatMap((e) => [
          e.textContent ?? '',
          attr(e, 'title'),
          attr(e, 'aria-label'),
        ]),
        alternateLabels: elements.filter(isAlternate).map((e) => attr(e, 'title')),
      };
    });
  }

  async documentLang(): Promise<string | null> {
    return this.page.locator('html').getAttribute('lang');
  }

  async documentTitle(): Promise<string> {
    return this.page.title();
  }

  async textOf(testId: string): Promise<string> {
    return (await this.page.getByTestId(testId).first().textContent())?.trim() ?? '';
  }

  async hrefOf(testId: string): Promise<string | null> {
    return this.page.getByTestId(testId).first().getAttribute('href');
  }

  async linksIn(testId: string): Promise<{ href: string | null; lang: string | null; text: string }[]> {
    return this.page
      .getByTestId(testId)
      .first()
      .locator('a')
      .evaluateAll((anchors) =>
        anchors.map((a) => ({
          href: a.getAttribute('href'),
          lang: a.getAttribute('lang'),
          text: (a.textContent ?? '').trim(),
        })),
      );
  }
}
