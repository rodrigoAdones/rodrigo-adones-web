import { postPath, routeFor, t, type Locale } from './i18n';
import { publishedPosts, slugFromId, type PostLike } from './posts';

// Post with the front matter a feed item needs; keeps the builder testable without Astro.
export interface FeedPostLike extends PostLike {
  data: PostLike['data'] & { title: string; description: string };
}

export interface FeedItem {
  title: string;
  description: string;
  link: string;
  guid: string;
  pubDate: Date;
}

export interface Feed {
  channel: { title: string; link: string; description: string; language: Locale };
  items: FeedItem[];
}

// Removes what XML 1.0 forbids (C0 controls except tab, newline and carriage return, lone surrogates,
// U+FFFE and U+FFFF), so one stray character in front matter cannot make the whole feed unreadable (plan P4).
function isXmlChar(code: number): boolean {
  return (
    code === 0x9 ||
    code === 0xa ||
    code === 0xd ||
    (code >= 0x20 && code <= 0xd7ff) ||
    (code >= 0xe000 && code <= 0xfffd) ||
    code >= 0x10000
  );
}

// for...of walks code points, so a lone surrogate comes out as one unit in the surrogate range and is dropped.
export function xmlText(text: string): string {
  let out = '';
  for (const char of text) if (isXmlChar(char.codePointAt(0) ?? 0)) out += char;
  return out;
}

// Feed of a language: the published posts in the blog index order, with absolute links on `site` (ADR 0006).
export function buildFeed(posts: readonly FeedPostLike[], locale: Locale, site: string | URL): Feed {
  return {
    channel: {
      title: t(locale, 'brand.name'),
      link: new URL(routeFor('blog', locale), site).href,
      description: t(locale, 'home.lede'),
      language: locale,
    },
    items: publishedPosts(posts, locale).map((post) => {
      const link = new URL(postPath(slugFromId(post.id), locale), site).href;
      return {
        title: xmlText(post.data.title),
        description: xmlText(post.data.description),
        link,
        guid: link,
        pubDate: post.data.pubDate,
      };
    }),
  };
}
