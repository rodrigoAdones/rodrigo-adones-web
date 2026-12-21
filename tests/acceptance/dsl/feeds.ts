// Domain DSL: the RSS feeds of the site and the links that lead to them.
// Acceptance tests use only this; never the driver or raw selectors.
import type { Page } from '@playwright/test';
import {
  feedLinksInHead,
  fetchText,
  parseFeed,
  readFileUnder,
  type FeedData,
  type FeedLinkData,
} from '../driver/feeds';
import { readEmptyBuildFile } from '../driver/empty-site';
import type { Lang } from './content';

export type { FeedData, FeedItemData, FeedLinkData } from '../driver/feeds';

// The site's own address (astro.config.mjs `site`, F-004): the same in every build.
export const SITE_ORIGIN = 'https://rodrigoadones.com';

// Where each language's feed is published (contracts/routes.json, "feeds").
export const FEED_PATH: Record<Lang, string> = { es: '/rss.xml', en: '/en/rss.xml' };

// A feed that was asked for: where it came from, whether it was there, and what it says.
export interface FeedRead extends FeedData {
  where: string;
  // The response status when the feed was requested from a server; null when it was read from a file.
  status: number | null;
  // False when a file was asked for and is not there.
  exists: boolean;
}

// The absolute address of a site path, as a feed link writes it.
export function absolute(path: string): string {
  return new URL(path, SITE_ORIGIN).href;
}

// RFC 822 as RSS writes it: day name, day, month name, year, time, and a zone.
export function isRfc822(text: string | null): boolean {
  return (
    text !== null &&
    /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}(:\d{2})? (GMT|UT|Z|[+-]\d{4})$/.test(
      text,
    )
  );
}

// The instant a feed date denotes, in milliseconds; NaN when it is not a date.
export function instantOf(text: string | null): number {
  return text === null ? Number.NaN : Date.parse(text);
}

// The path segments of an address.
export function segmentsOf(address: string | null): string[] {
  try {
    return new URL(address ?? '').pathname.split('/').filter(Boolean);
  } catch {
    return [];
  }
}

export class Feeds {
  constructor(private readonly page: Page) {}

  private async read(where: string, text: string | null, status: number | null): Promise<FeedRead> {
    const data = await parseFeed(this.page, text ?? '');
    return { ...data, where, status, exists: text !== null };
  }

  // A client requests the feed of this language from the site under test.
  async requestFeed(lang: Lang): Promise<FeedRead> {
    return this.requestAddress(FEED_PATH[lang]);
  }

  // A client requests a link target of the open page (resolved against its address) from the site under test.
  async requestLinkTarget(href: string): Promise<FeedRead> {
    return this.requestAddress(new URL(href, this.page.url()).href);
  }

  private async requestAddress(address: string): Promise<FeedRead> {
    const { status, body } = await fetchText(this.page, address);
    return this.read(`GET ${address}`, body, status);
  }

  // The feed of this language in the production build, read from disk.
  async productionFile(lang: Lang): Promise<FeedRead> {
    const path = FEED_PATH[lang].replace(/^\//, '');
    return this.read(`dist/${path}`, readFileUnder('dist', path), null);
  }

  // The feed of this language in the build that holds no published post, read from disk.
  async emptyBuildFile(lang: Lang): Promise<FeedRead> {
    const path = FEED_PATH[lang].replace(/^\//, '');
    return this.read(`.site-empty/dist/${path}`, readEmptyBuildFile(path), null);
  }

  // The RSS autodiscovery links in the head of the open page.
  headLinks(): Promise<FeedLinkData[]> {
    return feedLinksInHead(this.page);
  }
}
