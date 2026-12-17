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
  // What the post-list entries show and where each one links, as written.
  listEntries: { href: string; title: string }[];
  // The text of every paragraph of the main content (the kicker excluded).
  paragraphs: string[];
  // For every section heading of the main content, the first paragraph that follows it (null when none does).
  paragraphsAfterHeadings: { heading: string; paragraph: string | null }[];
  // List elements (a list or one of its items, by tag or by role) in the main content.
  listElements: number;
}

export class BuiltDocument {
  constructor(private readonly page: Page) {}

  async load(html: string): Promise<void> {
    await this.page.setContent(html, { waitUntil: 'domcontentloaded' });
  }

  async snapshot(): Promise<PageSnapshot> {
    return this.page.evaluate(() => {
      const attr = (e: Element, name: string) => e.getAttribute(name) ?? '';
      const isAlternate = (e: Element) =>
        e.tagName === 'LINK' && attr(e, 'rel').toLowerCase().split(/\s+/).includes('alternate');
      const elements = [...document.querySelectorAll('a[href], link[href]')];
      const paragraphs = [...document.querySelectorAll('main p:not([data-testid="kicker"])')];
      return {
        links: elements.map((e) => ({ href: attr(e, 'href'), alternate: isAlternate(e) })),
        listEntries: [...document.querySelectorAll('[data-testid="post-link"]')].map((e) => ({
          href: attr(e, 'href'),
          title: (e.textContent ?? '').trim(),
        })),
        paragraphs: paragraphs.map((p) => (p.textContent ?? '').trim()),
        paragraphsAfterHeadings: [...document.querySelectorAll('main h2')].map((h) => {
          const next = paragraphs.find((p) => h.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING);
          return { heading: (h.textContent ?? '').trim(), paragraph: next ? (next.textContent ?? '').trim() : null };
        }),
        listElements: document.querySelectorAll('main ul, main ol, main li, main [role="list"], main [role="listitem"]')
          .length,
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
