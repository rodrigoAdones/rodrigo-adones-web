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
        title: post.data.title,
        description: post.data.description,
        link,
        guid: link,
        pubDate: post.data.pubDate,
      };
    }),
  };
}
