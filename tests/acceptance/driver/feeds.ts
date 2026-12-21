// Driver: reads RSS feeds and the feed links in a page head.
// A feed is parsed by the browser's own XML parser (DOMParser), so no XML dependency is needed and a body that is
// not XML (a missing feed answers with the not-found page) comes back as data with `wellFormed: false`, never as
// an exception. Elements are read by name, not by position in the text.
import type { Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface FeedItemData {
  title: string | null;
  link: string | null;
  guid: string | null;
  description: string | null;
  pubDate: string | null;
  hasContentEncoded: boolean;
}

export interface FeedData {
  wellFormed: boolean;
  parseError: string | null;
  root: string | null;
  version: string | null;
  channelCount: number;
  channel: { title: string | null; link: string | null; description: string | null; language: string | null } | null;
  // The item elements of the first channel, in document order.
  items: FeedItemData[];
}

export interface FetchedText {
  status: number;
  body: string;
}

// Requests an address (a path resolves against the site under test) without following the page.
export async function fetchText(page: Page, address: string): Promise<FetchedText> {
  const response = await page.request.get(address, { failOnStatusCode: false });
  return { status: response.status(), body: await response.text() };
}

// A file of a build read from disk; null when it is absent. red-first exposes a base worktree as RED_FIRST_BASE_DIR.
export function readFileUnder(root: string, path: string): string | null {
  const full = resolve(process.env.RED_FIRST_BASE_DIR ?? process.cwd(), root, path);
  return existsSync(full) ? readFileSync(full, 'utf8') : null;
}

export async function parseFeed(page: Page, xml: string): Promise<FeedData> {
  return page.evaluate((text) => {
    const empty: FeedData = {
      wellFormed: false,
      parseError: null,
      root: null,
      version: null,
      channelCount: 0,
      channel: null,
      items: [],
    };
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const error = doc.getElementsByTagName('parsererror')[0];
    if (error) return { ...empty, parseError: (error.textContent ?? '').trim().slice(0, 200) || 'parse error' };
    const root = doc.documentElement;
    const childrenNamed = (parent: Element, name: string) => [...parent.children].filter((c) => c.localName === name);
    const textOf = (parent: Element, name: string) => childrenNamed(parent, name)[0]?.textContent ?? null;
    const channels = childrenNamed(root, 'channel');
    const channel = channels[0] ?? null;
    return {
      wellFormed: true,
      parseError: null,
      root: root.localName,
      version: root.getAttribute('version'),
      channelCount: channels.length,
      channel: channel && {
        title: textOf(channel, 'title'),
        link: textOf(channel, 'link'),
        description: textOf(channel, 'description'),
        language: textOf(channel, 'language'),
      },
      items: channel
        ? childrenNamed(channel, 'item').map((item) => ({
            title: textOf(item, 'title'),
            link: textOf(item, 'link'),
            guid: textOf(item, 'guid'),
            description: textOf(item, 'description'),
            pubDate: textOf(item, 'pubDate'),
            hasContentEncoded: [...item.children].some((c) => c.localName === 'encoded'),
          }))
        : [],
    };
  }, xml);
}

export interface FeedLinkData {
  rel: string | null;
  type: string | null;
  href: string | null;
  title: string | null;
  hasHreflang: boolean;
}

// Every link element of the open page's head that names an RSS media type, as written.
export async function feedLinksInHead(page: Page): Promise<FeedLinkData[]> {
  return page.evaluate(() =>
    [...document.head.querySelectorAll('link')]
      .filter((e) => (e.getAttribute('type') ?? '').toLowerCase() === 'application/rss+xml')
      .map((e) => ({
        rel: e.getAttribute('rel'),
        type: e.getAttribute('type'),
        href: e.getAttribute('href'),
        title: e.getAttribute('title'),
        hasHreflang: e.hasAttribute('hreflang'),
      })),
  );
}
