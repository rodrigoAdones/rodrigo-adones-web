import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';
import { blogPath, expectedKicker, fixturePosts, otherLanguage, realPosts, type Lang } from './dsl/content';
import { Site, palette, type Theme } from './dsl/site';

const LANGS: Lang[] = ['es', 'en'];
const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');

const EMPTY_PARAGRAPH: Record<Lang, string> = { es: 'Todavía no hay artículos.', en: 'No posts yet.' };
const LATEST_HEADING: Record<Lang, string> = { es: 'Últimos artículos', en: 'Latest articles' };

test('AC-007-1: the site under test publishes the fixture posts next to the real ones, and not the draft fixture', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the build under test, with its fixture posts
  const fixtures = fixturePosts();
  expect(fixtures.filter((f) => !f.draft).length, 'no published fixture post was found').toBeGreaterThan(0);
  expect(fixtures.filter((f) => f.draft).length, 'no draft fixture post was found').toBeGreaterThan(0);
  for (const lang of LANGS) {
    // When a visitor opens the blog index of the language
    const listedPaths = await site.publishedPostPaths(lang);
    const listedTitles = await site.listedPostTitles();
    const published = fixtures.filter((f) => f.lang === lang && !f.draft);
    // Then it lists every published fixture of the language by title, each linking to its path
    for (const fixture of published) {
      const position = listedPaths.indexOf(fixture.path);
      expect(position, `${lang} index lists ${fixture.path}`).toBeGreaterThanOrEqual(0);
      expect(listedTitles[position], `${lang} index: title of ${fixture.path}`).toBe(fixture.title);
    }
    // And it also lists the published real posts of the language, if any exist
    for (const real of realPosts().filter((p) => p.lang === lang && !p.draft)) {
      expect(listedPaths, `${lang} index lists the real post ${real.path}`).toContain(real.path);
    }
    // And opening each fixture path shows the fixture's title and a kicker that matches its front matter
    for (const fixture of published) {
      expect(await site.visitPost(fixture.lang, fixture.slug), `${fixture.path} answers`).toBe(200);
      expect(await site.title(), `${fixture.path}: title`).toBe(fixture.title);
      expect(await site.kickerText(), `${fixture.path}: kicker`).toBe(expectedKicker(fixture));
    }
    // And the draft fixture is listed on no index, and its path answers with the not-found page and status 404
    for (const draft of fixtures.filter((f) => f.lang === lang && f.draft)) {
      expect(listedPaths, `${lang} index: draft ${draft.path}`).not.toContain(draft.path);
      expect(await site.visitPath(draft.path), `${draft.path} answers`).toBe(404);
      if (lang === 'es') expect(await site.notFoundMessage(), `${draft.path}: page`).toBe('Página no encontrada');
    }
  }
});

test('AC-007-2: the production build holds the real posts and no fixture post', async ({ page }) => {
  const site = new Site(page);
  const built = new BuiltSite(page);
  // Given every published fixture answers with status 200 in the build under test, so the check is not vacuous
  const fixtures = fixturePosts();
  const published = fixtures.filter((f) => !f.draft);
  expect(published.length, 'no published fixture post was found').toBeGreaterThan(0);
  for (const fixture of published) {
    expect(await site.visitPost(fixture.lang, fixture.slug), `${fixture.path} in the build under test`).toBe(200);
  }
  // And the production build output exists
  expect(built.files().length, 'the production build has no files').toBeGreaterThan(0);
  // When its files are inspected
  // Then for each language its post pages are exactly the pages of the published sources in src/content/blog
  for (const lang of LANGS) {
    const expected = realPosts()
      .filter((p) => p.lang === lang && !p.draft)
      .map((p) => p.slug)
      .sort();
    expect(built.postPageSlugs(lang), `${lang}: post pages`).toEqual(expected);
  }
  // And no page exists at any fixture's path, and no path under blog/ or en/blog/ has a fixture slug
  for (const fixture of fixtures) {
    const directory = fixture.path.replace(/^\//, '').replace(/\/$/, '');
    expect(built.hasDirectory(directory), `${directory}/ exists`).toBe(false);
    expect(built.hasFile(`${directory}/index.html`), `${directory}/index.html exists`).toBe(false);
  }
  const underBlog = built.files().filter((f) => f.startsWith('blog/') || f.startsWith('en/blog/'));
  const withFixtureSlug = underBlog.filter((f) => f.split('/').some((segment) => segment.startsWith('fixture-')));
  expect(withFixtureSlug, 'paths under blog/ with a fixture slug').toEqual([]);
  for (const index of ['index.html', 'blog/index.html', 'en/index.html', 'en/blog/index.html']) {
    expect(built.hasFile(index), `${index} is built`).toBe(true);
  }
  // And no built page links to a fixture path: every link target, resolved against its page, is checked
  const fixturePaths = fixtures.map((f) => f.path);
  expect(await built.linksToPaths(fixturePaths), 'links that lead to a fixture path').toEqual([]);
  // And each post-list entry shows the title of the real post at its destination (a real post may share a title with
  // a fixture; what matters is that no entry leads to a fixture or shows another post's title)
  const publishedReal = realPosts().filter((p) => !p.draft);
  expect(await built.listEntriesNotMatching(publishedReal), 'post-list entries that do not match their post').toEqual(
    [],
  );
  // And the language that has no published real post shows the empty state, and the one that has posts shows its list
  for (const lang of LANGS) {
    const expectedPaths = publishedReal
      .filter((p) => p.lang === lang)
      .map((p) => p.path)
      .sort();
    const blog = await built.listingOf(lang, 'blog');
    const home = await built.listingOf(lang, 'home');
    expect(blog, `${lang}: blog index is built`).not.toBeNull();
    expect(home, `${lang}: home is built`).not.toBeNull();
    if (expectedPaths.length === 0) {
      expect(blog?.paragraphs, `${lang}: blog index paragraphs`).toContain(EMPTY_PARAGRAPH[lang]);
      expect(blog?.listElements, `${lang}: blog index list elements`).toBe(0);
      expect(blog?.postPaths, `${lang}: blog index post links`).toEqual([]);
      expect(home?.paragraphAfter(LATEST_HEADING[lang]), `${lang}: home paragraph`).toBe(EMPTY_PARAGRAPH[lang]);
      expect(home?.postPaths, `${lang}: home post links`).toEqual([]);
    } else {
      expect(blog?.paragraphs, `${lang}: blog index paragraphs`).not.toContain(EMPTY_PARAGRAPH[lang]);
      expect([...(blog?.postPaths ?? [])].sort(), `${lang}: blog index post links`).toEqual(expectedPaths);
      expect(blog?.listElements, `${lang}: blog index list elements`).toBeGreaterThan(0);
      expect(home?.paragraphs, `${lang}: home paragraphs`).not.toContain(EMPTY_PARAGRAPH[lang]);
      expect(home?.postPaths.length, `${lang}: home post links`).toBeGreaterThan(0);
      for (const path of home?.postPaths ?? []) expect(expectedPaths, `${lang}: home links ${path}`).toContain(path);
    }
  }
});

test('AC-007-3: a build with no published post shows the empty state on the blog indexes and the home pages', async ({
  browser,
}) => {
  // Given a build in which neither language has a published post
  expect(Site.emptyBuildExists(), 'the build with no published post exists').toBe(true);
  const site = await Site.emptyBuildVisitor(browser);
  try {
    for (const theme of THEMES) {
      const p = palette(theme);
      await site.systemPrefers(systemFor(theme));
      for (const lang of LANGS) {
        const where = `${lang} in ${theme}`;
        // When a visitor opens the blog index
        await site.visitBlog(lang);
        // Then its header is as on any page: one kicker tag, the kicker and the title "Blog"
        expect((await site.kickerTags()).length, `${where}: blog index kicker tags`).toBe(1);
        expect(await site.kickerText(), `${where}: blog index kicker`).toBe('RODRIGOADONES.COM');
        expect(await site.title(), `${where}: blog index title`).toBe('Blog');
        // And it shows the empty paragraph, in the body style, with no post list and no post link
        const paragraphs = await site.typographyOf('body paragraph');
        expect(
          paragraphs.map((t) => t.text),
          `${where}: blog index paragraphs`,
        ).toEqual([EMPTY_PARAGRAPH[lang]]);
        expect(paragraphs[0].fontFamily.replace(/"/g, ''), `${where}: family`).toMatch(/^IBM Plex Sans/);
        expect(paragraphs[0].fontSize, `${where}: size`).toBe('18px');
        expect(paragraphs[0].lineHeight, `${where}: line height`).toBe('29px');
        expect(paragraphs[0].fontWeight, `${where}: weight`).toBe('400');
        expect(await site.listElementsInMainContent(), `${where}: blog index list elements`).toBe(0);
        expect(await site.listedPostTitles(), `${where}: blog index post links`).toEqual([]);
        expect(await site.postLinkTargetsInMainContent(), `${where}: blog index post targets`).toEqual([]);
        // And the language switch leads to the other language's blog index
        expect(await site.languageSwitchTarget(), `${where}: language switch`).toBe(blogPath(otherLanguage(lang)));
        // And the kicker tag is the only element that counts toward the signal budget
        expect(await site.elementsUsingSignal(theme), `${where}: blog index signal budget`).toEqual(['kicker-tag']);
        expect((await site.kickerTags())[0].background, `${where}: kicker tag colour`).toBe(p.signal);

        // When the visitor opens the home page
        await site.visitHome(lang);
        // Then the latest-posts heading is followed by the same paragraph, with no post link
        const homeParagraph = await site.paragraphAfterHeading(LATEST_HEADING[lang]);
        expect(homeParagraph?.text, `${where}: home paragraph`).toBe(EMPTY_PARAGRAPH[lang]);
        expect(homeParagraph?.fontFamily.replace(/"/g, ''), `${where}: home family`).toMatch(/^IBM Plex Sans/);
        expect(homeParagraph?.fontSize, `${where}: home size`).toBe('18px');
        expect(homeParagraph?.lineHeight, `${where}: home line height`).toBe('29px');
        expect(homeParagraph?.fontWeight, `${where}: home weight`).toBe('400');
        expect(await site.listedPostTitles(), `${where}: home post links`).toEqual([]);
        expect(await site.postLinkTargetsInMainContent(), `${where}: home post targets`).toEqual([]);
        // And there is no essays table and no table header row, while the spec sheet and the services section remain
        const home = await site.home();
        expect(home.essays.isTable, `${where}: home essays table`).toBe(false);
        expect(home.essays.headerCells, `${where}: home table header cells`).toEqual([]);
        expect(home.essays.rows, `${where}: home table rows`).toEqual([]);
        expect(home.spec.count, `${where}: home spec sheet`).toBe(1);
        expect(home.services.count, `${where}: home services section`).toBe(1);
        // And the link to the blog is present
        expect(await site.blogLinkTarget(), `${where}: home blog link`).toBe(blogPath(lang));
        expect(await site.elementsUsingSignal(theme), `${where}: home signal budget`).toEqual(['kicker-tag']);
      }
    }
  } finally {
    await site.leave();
  }
});
