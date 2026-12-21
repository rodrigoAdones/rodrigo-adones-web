// Domain DSL: the content catalogue. What the blog's Markdown sources say about each post, as data, so rule checks
// can run on whatever posts are published without naming any of them.
// Acceptance tests use only this; never the driver.
import { expect } from '@playwright/test';
import { readSources, type SourceLang, type SourceOrigin, type SourcePost } from '../driver/content-sources';

export type Lang = SourceLang;

// Public post routes (contracts/routes.json, "posts").
const POST_PATH: Record<Lang, (slug: string) => string> = {
  es: (slug) => `/blog/${slug}/`,
  en: (slug) => `/en/blog/${slug}/`,
};

// Slugs and translation keys that start with this belong to fixture posts and to nothing else.
export const FIXTURE_PREFIX = 'fixture-';

// The fixtures that carry the Markdown the rendering checks measure (code fences, inline code, running-text links,
// section headings and tables): a translated pair, one per language.
export const RENDERING_FIXTURES = [
  { lang: 'es', slug: 'fixture-rendering' },
  // A different slug from the Spanish one, with the same translation key: the language switch has to find the
  // translation by its key, not by adding or removing the language prefix.
  { lang: 'en', slug: 'fixture-rendering-en' },
] as const;

export interface Post {
  origin: SourceOrigin;
  lang: Lang;
  slug: string;
  title: string;
  // The front-matter description, as written.
  description: string;
  pubDate: Date;
  tags: string[];
  draft: boolean;
  translationKey: string;
  // Where a visitor finds it when it is published (R2).
  path: string;
}

export const otherLanguage = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');

export function homePath(lang: Lang): string {
  return lang === 'es' ? '/' : '/en/';
}

export function blogPath(lang: Lang): string {
  return lang === 'es' ? '/blog/' : '/en/blog/';
}

export function expectedPostPath(lang: Lang, slug: string): string {
  return POST_PATH[lang](slug);
}

interface Catalogue {
  all: Post[];
  published: Post[];
  byPath: Map<string, Post>;
  // Published posts by language and translation key.
  publishedByKey: Map<string, Post>;
}

// The sources are read and parsed once per worker; every lookup after that is an index lookup.
let catalogue: Catalogue | null = null;

function loadCatalogue(): Catalogue {
  if (catalogue) return catalogue;
  const all: Post[] = readSources().map((s: SourcePost) => ({
    origin: s.origin,
    lang: s.lang,
    slug: s.slug,
    title: s.title,
    description: s.description,
    pubDate: s.pubDate,
    tags: s.tags,
    draft: s.draft,
    translationKey: s.translationKey,
    path: expectedPostPath(s.lang, s.slug),
  }));
  const published = all.filter((p) => !p.draft);
  catalogue = {
    all,
    published,
    byPath: new Map(all.map((p) => [p.path, p])),
    publishedByKey: new Map(published.map((p) => [`${p.lang}:${p.translationKey}`, p])),
  };
  return catalogue;
}

export function allPosts(): Post[] {
  return [...loadCatalogue().all];
}

// A source is published when it is not a draft (R2).
export function publishedPosts(lang?: Lang): Post[] {
  const { published } = loadCatalogue();
  return lang === undefined ? [...published] : published.filter((p) => p.lang === lang);
}

export function draftPosts(): Post[] {
  return loadCatalogue().all.filter((p) => p.draft);
}

export function fixturePosts(): Post[] {
  return loadCatalogue().all.filter((p) => p.origin === 'fixture');
}

export function realPosts(): Post[] {
  return loadCatalogue().all.filter((p) => p.origin === 'real');
}

export function postAtPath(path: string): Post | undefined {
  return loadCatalogue().byPath.get(path);
}

// The published post in the other language with the same translation key (R3); a draft never counts.
export function translationOf(post: Post): Post | undefined {
  return loadCatalogue().publishedByKey.get(`${otherLanguage(post.lang)}:${post.translationKey}`);
}

export function hasTranslation(post: Post): boolean {
  return post.draft ? false : translationOf(post) !== undefined;
}

// What the kicker of a published post reads: its date in UTC in the page language, uppercased, then " · " and the
// first tag when it is not blank.
export function expectedKicker(post: Post): string {
  const date = post.pubDate
    .toLocaleDateString(post.lang === 'es' ? 'es' : 'en-US', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .toUpperCase();
  const tag = (post.tags[0] ?? '').trim();
  return tag === '' ? date : `${date} · ${tag.toUpperCase()}`;
}

export function hasNonBlankFirstTag(post: Post): boolean {
  return (post.tags[0] ?? '').trim() !== '';
}

export function hasNoTags(post: Post): boolean {
  return post.tags.length === 0;
}

// True when no listed post is newer than the one above it. Posts with equal dates may come in any order.
export function newestFirst(paths: string[]): boolean {
  const dates = paths.map((p) => postAtPath(p)?.pubDate.getTime());
  if (dates.some((d) => d === undefined)) return false;
  return dates.every((d, i) => i === 0 || d! <= dates[i - 1]!);
}

// ---- minimums (R4) ----------------------------------------------------------------------------
// A rule check that cannot find what it needs fails, naming the missing kind. It never skips.

export type Minimum = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7';

export function expectMinimum(minimum: Exclude<Minimum, 'm1' | 'm2'>) {
  const published = loadCatalogue().published;
  const found: Record<Exclude<Minimum, 'm1' | 'm2'>, [boolean, string]> = {
    m3: [draftPosts().length > 0, 'no draft source was found'],
    m4: [published.some((p) => hasTranslation(p)), 'no published post with a published translation was found'],
    m5: [published.some((p) => !hasTranslation(p)), 'no published post without a published translation was found'],
    m6: [published.some(hasNonBlankFirstTag), 'no published post with a non-blank first tag was found'],
    m7: [published.some(hasNoTags), 'no published post without tags was found'],
  };
  const [holds, message] = found[minimum];
  expect(holds, `minimum ${minimum} not met: ${message}`).toBe(true);
}

// m1: each index lists at least one post.
export function expectIndexListsAPost(lang: Lang, listedPaths: string[]) {
  expect(listedPaths.length, `minimum m1 not met: the ${lang} blog index lists no post`).toBeGreaterThan(0);
}

// m2: at least one index lists two or more posts with different dates.
export function expectSomeIndexHasDifferentDates(indexes: string[][]) {
  const some = indexes.some((paths) => {
    const dates = paths.map((p) => postAtPath(p)?.pubDate.getTime());
    return dates.length >= 2 && new Set(dates).size >= 2;
  });
  expect(some, 'minimum m2 not met: no index lists two posts with different dates').toBe(true);
}

// The exact kicker of each rendering fixture (F-002 AC-002-13), pinned as strings.
export const RENDERING_FIXTURE_KICKERS: Record<Lang, string> = {
  es: '8 DE DICIEMBRE DE 2026 · DELIVERY',
  en: 'DECEMBER 8, 2026 · DELIVERY',
};
