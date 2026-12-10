import type { Locale } from './i18n';

// Minimal shape of a post: lets this logic be tested without Astro.
export interface PostLike {
  id: string;
  data: {
    lang: Locale;
    pubDate: Date;
    draft: boolean;
    translationKey: string;
  };
}

// "es/hola-mundo" -> "hola-mundo"
export function slugFromId(id: string): string {
  const parts = id.split('/');
  return parts.length > 1 ? parts.slice(1).join('/') : id;
}

// Published posts of a language, newest first.
export function publishedPosts<T extends PostLike>(posts: readonly T[], locale: Locale): T[] {
  return posts
    .filter((post) => post.data.lang === locale && !post.data.draft)
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

// Published version of the same post in another language, if any.
export function findTranslation<T extends PostLike>(posts: readonly T[], post: T, locale: Locale): T | undefined {
  if (locale === post.data.lang) return undefined;
  return posts.find(
    (candidate) =>
      candidate.data.lang === locale &&
      !candidate.data.draft &&
      candidate.data.translationKey === post.data.translationKey,
  );
}
