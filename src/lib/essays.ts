import { postPath, type Locale } from './i18n';
import { publishedPosts, slugFromId, type PostLike } from './posts';

// Minimal shape of a post with the fields the home essays table shows: testable without Astro.
export interface EssayPostLike extends PostLike {
  data: PostLike['data'] & { title: string; tags: string[] };
}

export interface Essay {
  number: string;
  title: string;
  path: string;
  // The first two tags joined by " · "; empty when the post has no tags.
  tags: string;
  pubDate: Date;
}

export const LATEST_ESSAYS = 2;

// Position among the published posts of the language (newest first), the oldest being 001 (DECISION-3).
export function essayNumber(index: number, total: number): string {
  return String(total - index).padStart(3, '0');
}

// The first two tags in front-matter order (ASSUMPTION-7).
export function tagLine(tags: readonly string[]): string {
  return tags.slice(0, 2).join(' · ');
}

// The newest published posts of a language, as rows of the home essays table. Numbers count the whole published list,
// in the order the blog index shows (ties keep that order, ASSUMPTION-8).
export function latestEssays<T extends EssayPostLike>(
  posts: readonly T[],
  locale: Locale,
  limit: number = LATEST_ESSAYS,
): Essay[] {
  const published = publishedPosts(posts, locale);
  return published.slice(0, Math.max(0, limit)).map((post, index) => ({
    number: essayNumber(index, published.length),
    title: post.data.title,
    path: postPath(slugFromId(post.id), locale),
    tags: tagLine(post.data.tags),
    pubDate: post.data.pubDate,
  }));
}

// The home date column: YYYY-MM-DD, the same in both languages (ASSUMPTION-9).
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Fragment id of the services section on the home page of each language (DECISION-1).
const WORK_FRAGMENT: Record<Locale, string> = { es: 'trabaja-conmigo', en: 'work-with-me' };

export function workFragment(locale: Locale): string {
  return WORK_FRAGMENT[locale];
}
