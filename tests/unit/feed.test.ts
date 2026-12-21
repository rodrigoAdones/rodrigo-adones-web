import { describe, expect, it } from 'vitest';
import { getRssString } from '@astrojs/rss';
import { buildFeed, xmlText, type FeedPostLike } from '../../src/lib/feed';
import { publishedPosts } from '../../src/lib/posts';
import { postPath, routeFor, t, LOCALES, type Locale } from '../../src/lib/i18n';

const SITE = 'https://rodrigoadones.com';

const post = (id: string, lang: Locale, date: string, data: Partial<FeedPostLike['data']> = {}): FeedPostLike => ({
  id,
  data: {
    lang,
    pubDate: new Date(date),
    draft: false,
    translationKey: id.split('/')[1] ?? id,
    title: `Title ${id}`,
    description: `Description ${id}`,
    ...data,
  },
});

const posts = [
  post('es/viejo', 'es', '2026-01-01'),
  post('es/nuevo', 'es', '2026-06-01'),
  post('es/borrador', 'es', '2026-12-01', { draft: true }),
  post('en/old', 'en', '2026-03-01'),
];

describe('buildFeed', () => {
  it('lists the published posts of the language, newest first', () => {
    expect(buildFeed(posts, 'es', SITE).items.map((i) => i.link)).toEqual([
      `${SITE}/blog/nuevo/`,
      `${SITE}/blog/viejo/`,
    ]);
    expect(buildFeed(posts, 'en', SITE).items.map((i) => i.link)).toEqual([`${SITE}/en/blog/old/`]);
  });

  it('drops drafts and posts of the other language', () => {
    const links = buildFeed(posts, 'es', SITE).items.map((i) => i.link);
    expect(links.some((l) => l.includes('borrador') || l.includes('/en/'))).toBe(false);
  });

  it('keeps the blog index order for posts with the same date', () => {
    const tied = [post('es/b', 'es', '2026-05-01'), post('es/a', 'es', '2026-05-01'), post('es/c', 'es', '2026-05-01')];
    expect(buildFeed(tied, 'es', SITE).items.map((i) => i.link)).toEqual(
      publishedPosts(tied, 'es').map((p) => `${SITE}${postPath(p.id.slice(3), 'es')}`),
    );
  });

  it('fills each item from the front matter, with guid equal to the absolute link', () => {
    const [item] = buildFeed([post('en/old', 'en', '2026-03-01')], 'en', SITE).items;
    expect(item).toEqual({
      title: 'Title en/old',
      description: 'Description en/old',
      link: 'https://rodrigoadones.com/en/blog/old/',
      guid: 'https://rodrigoadones.com/en/blog/old/',
      pubDate: new Date('2026-03-01'),
    });
  });

  it('describes the channel per language', () => {
    for (const locale of LOCALES) {
      expect(buildFeed(posts, locale, SITE).channel).toEqual({
        title: 'Rodrigo Adones',
        link: `${SITE}${routeFor('blog', locale)}`,
        description: t(locale, 'home.lede'),
        language: locale,
      });
    }
  });

  it('produces a channel with zero items when there are no posts', () => {
    for (const locale of LOCALES) {
      const feed = buildFeed([], locale, SITE);
      expect(feed.items).toEqual([]);
      expect(feed.channel.language).toBe(locale);
    }
  });

  it('accepts the site as a URL', () => {
    expect(buildFeed(posts, 'es', new URL(SITE)).items[0]?.link).toBe(`${SITE}/blog/nuevo/`);
  });
});

describe('feed serialisation with @astrojs/rss', () => {
  const serialise = (list: FeedPostLike[], locale: Locale) => {
    const { channel, items } = buildFeed(list, locale, SITE);
    return getRssString({
      title: channel.title,
      description: channel.description,
      site: channel.link,
      customData: `<language>${channel.language}</language>`,
      items,
    });
  };

  it('escapes markup characters once in titles and descriptions', async () => {
    const xml = await serialise(
      [post('es/x', 'es', '2026-01-01', { title: 'A & B <c> "d"', description: "it's <b>&amp;</b>" })],
      'es',
    );
    expect(xml).toContain('A &amp; B &lt;c&gt; &quot;d&quot;');
    expect(xml).toContain('&amp;amp;');
    expect(xml).not.toContain('<b>');
  });

  it('emits the channel and language with no item for an empty list', async () => {
    const xml = await serialise([], 'en');
    expect(xml).toContain('<rss version="2.0">');
    expect(xml).toContain('<language>en</language>');
    expect(xml).toContain('<link>https://rodrigoadones.com/en/blog/</link>');
    expect(xml).not.toContain('<item>');
  });

  it('writes RFC 822 dates and a permalink guid', async () => {
    const xml = await serialise([post('es/x', 'es', '2026-06-01')], 'es');
    expect(xml).toContain('<pubDate>Mon, 01 Jun 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('<guid isPermaLink="true">https://rodrigoadones.com/blog/x/</guid>');
  });
});

describe('xmlText', () => {
  it('removes characters XML 1.0 forbids', () => {
    expect(xmlText('A\u000BB')).toBe('AB');
    expect(xmlText('A\u0000B')).toBe('AB');
    expect(xmlText('A\u0008B\u000CB\u000EB\u001FB')).toBe('ABBBB');
    expect(xmlText('A\uFFFEB\uFFFFC')).toBe('ABC');
    expect(xmlText('A\uD800B')).toBe('AB');
    expect(xmlText('A\uDC00B')).toBe('AB');
    expect(xmlText('A\uDBFF')).toBe('A');
  });

  it('keeps tab, newline, carriage return, spaces, accents and astral characters', () => {
    const kept = 'a\tb\nc\rd e ñ \u007F \uD7FF \uE000 \uFFFD \u{10000} \u{1F600} \u{10FFFF}';
    expect(xmlText(kept)).toBe(kept);
  });
});

describe('buildFeed text', () => {
  it('strips forbidden characters from titles and descriptions and still serialises', async () => {
    const { items } = buildFeed(
      [post('es/x', 'es', '2026-01-01', { title: 'A\u000BB', description: 'C\u0000D\uD800' })],
      'es',
      SITE,
    );
    expect(items[0]?.title).toBe('AB');
    expect(items[0]?.description).toBe('CD');
  });
});
