import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';
import { RENDERING_FIXTURES, expectedKicker, postAtPath } from './dsl/content';
import { pixelToken, toRgb } from './dsl/palette';
import {
  EVERY_VIEW,
  HOME_KICKERS,
  Site,
  isHomeView,
  palette,
  type PixelPoint,
  type Theme,
  type View,
} from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const WIDTHS = [1280, 390] as const;
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');
// The caution stripe's dark band, the one literal the README allows (the same in both themes).
const STRIPE_DARK = toRgb('#14171c');
const postViews = EVERY_VIEW.filter((v) => v.kind === 'post');

// The v2 values written out, so that a stale tokens.css cannot make a v1 page pass: the colours the criteria pin.
const PINNED: Record<Theme, Record<string, string>> = {
  paper: {
    paper: '#eceeec',
    paperRaised: '#f7f8f7',
    ink: '#14171c',
    inkMuted: '#4c525c',
    rule: '#b9bdc0',
    signal: '#d0202a',
    onSignal: '#ffffff',
    navy: '#1d2b4f',
    onNavy: '#eceeec',
    caution: '#e8b400',
  },
  ink: {
    paper: '#141d33',
    paperRaised: '#1d2b4f',
    ink: '#e6e9ee',
    inkMuted: '#a9b2c3',
    rule: '#34425f',
    signal: '#ff6a5f',
    onSignal: '#141d33',
    navy: '#3b5594',
    onNavy: '#e6e9ee',
    caution: '#e8b400',
  },
};

// The palette read from design-system/tokens.css, after checking it is the one this feature pins.
function pinnedPalette(theme: Theme) {
  const p = palette(theme);
  const expected = Object.fromEntries(Object.entries(PINNED[theme]).map(([k, v]) => [k, toRgb(v)]));
  expect(p, `design-system/tokens.css, ${theme} theme, is the v2 palette`).toEqual(expected);
  return p;
}

interface Style {
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
}
const FAMILY = { display: 'Chakra Petch', sans: 'IBM Plex Sans', mono: 'IBM Plex Mono' } as const;

function expectType(
  actual: Style,
  expected: { family: keyof typeof FAMILY; size: string; line: string; weight: string },
  where: string,
) {
  const family = FAMILY[expected.family];
  expect(actual.fontFamily.replace(/"/g, '').split(',')[0].trim(), `${where}: family`).toBe(family);
  expect(actual.fontSize, `${where}: size`).toBe(expected.size);
  expect(actual.lineHeight, `${where}: line height`).toBe(expected.line);
  expect(actual.fontWeight, `${where}: weight`).toBe(expected.weight);
}

const BODY = { family: 'sans', size: '18px', line: '29px', weight: '400' } as const;
const DISPLAY = { family: 'display', size: '56px', line: '60px', weight: '600' } as const;
const H1 = { family: 'display', size: '40px', line: '46px', weight: '600' } as const;
const H2 = { family: 'display', size: '28px', line: '34px', weight: '600' } as const;
const LABEL = { family: 'mono', size: '12px', line: '16px', weight: '500' } as const;
const CODE = { family: 'mono', size: '15px', line: '24px', weight: '400' } as const;

async function openIn(site: Site, view: View, theme: Theme, width: number) {
  await site.atViewport(width);
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

const homeOf = (view: View) => (view.lang === 'es' ? '/' : '/en/');

test('AC-008-1: the eight v2 faces come from the site origin and nothing names Newsreader', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given an empty browser cache (a fresh context)
  // When a visitor opens every view, activates the theme toggle and reloads
  const naming: string[] = [];
  for (const view of EVERY_VIEW) {
    await site.visitView(view);
    naming.push(...(await site.elementsNamingFont('newsreader')).map((n) => `${view.name}: ${n}`));
  }
  await site.visitHome('es');
  await site.activateThemeToggle('click');
  await site.reload();
  naming.push(...(await site.elementsNamingFont('newsreader')).map((n) => `home after toggle: ${n}`));
  // Then every request goes to the site's own origin
  expect(site.requestOrigins()).toEqual([site.ownOrigin()]);
  // And each of the eight faces is matched by a declared font face that loaded from the site's origin and was requested
  const required = [
    ['Chakra Petch', 600, 'normal'],
    ['Chakra Petch', 700, 'normal'],
    ['IBM Plex Sans', 400, 'normal'],
    ['IBM Plex Sans', 500, 'normal'],
    ['IBM Plex Sans', 400, 'italic'],
    ['IBM Plex Mono', 400, 'normal'],
    ['IBM Plex Mono', 500, 'normal'],
    ['IBM Plex Mono', 400, 'italic'],
  ] as const;
  for (const [family, weight, style] of required) {
    const face = await site.declaredFaceFor(family, weight, style);
    const which = `${family} ${weight} ${style}`;
    expect(face.loadedFaces, `${which}: a loaded declared face covers it`).toBeGreaterThan(0);
    expect(face.urls.length, `${which}: the declared face has a source`).toBeGreaterThan(0);
    for (const url of face.urls) {
      expect(url.startsWith(`${site.ownOrigin()}/`), `${which}: ${url} is on the site origin`).toBe(true);
    }
    expect(
      face.urls.some((url) => site.fontRequestUrls().includes(url)),
      `${which}: its file was requested`,
    ).toBe(true);
  }
  // And no declared font face has the family Newsreader, no requested URL contains "newsreader", and no element uses it
  const families = await site.declaredFontFamilies();
  expect(
    families.filter((f) => f.toLowerCase().includes('newsreader')),
    'declared Newsreader faces',
  ).toEqual([]);
  expect(
    site.requestedUrls().filter((u) => u.toLowerCase().includes('newsreader')),
    'requested Newsreader files',
  ).toEqual([]);
  expect(naming, 'elements whose computed font-family names Newsreader').toEqual([]);
});

test('AC-008-2: every page preloads the IBM Plex Sans 400 file and no other font file', async ({ page }) => {
  const site = new Site(page);
  // Given every view
  for (const view of EVERY_VIEW) {
    // When its HTML is loaded
    await site.visitView(view);
    const where = view.name;
    // Then the head has exactly one font preload, with type font/woff2 and crossorigin
    const fonts = (await site.preloadLinks()).filter((l) => l.as === 'font');
    expect(fonts.length, `${where}: font preloads`).toBe(1);
    expect(fonts[0].inHead, `${where}: in the head`).toBe(true);
    expect(fonts[0].type, `${where}: type`).toBe('font/woff2');
    expect(fonts[0].crossorigin, `${where}: crossorigin`).toBe(true);
    // And its href is the source of the declared IBM Plex Sans 400 normal face
    const face = await site.declaredFaceFor('IBM Plex Sans', 400, 'normal');
    expect(face.urls, `${where}: the declared IBM Plex Sans 400 face`).toContain(fonts[0].href);
  }
});

test('AC-008-3: text is set in the v2 type styles at 1280px', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  let tableCells = 0;
  let postListTitles = 0;
  // Given every view at a viewport 1280px wide, in both themes
  for (const theme of THEMES) {
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      // Then body paragraphs are IBM Plex Sans 18px/29px, weight 400
      for (const p of await site.typographyOf('body paragraph')) expectType(p, BODY, `${where} paragraph`);
      // And a post title is display, a page title is h1
      if (view.kind === 'post') {
        const [title] = await site.typographyOf('post title');
        expectType(title, DISPLAY, `${where} post title`);
        expect(title.letterSpacing, `${where}: display letter spacing`).toBe('-0.56px');
      } else {
        const [title] = await site.typographyOf('page title');
        expectType(title, H1, `${where} page title`);
      }
      for (const h of await site.typographyOf('section heading')) expectType(h, H2, `${where} section heading`);
      // And post-list title links are IBM Plex Sans, except in the home essays table, where they are Chakra Petch
      // (AC-010-6)
      for (const link of await site.postListTitleLinks()) {
        postListTitles += 1;
        expect(link.fontFamily.replace(/"/g, '').split(',')[0].trim(), `${where}: post-list title`).toBe(
          isHomeView(view) ? 'Chakra Petch' : 'IBM Plex Sans',
        );
      }
      // And kickers and navigation items are label
      for (const kind of ['kicker', 'navigation item'] as const) {
        const items = await site.typographyOf(kind);
        expect(items.length, `${where}: ${kind} present`).toBeGreaterThan(0);
        for (const item of items) {
          expectType(item, LABEL, `${where} ${kind}`);
          expect(item.textTransform, `${where} ${kind}: uppercase`).toBe('uppercase');
          expect(item.letterSpacing, `${where} ${kind}: letter spacing`).toBe('0.96px');
        }
      }
    }
    // And the rendering fixtures show table text as body, h2 headings, labelled code blocks and code
    for (const { lang, slug } of RENDERING_FIXTURES) {
      await site.atViewport(1280);
      await site.systemPrefers(systemFor(theme));
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      const cells = await site.plainTextInTableBody();
      tableCells += cells.length;
      for (const cell of cells) expectType(cell, BODY, `${where} table cell "${cell.text}"`);
      const headings = await site.postSectionHeadings();
      expect(headings.length, `${where}: a section heading is rendered`).toBeGreaterThan(0);
      for (const h of headings) expectType(h, H2, `${where} heading "${h.text}"`);
      const label = await site.codeLabel(0);
      expect(label, `${where}: code label`).not.toBeNull();
      expect(label!.style['font-family'].replace(/"/g, '').split(',')[0].trim(), `${where}: label family`).toBe(
        'IBM Plex Mono',
      );
      expect(label!.style['font-size'], `${where}: label size`).toBe('12px');
      expect(label!.style['line-height'], `${where}: label line height`).toBe('16px');
      expect(label!.style['font-weight'], `${where}: label weight`).toBe('500');
      expect(label!.style['text-transform'], `${where}: label case`).toBe('uppercase');
      const token = await site.codeToken('leadTime');
      // A plain identifier carries the `code` type; keywords are weight 500 (ADR 0002), so they are not checked here.
      expect(token, `${where}: code token`).not.toBeNull();
      expectType(token!, CODE, `${where} code`);
      const [inline] = await site.inlineCodeInFirstParagraph('astro.config.mjs');
      expect(inline, `${where}: inline code`).toBeDefined();
      expectType(inline, CODE, `${where} inline code`);
    }
  }
  expect(tableCells, 'no table body text was found in the rendering fixtures').toBeGreaterThan(0);
  expect(postListTitles, 'no post-list title was found on any view').toBeGreaterThan(0);
});

test('AC-008-4: below 640px the post title is h1 and nothing scrolls sideways', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  expect(postViews.length, 'no published post was found').toBeGreaterThan(0);
  // Given every post view at a viewport 390px wide, in both themes
  for (const theme of THEMES) {
    for (const view of postViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 390);
      const where = `${view.name} in ${theme}`;
      // Then the post title is h1 (Chakra Petch 40px/46px, 600), not display
      const [title] = await site.typographyOf('post title');
      expectType(title, H1, `${where} post title`);
      // And body paragraphs and section headings keep their styles
      for (const p of await site.typographyOf('body paragraph')) expectType(p, BODY, `${where} paragraph`);
      for (const h of await site.typographyOf('section heading')) expectType(h, H2, `${where} heading`);
      // And the page does not scroll horizontally
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
    }
    // And page titles keep h1
    for (const view of EVERY_VIEW.filter((v) => v.kind !== 'post')) {
      await openIn(site, view, theme, 390);
      const [title] = await site.typographyOf('page title');
      expectType(title, H1, `${view.name} in ${theme} page title`);
    }
  }
});

test('AC-008-5: both themes use the v2 colours, navy rather than black in ink', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  let metadataSeen = 0;
  for (const theme of THEMES) {
    // Given every view
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it in the theme
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        // Then the ground, the text and the metadata have the theme's values
        const colours = await site.pageColours();
        expect(colours.background, `${where}: ground`).toBe(p.paper);
        expect(colours.text, `${where}: text`).toBe(p.ink);
        const metadata = await site.metadataColours();
        metadataSeen += metadata.length;
        for (const colour of metadata) expect(colour, `${where}: metadata`).toBe(p.inkMuted);
      }
    }
    // And code blocks sit on --paper-raised with a 1px --rule edge
    for (const { lang, slug } of RENDERING_FIXTURES) {
      await site.atViewport(1280);
      await site.systemPrefers(systemFor(theme));
      await site.visitPost(lang, slug);
      expect(await site.codeBlockCount(), `${slug} in ${theme}: code blocks`).toBeGreaterThan(0);
      const { style } = await site.codeBlock();
      expect(style['background-color'], `${slug} in ${theme}: code background`).toBe(p.paperRaised);
      expect(style['border-top-style'], `${slug} in ${theme}: border style`).toBe('solid');
      expect(style['border-top-width'], `${slug} in ${theme}: border width`).toBe('1px');
      expect(style['border-top-color'], `${slug} in ${theme}: border colour`).toBe(p.rule);
    }
  }
  expect(metadataSeen, 'no metadata was found on any view').toBeGreaterThan(0);
});

// Header checks shared by the browser views and the built English not-found page.
function expectHomeLinkStructure(header: Awaited<ReturnType<Site['siteHeader']>>, expectedHref: string, where: string) {
  expect(header.homeCount, `${where}: home links in the header`).toBe(1);
  expect(header.home, `${where}: home link`).not.toBeNull();
  const home = header.home!;
  expect(home.href, `${where}: home link target`).toBe(expectedHref);
  expect(home.firstLinkInHeader, `${where}: first link in the header`).toBe(true);
  expect(home.insideNavigation, `${where}: not inside the navigation`).toBe(false);
  expect(home.beforeNavigation, `${where}: before the navigation`).toBe(true);
  expect(header.accessibleName, `${where}: accessible name`).toBe('Rodrigo Adones');
  expect(home.unitTag, `${where}: unit tag`).not.toBeNull();
  expect(home.wordmark, `${where}: wordmark`).not.toBeNull();
  expect(home.unitTag!.text, `${where}: unit tag text`).toBe('RA-01');
  expect(home.wordmark!.text, `${where}: wordmark text`).toBe('Rodrigo Adones');
}

test('AC-008-6: the header starts with one home link holding the RA-01 unit tag and the wordmark', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given every view in both themes, at 1280px and at 390px
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        // Then the header has one home link to the page language's home, first in the header, before the navigation
        const header = await site.siteHeader();
        expectHomeLinkStructure(header, homeOf(view), where);
        const { unitTag, wordmark } = header.home!;
        // And inside it, left to right on one line, are the unit tag and the wordmark
        expect(unitTag!.rect.right, `${where}: unit tag left of the wordmark`).toBeLessThanOrEqual(
          wordmark!.rect.left + 0.5,
        );
        expect(
          unitTag!.rect.top < wordmark!.rect.bottom && wordmark!.rect.top < unitTag!.rect.bottom,
          `${where}: one line`,
        ).toBe(true);
        // And the unit tag is `unit` type on navy with on-navy text and square radii
        expectType(unitTag!, { family: 'display', size: '15px', line: '20px', weight: '700' }, `${where} unit tag`);
        expect(unitTag!.letterSpacing, `${where}: unit tag letter spacing`).toBe('0.9px');
        expect(unitTag!.background, `${where}: unit tag fill`).toBe(p.navy);
        expect(unitTag!.color, `${where}: unit tag text`).toBe(p.onNavy);
        expect(unitTag!.radii, `${where}: unit tag radii`).toEqual(['0px', '0px', '0px', '0px']);
        // And the wordmark is Chakra Petch 600 in ink with no text transform
        expect(wordmark!.fontFamily.replace(/"/g, '').split(',')[0].trim(), `${where}: wordmark family`).toBe(
          'Chakra Petch',
        );
        expect(wordmark!.fontWeight, `${where}: wordmark weight`).toBe('600');
        expect(wordmark!.textTransform, `${where}: wordmark transform`).toBe('none');
        expect(wordmark!.color, `${where}: wordmark colour`).toBe(p.ink);
        // And at 390px both lie inside the viewport and the page does not scroll sideways
        if (width === 390) {
          for (const [name, part] of [
            ['unit tag', unitTag!],
            ['wordmark', wordmark!],
          ] as const) {
            expect(part.rect.left, `${where}: ${name} left edge`).toBeGreaterThanOrEqual(0);
            expect(part.rect.right, `${where}: ${name} right edge`).toBeLessThanOrEqual(header.viewportWidth);
          }
          expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
        }
      }
    }
  }
});

test('AC-008-6: the English not-found page has the same header (built file)', async ({ page }) => {
  // Given the built English not-found page, which the preview server cannot serve
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  const site = new Site(page);
  // When its header is read
  // Then it has one home link to /en/, first, before the navigation, named "Rodrigo Adones", with unit tag and wordmark
  expectHomeLinkStructure(await site.siteHeader(), '/en/', 'English not-found page');
  // And it has one kicker tag, one caution stripe and no signature rule
  expect(await site.countOf('kicker-tag'), 'kicker tags').toBe(1);
  expect(await site.countOf('caution-stripe'), 'caution stripes').toBe(1);
  expect(await site.countOf('signature-rule'), 'signature rules').toBe(0);
});

const NOTCH = {
  // Row 1px below the top edge: 10px from the right edge is the fill, 3px from the right edge is behind the tag.
  rowFill: { fromTop: 1, fromRight: 10 },
  rowBehind: { fromTop: 1, fromRight: 3 },
  // Column 1px left of the right edge: 3px below the top is behind the tag, 10px below the top is the fill.
  columnBehind: { fromRight: 2, fromTop: 3 },
  columnFill: { fromRight: 2, fromTop: 10 },
  // 1px inside the other three corners.
  topLeft: { fromLeft: 1, fromTop: 1 },
  bottomLeft: { fromLeft: 1, fromBottom: 2 },
  bottomRight: { fromRight: 2, fromBottom: 2 },
} satisfies Record<string, PixelPoint>;

test('AC-008-7: the unit tag and the kicker tag have a 45 degree top-right chamfer and square other corners', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view in both themes, at 1280px
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      // Then each tag's pixels show the cut top-right corner and the square others
      for (const [name, fill, read] of [
        ['unit tag', p.navy, (pts: PixelPoint[]) => site.unitTagPixels(pts)],
        ['kicker tag', p.signal, (pts: PixelPoint[]) => site.kickerTagPixels(pts)],
      ] as const) {
        const where = `${view.name} in ${theme}: ${name}`;
        const pixels = await read([
          NOTCH.rowFill,
          NOTCH.rowBehind,
          NOTCH.columnBehind,
          NOTCH.columnFill,
          NOTCH.topLeft,
          NOTCH.bottomLeft,
          NOTCH.bottomRight,
        ]);
        expect(pixels, `${where}: the tag exists`).not.toBeNull();
        const [rowFill, rowBehind, columnBehind, columnFill, topLeft, bottomLeft, bottomRight] = pixels!;
        expect(rowFill, `${where}: row 1px down, 10px from the right is the tag`).toBe(fill);
        expect(rowBehind, `${where}: row 1px down, 3px from the right is cut away`).toBe(p.paper);
        expect(columnBehind, `${where}: right column, 3px down is cut away`).toBe(p.paper);
        expect(columnFill, `${where}: right column, 10px down is the tag`).toBe(fill);
        expect(topLeft, `${where}: top-left corner is square`).toBe(fill);
        expect(bottomLeft, `${where}: bottom-left corner is square`).toBe(fill);
        expect(bottomRight, `${where}: bottom-right corner is square`).toBe(fill);
      }
    }
  }
});

test('AC-008-8: the header home link shows the full 2px ink focus outline, unclipped by the chamfer', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view in both themes
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        // When a keyboard user moves focus to the header home link with Tab
        expect(await site.tabToSiteHome(), `${where}: home link reachable by Tab`).toBe(true);
        // Then it shows a solid 2px outline in ink, offset 2px
        const ring = await site.focusRing();
        expect(ring.testId, `${where}: focused element`).toBe('site-home');
        expect(ring.outlineStyle, `${where}: outline style`).toBe('solid');
        expect(ring.outlineWidth, `${where}: outline width`).toBe('2px');
        expect(ring.outlineColor, `${where}: outline colour`).toBe(p.ink);
        expect(ring.outlineOffset, `${where}: outline offset`).toBe('2px');
        // And neither the link nor any ancestor is clipped
        for (const node of await site.clipPathsAroundSiteHome()) {
          expect(node.clipPath, `${where}: clip-path of ${node.name}`).toBe('none');
        }
        // And the outline is drawn in ink at all four corners, the top-right one included
        const corners = await site.focusOutlineCorners();
        expect(corners, `${where}: outline corners`).toEqual({
          topLeft: p.ink,
          topRight: p.ink,
          bottomLeft: p.ink,
          bottomRight: p.ink,
        });
      }
    }
  }
});

test('AC-008-9: every header has one kicker tag, with the kicker, directly above the title', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  let wrappedTagsSeen = 0;
  // Given every page header and post header, in both languages, both themes and both widths
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        // Then no signature rule exists and exactly one kicker tag appears
        expect(await site.countOf('signature-rule'), `${where}: signature rules`).toBe(0);
        const tags = await site.kickerTags();
        expect(tags.length, `${where}: kicker tags`).toBe(1);
        const [tag] = tags;
        // And its kicker reads as before the migration
        const post = view.kind === 'post' ? postAtPath(view.path!) : undefined;
        if (view.kind === 'post') expect(post, `${where}: post in the catalogue`).toBeDefined();
        const expectedText = post
          ? expectedKicker(post)
          : isHomeView(view)
            ? HOME_KICKERS[view.lang]
            : 'RODRIGOADONES.COM';
        expect(tag.kickerText, `${where}: kicker`).toBe(expectedText);
        // And the tag is signal, with on-signal label text
        expect(tag.background, `${where}: tag fill`).toBe(p.signal);
        expect(tag.kickerColor, `${where}: kicker colour`).toBe(p.onSignal);
        expect(tag.kickerFontFamily!.replace(/"/g, '').split(',')[0].trim(), `${where}: kicker family`).toBe(
          'IBM Plex Mono',
        );
        expect(tag.kickerFontSize, `${where}: kicker size`).toBe('12px');
        expect(tag.kickerLineHeight, `${where}: kicker line height`).toBe('16px');
        expect(tag.kickerFontWeight, `${where}: kicker weight`).toBe('500');
        expect(tag.kickerTextTransform, `${where}: kicker case`).toBe('uppercase');
        expect(tag.kickerLetterSpacing, `${where}: kicker letter spacing`).toBe('0.96px');
        // And on the long-tag fixture at 390px the kicker really wraps (two lines at least), so the width rule below
        // is checked against a wrapped tag
        if (width === 390 && view.path?.includes('fixture-long-tag')) {
          expect(tag.height, `${where}: the kicker wraps`).toBeGreaterThanOrEqual(2 * 16);
          wrappedTagsSeen += 1;
        }
        // And the tag is narrower than the text column and lines up with the title's left edge
        expect((await site.textColumn()).width, `${where}: column`).toBeGreaterThan(tag.width);
        const stack = await site.headerStack();
        expect(stack, where).not.toBeNull();
        expect(stack!.kickerInsideTag, `${where}: kicker inside the tag`).toBe(true);
        expect(stack!.tagLeft, `${where}: tag left edge`).toBeCloseTo(stack!.titleLeft, 0);
        // And the title is the element directly after the kicker tag, 4px below it
        expect(stack!.titleFollowsKickerTag, `${where}: title follows the kicker tag`).toBe(true);
        expect(stack!.gapKickerTagToTitle, `${where}: gap`).toBeCloseTo(4, 0);
      }
    }
  }
  expect(wrappedTagsSeen, 'a long-tag fixture was checked at 390px in each theme and language').toBe(4);
});

test('AC-008-10: the kicker tag is the only red element, at rest, with the toggle focused and over a nav link', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view in both themes, at both widths
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        const where = `${view.name} in ${theme} at ${width}px`;
        await openIn(site, view, theme, width);
        // Then, leaving out running-text links, exactly one element is signal, and it is the kicker tag
        expect(await site.elementsUsingSignal(theme), `${where}: at rest`).toEqual(['kicker-tag']);
        expect(await site.tabToThemeToggle(), `${where}: toggle reachable`).toBe(true);
        expect(await site.elementsUsingSignal(theme), `${where}: toggle focused`).toEqual(['kicker-tag']);
        await site.pointerOverNavigationLink();
        expect(await site.elementsUsingSignal(theme), `${where}: pointer on navigation`).toEqual(['kicker-tag']);
        // And no standalone link is signal
        const standalone = [
          ...(await site.navigationLinks()),
          ...(await site.postListTitleLinks()),
          ...(await site.homeBlogLink()),
        ];
        for (const link of standalone) expect(link.color, `${where}: ${link.href}`).not.toBe(p.signal);
        const home = (await site.siteHeader()).home;
        expect(home, `${where}: header home link`).not.toBeNull();
        expect(home!.color, `${where}: header home link colour`).not.toBe(p.signal);
      }
    }
  }
});

test('AC-008-11: one caution stripe ends every page, hidden from assistive technology and the same in both themes', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  const seen = new Map<string, { background: string; crop: Buffer }>();
  // Given every view in both themes, at 1280px and at 390px
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it and scrolls to the bottom
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        const { count, stripe } = await site.cautionStripe();
        // Then exactly one stripe is rendered, and it is the last rendered element
        expect(count, `${where}: caution stripes`).toBe(1);
        expect(stripe, `${where}: the stripe is rendered`).not.toBeNull();
        const s = stripe!;
        expect(s.bottomOfDocument, `${where}: bottom edge at the bottom of the document`).toBeCloseTo(
          s.documentHeight,
          0,
        );
        expect(s.lowestOtherContent, `${where}: no content below it`).toBeLessThanOrEqual(s.bottomOfDocument + 0.5);
        expect(s.renderedAfter, `${where}: rendered elements after it`).toEqual([]);
        // And it is --stripe-pitch (14px) tall, from the left edge, as wide as the viewport
        expect(s.height, `${where}: height`).toBeCloseTo(14, 0);
        expect(s.left, `${where}: left edge`).toBeCloseTo(0, 0);
        expect(s.width, `${where}: width`).toBeCloseTo(s.viewportWidth, 0);
        // And it is hidden from assistive technology and holds no text
        expect(s.ariaHidden, `${where}: aria-hidden`).toBe('true');
        expect(s.text, `${where}: text`).toBe('');
        expect(s.focusableInside, `${where}: focusable content`).toBe(0);
        // And its background is one url() on the site's own origin that answers 200 with an SVG
        const image = await site.cautionStripeImage();
        expect(image.urls.length, `${where}: background urls`).toBe(1);
        expect(image.background, `${where}: no gradient`).not.toContain('gradient');
        expect(image.urls[0].startsWith('/') || image.urls[0].startsWith(`${site.ownOrigin()}/`), where).toBe(true);
        expect(image.status, `${where}: image status`).toBe(200);
        expect(image.contentType, `${where}: image type`).toContain('image/svg+xml');
        // And the caution yellow is used by no element in any colour property
        expect(await site.elementsUsingColour(p.caution), `${where}: elements using caution`).toEqual([]);
        // And both bands show in its interior: caution yellow and the dark band, as 45 degree stripes that repeat
        // every --stripe-pitch (a solid dark band, or vertical stripes, would fail)
        const pitch = pixelToken('--stripe-pitch');
        const rowTop = 3;
        const rowBottom = 9;
        const shift = rowBottom - rowTop;
        const columns = 3 * pitch;
        const [upper, lower] = (await site.cautionStripeRows([rowTop, rowBottom], columns)).map((row) =>
          row.map((c) => (c === p.caution ? 'caution' : c === STRIPE_DARK ? 'dark' : 'other')),
        );
        for (const [name, row] of [
          ['upper', upper],
          ['lower', lower],
        ] as const) {
          expect(row, `${where}: ${name} row shows the caution band`).toContain('caution');
          expect(row, `${where}: ${name} row shows the dark band`).toContain('dark');
          // The pattern repeats every pitch along the row
          const comparable = row
            .slice(0, columns - pitch)
            .filter((c, x) => c !== 'other' && row[x + pitch] !== 'other');
          expect(comparable.length, `${where}: ${name} row, repeat samples`).toBeGreaterThan(pitch);
          row.slice(0, columns - pitch).forEach((c, x) => {
            if (c !== 'other' && row[x + pitch] !== 'other') {
              expect(row[x + pitch], `${where}: ${name} row repeats after ${pitch}px at x=${x}`).toBe(c);
            }
          });
        }
        // The lower row is the upper row slid sideways by the height between them (a 45 degree diagonal), in one
        // direction only, and the two rows differ (so the stripes are not vertical)
        const slid = (offset: number) => {
          let compared = 0;
          let same = 0;
          upper.forEach((c, x) => {
            const other = lower[x + offset];
            if (c === 'other' || other === undefined || other === 'other') return;
            compared += 1;
            if (c === other) same += 1;
          });
          return { compared, same };
        };
        const towardsRight = slid(shift);
        const towardsLeft = slid(-shift);
        const diagonal = [towardsRight, towardsLeft].filter((d) => d.compared > pitch && d.same === d.compared);
        expect(
          diagonal.length,
          `${where}: stripes run at 45 degrees (right ${JSON.stringify(towardsRight)}, left ${JSON.stringify(towardsLeft)})`,
        ).toBe(1);
        expect(slid(0).same, `${where}: stripes are not vertical`).toBeLessThan(slid(0).compared);
        // And it looks the same in both themes
        const key = `${view.name} at ${width}px`;
        const crop = await site.cautionStripeCrop();
        const earlier = seen.get(key);
        if (earlier) {
          expect(image.background, `${key}: background image is identical in both themes`).toBe(earlier.background);
          expect(crop.equals(earlier.crop), `${key}: the stripe crop is pixel-identical in both themes`).toBe(true);
        } else {
          seen.set(key, { background: image.background, crop });
        }
      }
    }
  }
  expect(seen.size, 'the stripe was compared across themes').toBeGreaterThan(0);
});

test('AC-008-12: no rounded corner, shadow, gradient, banned font or background image but the stripe', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view in both themes
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const width of WIDTHS) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        // Then every corner is square (code blocks included; the numbered circle of a service piece is the one
        // allowed full radius, README Numbered parts, pinned by AC-010-9), nothing has a shadow, a gradient or a
        // banned family
        expect(await site.designViolations(), where).toEqual({
          shadows: [],
          gradients: [],
          radii: [],
          bannedFonts: [],
        });
        // And the only background image is the caution stripe
        expect(await site.backgroundImageCensus(), `${where}: background images`).toEqual(['caution-stripe']);
      }
    }
    // And each code block keeps its raised background, 1px rule border, 16px padding and label, with square corners
    for (const { lang, slug } of RENDERING_FIXTURES) {
      await site.atViewport(1280);
      await site.systemPrefers(systemFor(theme));
      await site.visitPost(lang, slug);
      const count = await site.codeBlockCount();
      expect(count, `${slug} in ${theme}: code blocks`).toBeGreaterThan(0);
      for (let i = 0; i < count; i += 1) {
        const where = `${slug} in ${theme} #${i}`;
        const { style } = await site.codeBlock(i);
        expect(style['background-color'], `${where}: background`).toBe(p.paperRaised);
        expect(style['border-top-style'], `${where}: border style`).toBe('solid');
        expect(style['border-top-color'], `${where}: border colour`).toBe(p.rule);
        for (const side of ['top', 'right', 'bottom', 'left']) {
          expect(style[`border-${side}-width`], `${where}: border ${side}`).toBe('1px');
          expect(style[`padding-${side}`], `${where}: padding ${side}`).toBe('16px');
        }
        for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
          expect(style[`border-${corner}-radius`], `${where}: ${corner} radius`).toBe('0px');
        }
      }
      expect(await site.codeLabel(0), `${slug} in ${theme}: the first block keeps its label`).not.toBeNull();
    }
  }
});

test('AC-008-13: the theme mechanism and the toggle work as before, with the v2 palettes', async ({
  page,
  browser,
  baseURL,
}) => {
  test.slow();
  const site = new Site(page);
  const ink = pinnedPalette('ink');
  const paper = pinnedPalette('paper');
  // Given no theme choice is stored and the system is set to light
  await site.systemPrefers('light');
  await site.visitHome('es');
  expect(await site.pageColours(), 'light system: paper ground and text').toEqual({
    background: paper.paper,
    text: paper.ink,
  });
  // When a visitor activates the theme toggle
  await site.activateThemeToggle('click');
  // Then the page shows the ink theme with the navy ground and light text
  expect(await site.pageColours(), 'after the toggle').toEqual({ background: ink.paper, text: ink.ink });
  expect(await site.themeAttribute(), 'data-theme').toBe('ink');
  expect((await site.themeToggle()).pressed, 'aria-pressed').toBe('true');
  expect(await site.storedTheme(), 'stored theme').toBe('ink');
  // And after a reload, and on /en/, the page is still in the ink theme
  await site.reload();
  expect(await site.pageColours(), 'after reload').toEqual({ background: ink.paper, text: ink.ink });
  await site.visitHome('en');
  expect(await site.pageColours(), 'on /en/').toEqual({ background: ink.paper, text: ink.ink });

  // And a device that stored a choice opens in it, with the v2 colours, from before the body exists
  for (const [stored, system] of [
    ['paper', 'dark'],
    ['ink', 'light'],
  ] as const) {
    const visitor = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
    try {
      const p = stored === 'ink' ? ink : paper;
      await visitor.rememberTheme(stored);
      await visitor.systemPrefers(system);
      await visitor.watchThemeWhileLoading();
      await visitor.visitHome('es');
      expect(await visitor.themeAttributeWhenBodyAppeared(), `stored ${stored}, system ${system}`).toBe(stored);
      expect(await visitor.pageColours(), `stored ${stored}, system ${system}: colours`).toEqual({
        background: p.paper,
        text: p.ink,
      });
    } finally {
      await visitor.leave();
    }
  }

  // And with JavaScript disabled the page follows the system and the toggle is not shown
  for (const [system, p] of [
    ['dark', ink],
    ['light', paper],
  ] as const) {
    const visitor = await Site.freshVisitor(browser, baseURL!, { javaScript: false });
    try {
      await visitor.systemPrefers(system);
      await visitor.visitHome('es');
      expect(await visitor.pageColours(), `no script, system ${system}`).toEqual({ background: p.paper, text: p.ink });
      expect((await visitor.themeToggle()).visible, `no script, system ${system}: toggle`).toBe(false);
    } finally {
      await visitor.leave();
    }
  }

  // And the toggle keeps its F-005 look and position: the last item of the navigation, the words, a square ink track
  for (const theme of THEMES) {
    const p = pinnedPalette(theme);
    for (const view of [EVERY_VIEW[0], EVERY_VIEW.find((v) => v.lang === 'en')!]) {
      await site.forgetTheme();
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const placement = await site.themeTogglePlacement();
      expect(placement.togglesInNavigation, `${where}: toggles in the navigation`).toBe(1);
      expect(placement.lastItem, `${where}: last item of the navigation`).toBe(true);
      const look = await site.themeToggleLook();
      expect(look, `${where}: toggle`).not.toBeNull();
      expect(look!.light?.text.trim(), `${where}: word for light`).toBe(view.lang === 'es' ? 'CLARO' : 'LIGHT');
      expect(look!.dark?.text.trim(), `${where}: word for dark`).toBe(view.lang === 'es' ? 'OSCURO' : 'DARK');
      expect(look!.track, `${where}: track`).not.toBeNull();
      for (const border of look!.track!.borders) {
        expect(border.width, `${where}: track ${border.side} width`).toBe('1px');
        expect(border.color, `${where}: track ${border.side} colour`).toBe(p.ink);
      }
      expect(look!.track!.radii, `${where}: track corners`).toEqual(['0px', '0px', '0px', '0px']);
      expect(look!.knob?.background, `${where}: knob fill`).toBe(p.ink);
      const audit = await site.themeToggleAudit(theme);
      expect(audit, `${where}: toggle audit`).not.toBeNull();
      for (const el of audit!.elements) expect(el.signalProperties, `${where}: ${el.name} uses signal`).toEqual([]);
    }
  }
});
