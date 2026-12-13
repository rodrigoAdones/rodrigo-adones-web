// Driver: reads the built site (the output of `pnpm build`) from disk, and renders a built HTML file in a browser
// page so tests read it as a visitor's browser would. No network and no server.
// red-first builds a base worktree and exposes it as RED_FIRST_BASE_DIR; read its dist, not the cwd's.
import type { Page } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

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

export class BuiltDocument {
  constructor(private readonly page: Page) {}

  async load(html: string): Promise<void> {
    await this.page.setContent(html, { waitUntil: 'domcontentloaded' });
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
