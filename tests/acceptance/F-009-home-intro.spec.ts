import { expect, test } from '@playwright/test';
import { EVERY_VIEW, HOME_KICKERS, Site, isHomeView, palette, type Theme, type View } from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');
const homeViews = EVERY_VIEW.filter(isHomeView);

// The home copy, as Rodrigo wrote it (the request pinned in F-009): the literals the criteria name.
const HEADLINE = {
  es: 'Convierto la velocidad de la IA en delivery de equipo',
  en: 'I turn AI speed into team delivery',
} as const;
const LEDE = {
  es: 'Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código.',
  en: 'I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code.',
} as const;
const BLOG_LINK = {
  es: { text: 'VER TODOS LOS ARTÍCULOS →', target: '/blog/' },
  en: { text: 'SEE ALL ARTICLES →', target: '/en/blog/' },
} as const;
const SITE_TITLE = 'Rodrigo Adones';

const firstFamily = (family: string) => family.replace(/"/g, '').split(',')[0].trim();

async function openIn(site: Site, view: View, theme: Theme, width: number) {
  await site.atViewport(width);
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

test('AC-009-1: the home kicker tag reads the three pillars and stays the only red element', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      // Then exactly one kicker tag appears, and its kicker is the pillars of the page language
      const tags = await site.kickerTags();
      expect(tags.length, `${where}: kicker tags`).toBe(1);
      const [tag] = tags;
      expect(tag.kickerText, `${where}: kicker`).toBe(HOME_KICKERS[view.lang]);
      // And the tag keeps the F-008 look: signal fill, on-signal label text
      expect(tag.background, `${where}: tag fill`).toBe(p.signal);
      expect(tag.kickerColor, `${where}: kicker colour`).toBe(p.onSignal);
      expect(firstFamily(tag.kickerFontFamily!), `${where}: kicker family`).toBe('IBM Plex Mono');
      expect(tag.kickerFontSize, `${where}: kicker size`).toBe('12px');
      expect(tag.kickerLineHeight, `${where}: kicker line height`).toBe('16px');
      expect(tag.kickerFontWeight, `${where}: kicker weight`).toBe('500');
      expect(tag.kickerTextTransform, `${where}: kicker case`).toBe('uppercase');
      // And the title is directly after the tag, 4px below it
      const stack = await site.headerStack();
      expect(stack, where).not.toBeNull();
      expect(stack!.titleFollowsKickerTag, `${where}: title follows the kicker tag`).toBe(true);
      expect(stack!.gapKickerTagToTitle, `${where}: gap`).toBeCloseTo(4, 0);
      // And, leaving out running-text links, the kicker tag is the only element using signal
      expect(await site.elementsUsingSignal(theme), `${where}: signal budget`).toEqual(['kicker-tag']);
    }
  }
});

test('AC-009-2: the home page title is the headline of the page language, in h1 type', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    for (const view of homeViews) {
      // When a visitor opens it at 1280px
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      // Then the page has exactly one h1, with the headline
      const titles = await site.typographyOf('page title');
      expect(titles.length, `${where}: h1 count`).toBe(1);
      expect(titles[0].text, `${where}: headline`).toBe(HEADLINE[view.lang]);
      expect(await site.title(), `${where}: heading`).toBe(HEADLINE[view.lang]);
      // And it is set in h1 type, in sentence case
      const [h1] = titles;
      expect(firstFamily(h1.fontFamily), `${where}: family`).toBe('Chakra Petch');
      expect(h1.fontSize, `${where}: size`).toBe('40px');
      expect(h1.lineHeight, `${where}: line height`).toBe('46px');
      expect(h1.fontWeight, `${where}: weight`).toBe('600');
      expect(h1.textTransform, `${where}: case`).toBe('none');
      // And at 390px the page does not scroll horizontally
      await openIn(site, view, theme, 390);
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll at 390px`).toBe(false);
    }
  }
});

test('AC-009-3: a lede in lede type and ink-muted sits directly under the home title', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it at 1280px
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      // Then exactly one lede appears, a paragraph directly after the h1 and below it
      const lede = await site.ledeLook();
      expect(lede, `${where}: lede present`).not.toBeNull();
      expect(lede!.count, `${where}: lede count`).toBe(1);
      expect(lede!.tag, `${where}: lede element`).toBe('P');
      expect(lede!.followsTitle, `${where}: lede follows the h1`).toBe(true);
      expect(lede!.belowTitle, `${where}: lede below the h1`).toBe(true);
      // And its text is the lede of the page language
      expect(lede!.text, `${where}: lede text`).toBe(LEDE[view.lang]);
      expect(await site.ledeText(), `${where}: lede text through the DSL`).toBe(LEDE[view.lang]);
      // And it is set in lede type
      expect(firstFamily(lede!.fontFamily), `${where}: family`).toBe('IBM Plex Sans');
      expect(lede!.fontSize, `${where}: size`).toBe('20px');
      expect(lede!.lineHeight, `${where}: line height`).toBe('31px');
      expect(lede!.fontWeight, `${where}: weight`).toBe('400');
      expect(lede!.fontStyle, `${where}: style`).toBe('normal');
      expect(lede!.textTransform, `${where}: case`).toBe('none');
      // And its colour is ink-muted
      expect(lede!.color, `${where}: colour`).toBe(p.inkMuted);
      // And it lines up with the h1 and is no wider than the text column
      expect(lede!.left, `${where}: left edge`).toBeCloseTo(lede!.titleLeft!, 0);
      expect(lede!.width, `${where}: width`).toBeLessThanOrEqual(680);
    }
  }
});

test('AC-009-4: the home link to the blog reads "see all articles" in the navigation-link style', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      // Then exactly one link to the blog appears, after the post list, with the target and text of the language
      const placement = await site.blogLinkPlacement();
      expect(placement.links, `${where}: blog links`).toBe(1);
      expect(placement.afterPostList, `${where}: after the post list`).toBe(true);
      expect(await site.blogLinkTarget(), `${where}: target`).toBe(BLOG_LINK[view.lang].target);
      expect(await site.blogLinkText(), `${where}: text`).toBe(BLOG_LINK[view.lang].text);
      // And it keeps the standalone navigation-link style
      const [link] = await site.homeBlogLink();
      expect(firstFamily(link.fontFamily), `${where}: family`).toBe('IBM Plex Mono');
      expect(link.fontSize, `${where}: size`).toBe('12px');
      expect(link.lineHeight, `${where}: line height`).toBe('16px');
      expect(link.fontWeight, `${where}: weight`).toBe('500');
      expect(link.textTransform, `${where}: case`).toBe('uppercase');
      expect(link.letterSpacing, `${where}: letter spacing`).toBe('0.96px');
      expect(link.color, `${where}: colour`).toBe(p.inkMuted);
      expect(link.color, `${where}: not signal`).not.toBe(p.signal);
      expect(link.textDecorationLine, `${where}: underline`).toBe('none');
    }
  }
});

test('AC-009-5: the home page shows the name only in the header wordmark, and its document title is the name', async ({
  page,
}) => {
  const site = new Site(page);
  // Given each home view
  for (const view of homeViews) {
    // When a visitor opens it
    await site.visitView(view);
    // Then the main content, leaving out the post list, holds neither the name nor the domain
    const main = (await site.mainContentTextWithoutPostList()).toLowerCase();
    expect(main.length, `${view.name}: main content has text`).toBeGreaterThan(0);
    expect(main, `${view.name}: name in main`).not.toContain('rodrigo adones');
    expect(main, `${view.name}: domain in main`).not.toContain('rodrigoadones');
    // And the header wordmark still reads the name
    const header = await site.siteHeader();
    expect(header.home?.wordmark?.text, `${view.name}: wordmark`).toBe(SITE_TITLE);
    // And the document title is exactly the site name
    expect(await site.documentTitle(), `${view.name}: document title`).toBe(SITE_TITLE);
  }
});
