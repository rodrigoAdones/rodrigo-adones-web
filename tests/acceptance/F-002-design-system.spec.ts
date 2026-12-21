import { expect, test } from '@playwright/test';
import {
  RENDERING_FIXTURE_KICKERS,
  RENDERING_FIXTURES,
  expectMinimum,
  expectedKicker,
  publishedPosts,
} from './dsl/content';
import { BuiltSite } from './dsl/built-site';
import { EVERY_VIEW, HOME_KICKERS, Site, isHomeView, palette, type Theme, type View } from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');
const FIXTURE_POSTS = RENDERING_FIXTURES;

const pageViews = EVERY_VIEW.filter((v) => v.kind === 'page');
const postViews = EVERY_VIEW.filter((v) => v.kind === 'post');

function expectType(
  actual: { fontFamily: string; fontSize: string; lineHeight: string; fontWeight: string },
  expected: { family: 'display' | 'sans' | 'mono'; size: string; line: string; weight: string },
  where: string,
) {
  const family = { display: 'Chakra Petch', sans: 'IBM Plex Sans', mono: 'IBM Plex Mono' }[expected.family];
  expect(actual.fontFamily, `${where}: family`).toContain(family);
  expect(actual.fontFamily.replace(/"/g, '').startsWith(family), `${where}: ${family} comes first`).toBe(true);
  expect(actual.fontSize, `${where}: size`).toBe(expected.size);
  expect(actual.lineHeight, `${where}: line height`).toBe(expected.line);
  expect(actual.fontWeight, `${where}: weight`).toBe(expected.weight);
}

async function openIn(site: Site, view: View, theme: Theme) {
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

test('AC-002-1: text uses the design system type styles, and post titles shrink below 640px', async ({ page }) => {
  const site = new Site(page);
  // Given any view, including every published post, at a viewport 640px wide or wider
  expect(postViews.length, 'no published post was found').toBeGreaterThan(0);
  for (const width of [1280, 640]) {
    await site.atViewport(width);
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await site.visitView(view);
      const where = `${view.name} at ${width}px`;
      // Then body paragraphs use body, titles use display or h1, headings use h2, kickers and navigation use label
      for (const p of await site.typographyOf('body paragraph')) {
        expectType(p, { family: 'sans', size: '18px', line: '29px', weight: '400' }, `${where} paragraph`);
      }
      if (view.kind === 'post') {
        const [title] = await site.typographyOf('post title');
        expectType(title, { family: 'display', size: '56px', line: '60px', weight: '600' }, `${where} post title`);
        expect(title.letterSpacing, `${where}: display letter spacing`).toBe('-0.56px');
      } else {
        const [title] = await site.typographyOf('page title');
        expectType(title, { family: 'display', size: '40px', line: '46px', weight: '600' }, `${where} page title`);
      }
      for (const h of await site.typographyOf('section heading')) {
        expectType(h, { family: 'display', size: '28px', line: '34px', weight: '600' }, `${where} section heading`);
      }
      for (const kind of ['kicker', 'navigation item'] as const) {
        const items = await site.typographyOf(kind);
        expect(items.length, `${where}: ${kind} present`).toBeGreaterThan(0);
        for (const item of items) {
          expectType(item, { family: 'mono', size: '12px', line: '16px', weight: '500' }, `${where} ${kind}`);
          expect(item.textTransform, `${where} ${kind}: uppercase`).toBe('uppercase');
          expect(item.letterSpacing, `${where} ${kind}: letter spacing`).toBe('0.96px');
        }
      }
    }
  }
  // And body paragraphs exist where the plan expects them
  await site.visitPost('es', 'fixture-rendering');
  expect((await site.typographyOf('body paragraph')).length).toBeGreaterThan(0);
  await site.visitMissingPage();
  expect((await site.typographyOf('body paragraph')).length).toBeGreaterThan(0);

  // And each fixture post has at least one rendered section heading, in both themes
  for (const theme of THEMES) {
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      await site.visitPost(lang, slug);
      const headings = await site.postSectionHeadings();
      expect(headings.length, `${slug} in ${theme}: a section heading is rendered`).toBeGreaterThan(0);
      for (const h of headings) {
        expectType(
          h,
          { family: 'display', size: '28px', line: '34px', weight: '600' },
          `${slug} in ${theme} ${h.text}`,
        );
      }
    }
  }

  // And below 640px the post title uses h1 instead of display
  for (const width of [639, 375]) {
    await site.atViewport(width);
    for (const view of postViews) {
      await site.visitView(view);
      const [title] = await site.typographyOf('post title');
      expectType(title, { family: 'display', size: '40px', line: '46px', weight: '600' }, `${view.name} at ${width}px`);
      expect(title.letterSpacing, `${view.name} at ${width}px: h1 letter spacing`).toBe('normal');
    }
  }
});

test('AC-002-2: the paper theme uses the paper ground, ink text and ink-muted metadata', async ({ page }) => {
  const site = new Site(page);
  const p = palette('paper');
  let metadataSeen = 0;
  // Given the paper theme is active
  for (const view of EVERY_VIEW) {
    // When a visitor opens any view
    await openIn(site, view, 'paper');
    // Then background, text and metadata have the paper values
    const colours = await site.pageColours();
    expect(colours.background, view.name).toBe(p.paper);
    expect(colours.text, view.name).toBe(p.ink);
    // Metadata is the kicker outside the kicker tag (none now) and the post-list dates
    const metadata = await site.metadataColours();
    metadataSeen += metadata.length;
    for (const colour of metadata) expect(colour, `${view.name}: metadata`).toBe(p.inkMuted);
  }
  expect(metadataSeen, 'metadata is present on some view').toBeGreaterThan(0);
});

test('AC-002-3: the ink theme uses the ink ground, light text, ink-muted metadata and its own signal red', async ({
  page,
}) => {
  const site = new Site(page);
  const p = palette('ink');
  let metadataSeen = 0;
  // Given the ink theme is active
  for (const view of EVERY_VIEW) {
    // When a visitor opens any view
    await openIn(site, view, 'ink');
    // Then background, text, metadata and the kicker tag have the ink values
    const colours = await site.pageColours();
    expect(colours.background, view.name).toBe(p.paper);
    expect(colours.text, view.name).toBe(p.ink);
    const metadata = await site.metadataColours();
    metadataSeen += metadata.length;
    for (const colour of metadata) expect(colour, `${view.name}: metadata`).toBe(p.inkMuted);
    const tags = await site.kickerTags();
    expect(tags.length, `${view.name}: kicker tag`).toBe(1);
    expect(tags[0].background, view.name).toBe(p.signal);
  }
  expect(metadataSeen, 'metadata is present on some view').toBeGreaterThan(0);
});

test('AC-002-4: one left-aligned text column, at most 680px (1240px on home), with margins that narrow with the screen', async ({
  page,
}) => {
  const site = new Site(page);
  // Given a viewport 1280px wide, then 800px, then 375px
  for (const [width, margin] of [
    [1280, 64],
    [800, 32],
    [375, 16],
  ] as const) {
    await site.atViewport(width);
    for (const view of EVERY_VIEW) {
      // When a visitor opens any view
      await site.visitView(view);
      const where = `${view.name} at ${width}px`;
      // Then the column is at most 680px (1240px on the home views, F-010), starts at the margin, lines up with the
      // header, and nothing scrolls sideways
      const column = await site.textColumn();
      expect(column.width, `${where}: width`).toBeLessThanOrEqual(isHomeView(view) ? 1240 : 680);
      expect(column.left, `${where}: left edge`).toBeCloseTo(margin, 0);
      // at 375px the column fills the width, so its right edge is one margin from the viewport edge too
      if (width === 375) expect(column.right, `${where}: right edge`).toBeCloseTo(width - margin, 0);
      expect(['left', 'start'], `${where}: alignment`).toContain(column.textAlign);
      expect(await site.headerLeftEdge(), `${where}: header edge`).toBeCloseTo(column.left, 0);
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
    }
  }
});

test('AC-002-5: with no stored choice the page follows the system and leaves data-theme unset', async ({ page }) => {
  const site = new Site(page);
  // Given no theme choice is stored
  for (const [system, expected] of [
    ['dark', 'ink'],
    ['light', 'paper'],
    ['no-preference', 'paper'],
  ] as const) {
    for (const view of EVERY_VIEW) {
      // When a visitor opens any page with the system set to dark, light, or without preference
      await site.systemPrefers(system);
      await site.visitView(view);
      // Then the matching theme shows and html has no data-theme
      expect(await site.activeTheme(), `${view.name} with ${system}`).toBe(expected);
      expect(await site.themeAttribute(), `${view.name} with ${system}: data-theme`).toBeNull();
    }
  }
});

test('AC-002-6: with no stored choice the page switches live when the system preference changes', async ({ page }) => {
  const site = new Site(page);
  // Given no choice is stored and a page is open in paper with the system set to light
  await site.systemPrefers('light');
  await site.visitHome('es');
  expect(await site.activeTheme()).toBe('paper');
  expect((await site.themeToggle()).pressed).toBe('false');
  // When the system preference changes to dark
  await site.systemPrefers('dark');
  // Then the page switches to ink without a reload, and the toggle reports pressed
  await expect.poll(() => site.activeTheme()).toBe('ink');
  await expect.poll(async () => (await site.themeToggle()).pressed).toBe('true');
  // And it follows back when the system goes light again
  await site.systemPrefers('light');
  await expect.poll(() => site.activeTheme()).toBe('paper');
  await expect.poll(async () => (await site.themeToggle()).pressed).toBe('false');
});

test('AC-002-7: activating the toggle switches the theme and the choice is remembered on the device', async ({
  page,
  browser,
  baseURL,
}) => {
  const site = new Site(page);
  // Given the system is set to light and no theme choice is stored
  await site.systemPrefers('light');
  await site.visitHome('es');
  // When the visitor activates the theme toggle on the home page
  await site.activateThemeToggle('click');
  // Then the page switches to ink, and stays ink after a reload
  expect(await site.activeTheme()).toBe('ink');
  expect(await site.storedTheme()).toBe('ink');
  await site.reload();
  expect(await site.activeTheme()).toBe('ink');
  // And other pages, in both languages, open in ink
  await site.visitListedPost('en');
  expect(await site.activeTheme()).toBe('ink');
  await site.visitAbout('es');
  expect(await site.activeTheme()).toBe('ink');

  // And in the opposite direction, with the system set to dark, the toggle gives paper
  const opposite = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
  try {
    await opposite.systemPrefers('dark');
    await opposite.visitHome('es');
    expect(await opposite.activeTheme()).toBe('ink');
    await opposite.activateThemeToggle('click');
    expect(await opposite.activeTheme()).toBe('paper');
    expect(await opposite.storedTheme()).toBe('paper');
    await opposite.reload();
    expect(await opposite.activeTheme()).toBe('paper');
  } finally {
    await opposite.leave();
  }
});

test('AC-002-8: a stored choice wins over later changes of the system preference', async ({ browser, baseURL }) => {
  // Given the visitor chose ink with the toggle while the system was light
  const first = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
  try {
    await first.systemPrefers('light');
    await first.visitHome('es');
    await first.activateThemeToggle('click');
    expect(await first.activeTheme()).toBe('ink');
    // When the system preference changes to dark, then back to light, and the page is reloaded
    await first.systemPrefers('dark');
    await first.systemPrefers('light');
    await first.reload();
    // Then the page stays in ink
    expect(await first.activeTheme()).toBe('ink');
  } finally {
    await first.leave();
  }

  // And given the visitor chose paper while the system was dark, the page stays in paper after a reload
  const second = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
  try {
    await second.systemPrefers('dark');
    await second.visitHome('es');
    await second.activateThemeToggle('click');
    expect(await second.activeTheme()).toBe('paper');
    await second.reload();
    expect(await second.activeTheme()).toBe('paper');
  } finally {
    await second.leave();
  }
});

test('AC-002-9: the resolved theme is in place before the body exists, with no script switching it later', async ({
  browser,
  baseURL,
}) => {
  // Given a stored choice that differs from the system
  for (const [stored, system] of [
    ['ink', 'light'],
    ['paper', 'dark'],
  ] as const) {
    const site = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
    try {
      await site.rememberTheme(stored);
      await site.systemPrefers(system);
      await site.watchThemeWhileLoading();
      // When a visitor opens a post
      await site.visitListedPost('es');
      // Then data-theme already carries the stored value when body first exists
      expect(await site.themeAttributeWhenBodyAppeared(), `stored ${stored}, system ${system}`).toBe(stored);
      // and the whole history is one assignment, from no attribute to the stored value: no flash to the other theme
      expect(await site.themeAttributeMutations(), `stored ${stored}: mutation history`).toEqual([
        { oldValue: null, value: stored },
      ]);
      expect(await site.activeTheme()).toBe(stored);
    } finally {
      await site.leave();
    }
  }

  // And given no stored choice with the system set to dark, data-theme is never set during the load
  const site = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
  try {
    await site.systemPrefers('dark');
    await site.watchThemeWhileLoading();
    await site.visitListedPost('es');
    expect(await site.themeAttributeWhenBodyAppeared()).toBeNull();
    // every mutation of data-theme is recorded with its old value, and there are none, not even a transient one
    expect(await site.themeAttributeMutations()).toEqual([]);
    expect(await site.activeTheme()).toBe('ink');
  } finally {
    await site.leave();
  }
});

test('AC-002-10: the theme toggle is a named, keyboard-operable button that reports its pressed state', async ({
  page,
}) => {
  const site = new Site(page);
  // Given any page in Spanish and in English
  for (const view of EVERY_VIEW) {
    for (const theme of THEMES) {
      await openIn(site, view, theme);
      // When a keyboard user moves through the page with Tab
      expect(await site.tabToThemeToggle(), `${view.name}: toggle reachable by Tab`).toBe(true);
      // Then the toggle has focus with a solid 2px ink outline offset 2px
      const ring = await site.focusRing();
      expect(ring.outlineStyle, view.name).toBe('solid');
      expect(ring.outlineWidth, view.name).toBe('2px');
      expect(ring.outlineColor, view.name).toBe(palette(theme).ink);
      expect(ring.outlineOffset, view.name).toBe('2px');
      // And it is a button with the name in the page language
      const toggle = await site.themeToggle();
      expect(toggle.visible, view.name).toBe(true);
      expect(toggle.role, view.name).toBe('button');
      expect(toggle.name, view.name).toBe(view.lang === 'es' ? 'Tema oscuro' : 'Dark theme');
      // And it reports pressed while ink is active, including on first load from the system
      expect(toggle.pressed, `${view.name} in ${theme}`).toBe(theme === 'ink' ? 'true' : 'false');
    }
  }

  // And Enter and Space both activate it
  for (const lang of ['es', 'en'] as const) {
    await site.systemPrefers('light');
    await site.visitHome(lang);
    expect(await site.tabToThemeToggle()).toBe(true);
    await site.activateThemeToggle('Enter');
    expect(await site.activeTheme(), `${lang}: Enter`).toBe('ink');
    expect((await site.themeToggle()).pressed).toBe('true');
    await site.activateThemeToggle('Space');
    expect(await site.activeTheme(), `${lang}: Space`).toBe('paper');
    expect((await site.themeToggle()).pressed).toBe('false');
  }
});

test('AC-002-11: when device storage is refused the toggle still works on the page and nothing is remembered', async ({
  browser,
  baseURL,
}) => {
  // Given the browser refuses access to localStorage, as a throwing property and as throwing methods
  for (const how of ['property', 'methods'] as const) {
    const site = await Site.freshVisitor(browser, baseURL!, { javaScript: true });
    try {
      await site.deviceStorageRefused(how);
      // When a visitor opens the home page with the system set to light and activates the toggle
      await site.systemPrefers('light');
      await site.visitHome('es');
      expect(await site.activeTheme(), `${how}: first load`).toBe('paper');
      await site.activateThemeToggle('click');
      // Then the page switches to ink, the toggle reports pressed, and the console stays clean
      expect(await site.activeTheme(), how).toBe('ink');
      expect((await site.themeToggle()).pressed, how).toBe('true');
      expect(site.consoleErrors(), how).toEqual([]);
      // And after a reload the page follows the system again
      await site.reload();
      expect(await site.activeTheme(), `${how}: after reload`).toBe('paper');
      expect(site.consoleErrors(), `${how}: after reload`).toEqual([]);
    } finally {
      await site.leave();
    }
  }
});

test('AC-002-12: every header has one kicker tag directly above the title', async ({ page }) => {
  const site = new Site(page);
  // Given each page header and each post header, in both languages and both themes
  for (const theme of THEMES) {
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme);
      const where = `${view.name} in ${theme}`;
      // Then exactly one kicker tag appears, signal-coloured
      const tags = await site.kickerTags();
      expect(tags.length, where).toBe(1);
      expect(tags[0].background, `${where}: colour`).toBe(palette(theme).signal);
      // And it sits directly above the title with 4px between kicker tag and title
      const stack = await site.headerStack();
      expect(stack, where).not.toBeNull();
      expect(stack!.titleFollowsKickerTag, `${where}: title follows kicker tag`).toBe(true);
      expect(stack!.kickerInsideTag, `${where}: kicker inside the tag`).toBe(true);
      expect(stack!.gapKickerTagToTitle, `${where}: gap`).toBeCloseTo(4, 0);
    }
  }
});

test('AC-002-13: kickers read the site name on pages other than home and the date and pillar on posts', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the published site / When a visitor opens a page header and a post header
  for (const view of [...pageViews, EVERY_VIEW.find((v) => v.kind === 'not-found')!]) {
    await site.visitView(view);
    // Then page kickers read the domain, except on home, which reads its pillars (AC-009-1)
    expect(await site.kickerText(), view.name).toBe(isHomeView(view) ? HOME_KICKERS[view.lang] : 'RODRIGOADONES.COM');
    // And no page other than home shows a lede (AC-009-3 covers home's)
    if (!isHomeView(view)) expect(await site.ledeText(), `${view.name}: lede`).toBeNull();
  }
  // And the content has posts with a first tag and posts with no tags, so both parts of the rule are checked
  expectMinimum('m6');
  expectMinimum('m7');
  // And every published post's kicker is its date in UTC in the page language, then the first tag when not blank
  for (const post of publishedPosts()) {
    expect(await site.visitPost(post.lang, post.slug), `${post.path} answers`).toBe(200);
    expect(await site.kickerText(), post.path).toBe(expectedKicker(post));
    expect(await site.ledeText(), `${post.path}: lede`).toBeNull();
  }
  // And the rendering fixtures read exactly the pinned strings
  for (const { lang, slug } of RENDERING_FIXTURES) {
    await site.visitPost(lang, slug);
    expect(await site.kickerText(), `${slug} (${lang})`).toBe(RENDERING_FIXTURE_KICKERS[lang]);
  }
  // And the English not-found page, read from the built file, keeps the domain kicker and has no lede
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  // (the built file is read without its styles, so the uppercase of the label style is not applied)
  expect((await built.kicker()).toUpperCase(), 'English not-found kicker').toBe('RODRIGOADONES.COM');
  expect(await site.ledeText(), 'English not-found lede').toBeNull();
});

test('AC-002-14: code blocks follow the design system code style with a language label', async ({ page }) => {
  const site = new Site(page);
  // Given the fixture code block in both fixture posts, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      const commentText = lang === 'es' ? '// Tiempo de entrega en días' : '// Lead time in days';
      const stringText = lang === 'es' ? "'días'" : "'days'";
      // When a visitor opens the post
      expect(await site.codeBlockCount(), `${where}: three code blocks`).toBe(3);
      // Then the block is raised paper with a hairline rule edge, square corners, 16px padding and code type
      const { style, left, right } = await site.codeBlock();
      expect(style['background-color'], `${where}: background`).toBe(p.paperRaised);
      for (const side of ['top', 'right', 'bottom', 'left']) {
        expect(style[`border-${side}-width`], `${where}: border ${side}`).toBe('1px');
        expect(style[`padding-${side}`], `${where}: padding ${side}`).toBe('16px');
      }
      expect(style['border-top-style'], `${where}: border style`).toBe('solid');
      expect(style['border-top-color'], `${where}: border colour`).toBe(p.rule);
      for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
        expect(style[`border-${corner}-radius`], `${where}: ${corner} radius`).toBe('0px');
      }
      // And every rendered token (const, comment, string) is IBM Plex Mono 15px/24px, not just the wrapper
      const comment = await site.codeToken(commentText);
      const stringToken = (await site.codeToken(stringText)) ?? (await site.codeToken(stringText.slice(1, -1)));
      const keyword = await site.codeToken('const');
      for (const [name, token] of [
        ['const', keyword],
        ['comment', comment],
        ['string', stringToken],
      ] as const) {
        expect(token, `${where}: ${name} token`).not.toBeNull();
        expect(token!.fontFamily.replace(/"/g, '').startsWith('IBM Plex Mono'), `${where}: ${name} font`).toBe(true);
        expect(token!.fontSize, `${where}: ${name} size`).toBe('15px');
        expect(token!.lineHeight, `${where}: ${name} line height`).toBe('24px');
      }
      // And the syntax is monochrome: const bold ink, identifiers and string regular ink, comment muted italic
      expect(keyword!.color, `${where}: const colour`).toBe(p.ink);
      expect(keyword!.fontWeight, `${where}: const weight`).toBe('500');
      for (const identifier of ['leadTime', 'unit']) {
        const token = await site.codeToken(identifier);
        expect(token, `${where}: ${identifier} token`).not.toBeNull();
        expect(token!.color, `${where}: ${identifier} colour`).toBe(p.ink);
        expect(token!.fontWeight, `${where}: ${identifier} weight`).toBe('400');
      }
      expect(stringToken!.color, `${where}: string colour`).toBe(p.ink);
      expect(stringToken!.fontWeight, `${where}: string weight`).toBe('400');
      expect(comment!.color, `${where}: comment colour`).toBe(p.inkMuted);
      expect(comment!.fontStyle, `${where}: comment style`).toBe('italic');
      const inside = await site.coloursInsideCodeBlock();
      expect([...inside.text].sort(), `${where}: text colours`).toEqual([p.ink, p.inkMuted].sort());
      expect(inside.backgrounds, `${where}: no token backgrounds`).toEqual([]);
      // And a label reading TS sits directly above the block
      const label = await site.codeLabel();
      expect(label, `${where}: label`).not.toBeNull();
      expect(label!.text, `${where}: label text`).toBe('TS');
      expect(label!.directlyAbove, `${where}: label directly above`).toBe(true);
      expect(label!.bottom, `${where}: label above block`).toBeLessThanOrEqual(label!.blockTop);
      // And the block lines up with the paragraphs of the post
      const edges = await site.paragraphEdges();
      expect(left, `${where}: left edge`).toBeCloseTo(edges.left, 0);
      expect(right, `${where}: right edge`).toBeCloseTo(edges.right, 0);
    }
  }
});

test('AC-002-20: plain-text fences are labelled with their name, a fence with no language is not, and all are styled', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the plain-text and no-language fixture blocks in both fixture posts, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When a visitor opens the post
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      expect(await site.codeBlockCount(), `${where}: three code blocks`).toBe(3);
      // Then the plain-text block has a label reading TEXT (Spanish post) or PLAINTEXT (English post), set in label
      const label = await site.codeLabel(1);
      expect(label, `${where}: plain-text label`).not.toBeNull();
      expect(label!.text, `${where}: plain-text label text`).toBe(lang === 'es' ? 'TEXT' : 'PLAINTEXT');
      expect(label!.directlyAbove, `${where}: label directly above`).toBe(true);
      expect(label!.style['font-family'], `${where}: label font`).toContain('IBM Plex Mono');
      expect(label!.style['font-size'], `${where}: label size`).toBe('12px');
      expect(label!.style['line-height'], `${where}: label line height`).toBe('16px');
      expect(label!.style['font-weight'], `${where}: label weight`).toBe('500');
      expect(label!.style['text-transform'], `${where}: label case`).toBe('uppercase');
      // And the block whose fence has no language has no label
      expect(await site.codeLabel(2), `${where}: no label without a language`).toBeNull();
      // And all three kinds of block share the AC-002-14 styling, with the font on the rendered text
      const rendered = [
        [0, 'const'],
        [1, lang === 'es' ? 'tiempo de entrega' : 'lead time'],
        [2, 'pnpm build'],
      ] as const;
      for (const [index, text] of rendered) {
        const { style } = await site.codeBlock(index);
        expect(style['background-color'], `${where} #${index}: background`).toBe(p.paperRaised);
        for (const side of ['top', 'right', 'bottom', 'left']) {
          expect(style[`border-${side}-width`], `${where} #${index}: border ${side}`).toBe('1px');
          expect(style[`padding-${side}`], `${where} #${index}: padding ${side}`).toBe('16px');
        }
        expect(style['border-top-style'], `${where} #${index}: border style`).toBe('solid');
        expect(style['border-top-color'], `${where} #${index}: border colour`).toBe(p.rule);
        for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
          expect(style[`border-${corner}-radius`], `${where} #${index}: ${corner} radius`).toBe('0px');
        }
        const token = await site.codeToken(text, index);
        expect(token, `${where} #${index}: rendered text`).not.toBeNull();
        expect(token!.fontFamily.replace(/"/g, '').startsWith('IBM Plex Mono'), `${where} #${index}: font`).toBe(true);
        expect(token!.fontSize, `${where} #${index}: size`).toBe('15px');
        expect(token!.lineHeight, `${where} #${index}: line height`).toBe('24px');
      }
    }
  }
});

test('AC-002-21: inline code in the post text uses the code type style', async ({ page }) => {
  const site = new Site(page);
  // Given the inline code span astro.config.mjs in the first paragraph of both fixture posts, in both themes
  for (const theme of THEMES) {
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When a visitor opens the post
      await site.visitPost(lang, slug);
      // Then the span is found, in IBM Plex Mono at 15px/24px, weight 400
      const spans = await site.inlineCodeInFirstParagraph('astro.config.mjs');
      expect(spans.length, `${slug} in ${theme}: inline code span found`).toBe(1);
      const [span] = spans;
      expect(span.fontFamily.replace(/"/g, '').startsWith('IBM Plex Mono'), `${slug} in ${theme}: font`).toBe(true);
      expect(span.fontSize, `${slug} in ${theme}: size`).toBe('15px');
      expect(span.lineHeight, `${slug} in ${theme}: line height`).toBe('24px');
      expect(span.fontWeight, `${slug} in ${theme}: weight`).toBe('400');
    }
  }
});

test('AC-002-15: links follow the Links and focus rules of the design system', async ({ page, baseURL }) => {
  test.slow();
  const site = new Site(page);
  // Given any view in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of EVERY_VIEW) {
      await openIn(site, view, theme);
      const where = `${view.name} in ${theme}`;

      // Then running-text links are signal and underlined, turn ink on hover, and stay underlined
      const running = await site.runningTextLinks();
      const hasRunningText =
        view.kind === 'not-found' || FIXTURE_POSTS.some((f) => view.name === `${f.lang}:${f.slug}`);
      if (hasRunningText) expect(running.length, `${where}: running-text links`).toBeGreaterThan(0);
      for (const link of running) {
        expect(link.color, `${where}: running link colour`).toBe(p.signal);
        expect(link.textDecorationLine, `${where}: running link underline`).toContain('underline');
        expect(link.textDecorationThickness, `${where}: running link thickness`).toBe('1px');
        expect(link.textUnderlineOffset, `${where}: running link offset`).toBe('3px');
      }
      for (const link of await site.runningTextLinks({ hovering: true })) {
        expect(link.color, `${where}: running link hover colour`).toBe(p.ink);
        expect(link.textDecorationLine, `${where}: running link hover underline`).toContain('underline');
      }

      // And navigation links are label, ink-muted, not underlined, with the current section in ink
      const nav = await site.navigationLinks();
      expect(nav.length, `${where}: navigation links`).toBeGreaterThan(0);
      // aria-current="page" only on an exact page match; posts and the not-found page have no aria-current at all
      const exactTarget = view.kind === 'page' ? view.currentNavTarget : null;
      expect(
        nav.filter((l) => l.ariaCurrent !== null).map((l) => [l.href, l.ariaCurrent]),
        `${where}: aria-current`,
      ).toEqual(exactTarget ? [[exactTarget, 'page']] : []);
      // A link to a fragment of another section of the page (work with me, F-010) is never the current one
      for (const link of nav.filter((l) => (l.href ?? '').includes('#'))) {
        expect(link.ariaCurrent, `${where}: aria-current on ${link.href}`).toBeNull();
      }
      for (const link of nav) {
        const isCurrent = link.href === view.currentNavTarget;
        expect(link.color, `${where}: nav ${link.href}`).toBe(isCurrent ? p.ink : p.inkMuted);
        expect(link.textDecorationLine, `${where}: nav underline`).toBe('none');
        expect(link.fontFamily, `${where}: nav font`).toContain('IBM Plex Mono');
        expect(link.fontSize, `${where}: nav size`).toBe('12px');
        expect(link.textTransform, `${where}: nav case`).toBe('uppercase');
      }
      for (const link of await site.navigationLinks({ hovering: true })) {
        expect(link.color, `${where}: nav hover ${link.href}`).toBe(p.ink);
        expect(link.textDecorationLine, `${where}: nav hover underline`).toBe('none');
      }

      // And post-list titles are ink, underlined and unchanged on hover
      const titles = await site.postListTitleLinks();
      const hoveredTitles = await site.postListTitleLinks({ hovering: true });
      expect(hoveredTitles, `${where}: post titles unchanged on hover`).toEqual(titles);
      for (const link of titles) {
        expect(link.color, `${where}: post title colour`).toBe(p.ink);
        expect(link.textDecorationLine, `${where}: post title underline`).toContain('underline');
        expect(link.textDecorationThickness, `${where}: post title thickness`).toBe('1px');
        expect(link.textUnderlineOffset, `${where}: post title offset`).toBe('3px');
        // The home essays table sets its titles in Chakra Petch (AC-010-6); everywhere else they stay IBM Plex Sans
        expect(link.fontFamily, `${where}: post title font`).toContain(
          isHomeView(view) ? 'Chakra Petch' : 'IBM Plex Sans',
        );
      }

      // And the home page link to the blog is a navigation link
      if (view.name.startsWith('home')) {
        const [blogLink] = await site.homeBlogLink();
        expect(blogLink, `${where}: blog link`).toBeDefined();
        expect(blogLink.color, `${where}: blog link colour`).toBe(p.inkMuted);
        expect(blogLink.textDecorationLine, `${where}: blog link underline`).toBe('none');
        expect(blogLink.fontFamily, `${where}: blog link font`).toContain('IBM Plex Mono');
        expect(blogLink.textTransform, `${where}: blog link case`).toBe('uppercase');
        const [hovered] = await site.homeBlogLink({ hovering: true });
        expect(hovered.color, `${where}: blog link hover`).toBe(p.ink);
      }

      // And every link and control reached by keyboard shows a solid 2px ink outline offset 2px
      const stops = await site.keyboardStops();
      expect(stops.length, `${where}: keyboard stops`).toBeGreaterThan(0);
      for (const stop of stops) {
        expect(stop.outlineStyle, `${where}: focus ${stop.tag}`).toBe('solid');
        expect(stop.outlineWidth, `${where}: focus ${stop.tag}`).toBe('2px');
        expect(stop.outlineColor, `${where}: focus ${stop.tag}`).toBe(p.ink);
        expect(stop.outlineOffset, `${where}: focus ${stop.tag}`).toBe('2px');
      }
    }
  }

  // And a visited running-text link looks exactly like an unvisited one. Each theme and fixture gets a
  // fresh browser profile, so nothing has been visited before the first capture.
  for (const theme of THEMES) {
    for (const { lang, slug } of FIXTURE_POSTS) {
      const visitor = await Site.freshVisitorWithHistory(baseURL!);
      try {
        await visitor.systemPrefers(systemFor(theme));
        await visitor.visitPost(lang, slug);
        expect(await visitor.runningTextLinkLooksTheSameOnceVisited(), `${slug} in ${theme}: visited link`).toBe(true);
      } finally {
        await visitor.leave();
      }
    }
  }

  // And the same holds for the running-text link of the not-found page ("Inicio"; F-006 DECISION-1 removed
  // "Home"), checked in a fresh profile per theme, so every "before" capture is of an unvisited link
  const notFoundLinks = [{ text: 'Inicio', href: '/' }];
  for (const theme of THEMES) {
    for (const [position, expected] of notFoundLinks.entries()) {
      const visitor = await Site.freshVisitorWithHistory(baseURL!);
      try {
        await visitor.systemPrefers(systemFor(theme));
        await visitor.visitMissingPage();
        const links = await visitor.runningTextLinks();
        expect(
          links.map((l) => [l.text, l.href]),
          `not-found in ${theme}: its paragraph holds exactly the one link`,
        ).toEqual(notFoundLinks.map((l) => [l.text, l.href]));
        expect(
          await visitor.runningTextLinkLooksTheSameOnceVisited(position),
          `not-found in ${theme}: visited link ${expected.text}`,
        ).toBe(true);
      } finally {
        await visitor.leave();
      }
    }
  }
});

test('AC-002-16: fonts come from the site origin and nothing is requested from a third party', async ({ page }) => {
  const site = new Site(page);
  // Given an empty browser cache (a fresh context)
  // When a visitor opens every view, activates the theme toggle and reloads
  for (const view of EVERY_VIEW) await site.visitView(view);
  await site.visitHome('es');
  await site.activateThemeToggle('click');
  await site.reload();
  // Then every request goes to the site origin
  expect(site.requestOrigins()).toEqual([site.ownOrigin()]);
  // And each of the eight required faces is matched by a declared, loaded face of the same family and style whose weight range includes it
  const required = [
    ['Chakra Petch', 600, 'normal'] as const,
    ['Chakra Petch', 700, 'normal'] as const,
    ['IBM Plex Sans', 400, 'normal'] as const,
    ['IBM Plex Sans', 500, 'normal'] as const,
    ['IBM Plex Sans', 400, 'italic'] as const,
    ['IBM Plex Mono', 400, 'normal'] as const,
    ['IBM Plex Mono', 500, 'normal'] as const,
    ['IBM Plex Mono', 400, 'italic'] as const,
  ];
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
  // And the font files, however many, come from the site origin
  const fontRequests = site.fontRequestUrls();
  expect(fontRequests.length).toBeGreaterThan(0);
  for (const url of fontRequests) expect(url.startsWith(`${site.ownOrigin()}/`), url).toBe(true);
  expect(site.requestOrigins()).toEqual([site.ownOrigin()]);
});

test('AC-002-17: the kicker tag is the only red element, whatever is focused or hovered', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given any view in both themes
  for (const theme of THEMES) {
    for (const view of EVERY_VIEW) {
      const where = `${view.name} in ${theme}`;
      // When a visitor opens it, then focuses the theme toggle, then points at a navigation link
      await openIn(site, view, theme);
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
      for (const link of standalone) expect(link.color, `${where}: ${link.href}`).not.toBe(palette(theme).signal);
    }
  }
});

test('AC-002-18: no shadows, gradients, rounded corners or banned fonts', async ({ page }) => {
  const site = new Site(page);
  // Given any view in both themes
  for (const theme of THEMES) {
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme);
      // Then the page is styled in the theme and nothing breaks the visual rules (the numbered circle of a
      // service piece is the one allowed full radius, README Numbered parts; AC-010-9 pins it)
      expect(await site.activeTheme(), `${view.name} in ${theme}: theme applied`).toBe(theme);
      const violations = await site.designViolations();
      expect(violations, `${view.name} in ${theme}`).toEqual({
        shadows: [],
        gradients: [],
        radii: [],
        bannedFonts: [],
      });
    }
  }
});

test('AC-002-19: without JavaScript the pages follow the system and the toggle is hidden', async ({
  browser,
  baseURL,
}) => {
  // Given JavaScript is disabled in the browser and no theme choice is stored
  for (const [system, expected] of [
    ['dark', 'ink'],
    ['light', 'paper'],
  ] as const) {
    const site = await Site.freshVisitor(browser, baseURL!, { javaScript: false });
    try {
      await site.systemPrefers(system);
      // When a visitor opens the home page and a post
      for (const open of [() => site.visitHome('es'), () => site.visitListedPost('en')]) {
        await open();
        // Then the page is in the matching theme and the toggle is not shown
        expect(await site.activeTheme(), `system ${system}`).toBe(expected);
        expect((await site.themeToggle()).visible, `system ${system}: toggle`).toBe(false);
      }
    } finally {
      await site.leave();
    }
  }
});
