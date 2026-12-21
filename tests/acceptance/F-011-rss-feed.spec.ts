import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';
import {
  draftPosts,
  expectIndexListsAPost,
  otherLanguage,
  postAtPath,
  publishedPosts,
  realPosts,
  type Lang,
} from './dsl/content';
import { absolute, FEED_PATH, Feeds, instantOf, isRfc822, SITE_ORIGIN, segmentsOf, type FeedRead } from './dsl/feeds';
import { EVERY_VIEW, Site, palette, type Theme } from './dsl/site';

const LANGS: Lang[] = ['es', 'en'];
const THEMES: Theme[] = ['paper', 'ink'];
const WIDTHS = [1280, 390] as const;
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');

// The copy the criteria name, as literals.
const CHANNEL_TITLE = 'Rodrigo Adones';
const CHANNEL_LINK: Record<Lang, string> = {
  es: 'https://rodrigoadones.com/blog/',
  en: 'https://rodrigoadones.com/en/blog/',
};
// The home lede of each language (F-009 criterion 3).
const LEDE: Record<Lang, string> = {
  es: 'Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código.',
  en: 'I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code.',
};
const FOOTER_TEXTS = ['LINKEDIN ↗', 'GITHUB ↗', 'RSS'];

// A feed that is there, well formed, RSS 2.0, with one channel.
function expectRss2(feed: FeedRead, where: string) {
  expect(feed.exists, `${where}: the file exists`).toBe(true);
  if (feed.status !== null) expect(feed.status, `${where}: status`).toBe(200);
  expect(feed.wellFormed, `${where}: well-formed (${feed.parseError ?? 'no error'})`).toBe(true);
  expect(feed.root, `${where}: root element`).toBe('rss');
  expect(feed.version, `${where}: version`).toBe('2.0');
  expect(feed.channelCount, `${where}: channels`).toBe(1);
}

function expectChannel(feed: FeedRead, lang: Lang, where: string) {
  expect(feed.channel?.title ?? null, `${where}: channel title`).toBe(CHANNEL_TITLE);
  expect(feed.channel?.link ?? null, `${where}: channel link`).toBe(CHANNEL_LINK[lang]);
  expect(feed.channel?.description ?? null, `${where}: channel description`).toBe(LEDE[lang]);
  expect(feed.channel?.language ?? null, `${where}: channel language`).toBe(lang);
}

test('AC-011-1: each language publishes a well-formed RSS 2.0 feed with one channel', async ({ page }) => {
  const feeds = new Feeds(page);
  for (const lang of LANGS) {
    // Given the build under test
    // When a client requests /rss.xml and /en/rss.xml
    // Then each responds 200 with a well-formed body whose root is rss version 2.0 with exactly one channel
    expectRss2(await feeds.requestFeed(lang), `${lang} feed requested from the site`);
    // And given the production build, the feed files exist and meet the same conditions
    expectRss2(await feeds.productionFile(lang), `${lang} feed in the production build`);
  }
  expect(FEED_PATH, 'feed paths').toEqual({ es: '/rss.xml', en: '/en/rss.xml' });
});

test('AC-011-2: the channel of each feed names the site, its blog, its lede and its language', async ({ page }) => {
  const feeds = new Feeds(page);
  for (const lang of LANGS) {
    // Given each feed of the build under test
    const feed = await feeds.requestFeed(lang);
    expectRss2(feed, `${lang} feed`);
    // When its channel is read
    // Then title, link, description and language are the exact values of the language
    expectChannel(feed, lang, `${lang} feed`);
  }
});

test('AC-011-3: the items of each feed are the posts of its blog index, in index order, with their front matter', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  const feeds = new Feeds(page);
  const draftPaths = draftPosts().map((p) => p.path);
  for (const lang of LANGS) {
    // Given each feed of the build under test and the blog index of the same language
    const index = await site.listedPosts(lang);
    expectIndexListsAPost(
      lang,
      index.map((e) => e.path),
    );
    const feed = await feeds.requestFeed(lang);
    expectRss2(feed, `${lang} feed`);
    // When its items are read
    // Then the number of items equals the number of posts on the index
    expect(feed.items.length, `${lang}: item count`).toBe(index.length);
    for (const [i, entry] of index.entries()) {
      const item = feed.items[i];
      const where = `${lang}: item ${i + 1} for ${entry.path}`;
      if (!item) continue;
      // And the item at each position links to the index entry at that position, with guid equal to link
      expect(item.link, `${where}: link`).toBe(absolute(entry.path));
      expect(item.guid, `${where}: guid`).toBe(item.link);
      // And its title, description and date are the post's front matter
      const post = postAtPath(entry.path);
      expect(post, `${where}: a source exists for the listed path`).toBeDefined();
      if (!post) continue;
      expect(item.title, `${where}: title`).toBe(post.title);
      expect(item.description, `${where}: description`).toBe(post.description);
      expect(isRfc822(item.pubDate), `${where}: pubDate "${item.pubDate}" is RFC 822`).toBe(true);
      // RSS dates have whole-second precision
      expect(instantOf(item.pubDate), `${where}: pubDate instant`).toBe(
        Math.floor(post.pubDate.getTime() / 1000) * 1000,
      );
      // And no item has content:encoded
      expect(item.hasContentEncoded, `${where}: content:encoded`).toBe(false);
    }
    // And no item is a draft or a post of the other language
    const links = feed.items.map((i) => i.link);
    for (const path of draftPaths) expect(links, `${lang}: draft ${path}`).not.toContain(absolute(path));
    for (const post of publishedPosts(otherLanguage(lang)))
      expect(links, `${lang}: other-language post ${post.path}`).not.toContain(absolute(post.path));
  }
});

test('AC-011-4: the production feeds hold exactly the published real posts and no fixture', async ({ page }) => {
  const feeds = new Feeds(page);
  for (const lang of LANGS) {
    // Given the production build
    // When its feed file is read from disk
    const feed = await feeds.productionFile(lang);
    expectRss2(feed, `${lang} production feed`);
    // Then no item's link or guid has a path segment that starts with fixture-
    for (const item of feed.items) {
      for (const address of [item.link, item.guid]) {
        const fixtureSegments = segmentsOf(address).filter((s) => s.startsWith('fixture-'));
        expect(fixtureSegments, `${lang}: fixture segment in ${address}`).toEqual([]);
      }
    }
    // And the items are exactly the published real posts of the language, newest first, with links as in AC-011-3
    const expected = realPosts()
      .filter((p) => p.lang === lang && !p.draft)
      .map((p) => absolute(p.path))
      .sort();
    expect(feed.items.map((i) => i.link).sort(), `${lang}: item links`).toEqual(expected);
    // The order is judged on the front-matter dates of the posts the items link to, not on the feed's own dates
    const sourceDate = new Map(realPosts().map((p) => [absolute(p.path), p.pubDate.getTime()]));
    const dates = feed.items.map((i) => sourceDate.get(i.link ?? ''));
    expect(
      dates.every((t) => t !== undefined),
      `${lang}: every item is a real post`,
    ).toBe(true);
    expect(
      dates.every((t, i) => i === 0 || t! <= dates[i - 1]!),
      `${lang}: newest first by front-matter date`,
    ).toBe(true);
  }
});

test('AC-011-5: a build with no published post still publishes both feeds, with the channel and no item', async ({
  page,
}) => {
  // Given the empty build
  expect(Site.emptyBuildExists(), 'the build with no published post exists').toBe(true);
  const feeds = new Feeds(page);
  for (const lang of LANGS) {
    // When its rss.xml and en/rss.xml are read from disk
    const feed = await feeds.emptyBuildFile(lang);
    // Then each is well-formed RSS 2.0 with one channel as in AC-011-2, and no item
    expectRss2(feed, `${lang} feed of the empty build`);
    expectChannel(feed, lang, `${lang} feed of the empty build`);
    expect(feed.items.length, `${lang}: items`).toBe(0);
  }
});

function expectFeedLink(links: Awaited<ReturnType<Feeds['headLinks']>>, lang: Lang, where: string) {
  // Then it holds exactly one alternate RSS link
  expect(links.length, `${where}: RSS links in the head`).toBe(1);
  const [link] = links;
  if (!link) return;
  expect(link.rel?.toLowerCase().split(/\s+/), `${where}: rel`).toEqual(['alternate']);
  // And its href is the absolute https address of the feed of the page language
  expect(link.href, `${where}: href`).toBe(`${SITE_ORIGIN}${FEED_PATH[lang]}`);
  // And its title is the channel title, and it has no hreflang
  expect(link.title, `${where}: title`).toBe(CHANNEL_TITLE);
  expect(link.hasHreflang, `${where}: hreflang`).toBe(false);
}

test('AC-011-6: every page declares the RSS feed of its language in the head', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  const feeds = new Feeds(page);
  // Given every view
  for (const view of EVERY_VIEW) {
    // When its head is read
    await site.visitView(view);
    expectFeedLink(await feeds.headLinks(), view.lang, view.name);
  }
  // And the English not-found page, read from its built file
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  expectFeedLink(await feeds.headLinks(), 'en', 'English not-found page');
});

const TYPE_LABEL = { family: 'IBM Plex Mono', size: '12px', line: '16px', weight: '500' } as const;

test('AC-011-7: the footer ends with an RSS link to the feed of the page language, in the navigation-link style', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  const feeds = new Feeds(page);
  // Given every view, in both themes, at 1280px and 390px
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it
        await site.atViewport(width);
        await site.systemPrefers(systemFor(theme));
        await site.visitView(view);
        const where = `${view.name} in ${theme} at ${width}px`;
        const s = await site.home();
        // Then the footer holds exactly three links, in this order
        const links = s.footer.links;
        expect(
          links.map((l) => l.text),
          `${where}: footer links`,
        ).toEqual(FOOTER_TEXTS);
        expect(
          links.map((l) => l.testId),
          `${where}: footer link hooks`,
        ).toEqual(['footer-link', 'footer-link', 'footer-link']);
        const rss = links[2];
        if (!rss) continue;
        const footer = s.footer.footer!;
        if (width === 1280)
          expect(rss.rect.left + rss.rect.width / 2, `${where}: at the right of the footer`).toBeGreaterThan(
            footer.rect.left + footer.rect.width / 2,
          );
        // And its target is a path of the page's own origin to the feed of the page language
        const target = new URL(rss.href ?? '', page.url());
        expect(target.origin, `${where}: target origin`).toBe(new URL(page.url()).origin);
        expect(target.pathname, `${where}: target path`).toBe(FEED_PATH[view.lang]);
        // And it reads exactly RSS, with no arrow, in label type, ink-muted, not underlined, never current
        expect(rss.textContent, `${where}: text`).toBe('RSS');
        expect(rss.images, `${where}: no icon`).toBe(0);
        expect(rss.fontFamily.replace(/"/g, '').split(',')[0].trim(), `${where}: family`).toBe(TYPE_LABEL.family);
        expect(rss.fontSize, `${where}: size`).toBe(TYPE_LABEL.size);
        expect(rss.lineHeight, `${where}: line height`).toBe(TYPE_LABEL.line);
        expect(rss.fontWeight, `${where}: weight`).toBe(TYPE_LABEL.weight);
        expect(rss.textTransform, `${where}: uppercase`).toBe('uppercase');
        expect(rss.letterSpacing, `${where}: letter spacing`).toBe('0.96px');
        expect(rss.color, `${where}: colour`).toBe(p.inkMuted);
        expect(rss.color, `${where}: not signal`).not.toBe(p.signal);
        expect(rss.textDecorationLine, `${where}: underline`).toBe('none');
        expect(rss.ariaCurrent, `${where}: aria-current`).toBeNull();
        if (width === 1280) {
          // and ink on hover
          const hovered = (await site.homeWhileHovering('footer-link', 2)).footer.links[2];
          expect(hovered?.color, `${where}: hover colour`).toBe(p.ink);
          expect(hovered?.textDecorationLine, `${where}: hover underline`).toBe('none');
        }
        // And a client that requests the target gets the feed of that language
        if (theme === 'paper' && width === 1280) {
          const feed = await feeds.requestLinkTarget(rss.href ?? '');
          expectRss2(feed, `${where}: the target`);
          expect(feed.channel?.language ?? null, `${where}: the target's language`).toBe(view.lang);
        }
      }
    }
  }
});

test('AC-011-7: the English not-found page has the same footer links (built file)', async ({ page }) => {
  // Given the built English not-found page
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  const site = new Site(page);
  // When its footer is read
  const links = (await site.home()).footer.links;
  // Then it holds the three links of the English views, the last one to the English feed
  expect(
    links.map((l) => l.textContent.toUpperCase()),
    'footer links',
  ).toEqual(FOOTER_TEXTS);
  const rss = links[2];
  expect(rss?.textContent, 'RSS link text').toBe('RSS');
  const target = rss ? new URL(rss.href ?? '', 'http://built-site.test/en/404.html') : null;
  expect(target?.origin, 'RSS target origin').toBe('http://built-site.test');
  expect(target?.pathname, 'RSS target path').toBe(FEED_PATH.en);
  expect(rss?.ariaCurrent ?? null, 'aria-current').toBeNull();
});
