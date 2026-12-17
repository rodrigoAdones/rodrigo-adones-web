import { expect, test } from '@playwright/test';
import {
  draftPosts,
  expectIndexListsAPost,
  expectMinimum,
  expectSomeIndexHasDifferentDates,
  hasTranslation,
  homePath,
  newestFirst,
  otherLanguage,
  postAtPath,
  publishedPosts,
  translationOf,
} from './dsl/content';
import { Site } from './dsl/site';

test('AC-001-1: the Spanish home page is in Spanish and links to the blog', async ({ page }) => {
  const site = new Site(page);
  // Given the published site / When a visitor opens the home page
  await site.visitHome('es');
  // Then the page is in Spanish and offers the blog
  expect(await site.pageLanguage()).toBe('es');
  expect(await site.blogLinkTarget()).toBe('/blog/');
});

test('AC-001-2: the English home page is in English and links to the English blog', async ({ page }) => {
  const site = new Site(page);
  await site.visitHome('en');
  expect(await site.pageLanguage()).toBe('en');
  expect(await site.blogLinkTarget()).toBe('/en/blog/');
});

test('AC-001-3: the blog lists only published posts of its language, newest first', async ({ page }) => {
  const site = new Site(page);
  // Given the published sources of the content catalogue (the real posts and the fixtures)
  // When a visitor opens the blog index of each language
  const entries = { es: await site.listedPosts('es'), en: await site.listedPosts('en') };
  const listedBy = { es: entries.es.map((e) => e.path), en: entries.en.map((e) => e.path) };
  // Then the content has what the rule needs: a post on each index, two dates on one index, a draft
  expectIndexListsAPost('es', listedBy.es);
  expectIndexListsAPost('en', listedBy.en);
  expectSomeIndexHasDifferentDates([listedBy.es, listedBy.en]);
  expectMinimum('m3');
  for (const lang of ['es', 'en'] as const) {
    const listed = listedBy[lang];
    // And the listed targets are exactly the expected paths of the published sources of that language
    // (so no draft and no post of the other language appears)
    const expected = publishedPosts(lang).map((p) => p.path);
    expect([...listed].sort(), `${lang}: listed paths`).toEqual([...expected].sort());
    expect(new Set(listed).size, `${lang}: no post is listed twice`).toBe(listed.length);
    // And each listed link shows the title of the post at its path (different posts may share a title)
    for (const entry of entries[lang]) {
      expect(entry.title, `${lang}: title shown for ${entry.path}`).toBe(postAtPath(entry.path)?.title);
    }
    // And no listed post is newer than the one above it (equal dates may come in any order)
    expect(newestFirst(listed), `${lang}: newest first, listed ${listed.join(', ')}`).toBe(true);
    // And no draft is listed
    for (const draft of draftPosts()) expect(listed, `${lang}: draft ${draft.path}`).not.toContain(draft.path);
  }
});

test('AC-001-4: switching language on a translated post leads to its translation', async ({ page }) => {
  const site = new Site(page);
  // Given every published post that has a published translation, in both directions
  expectMinimum('m4');
  const translated = publishedPosts().filter(hasTranslation);
  for (const post of translated) {
    const partner = translationOf(post)!;
    // When a visitor opens the post and switches language
    expect(await site.visitPost(post.lang, post.slug), `${post.path} answers`).toBe(200);
    await site.switchLanguage();
    // Then the visitor lands on the translation, titled as its source says
    expect(site.currentPath(), `from ${post.path}`).toBe(partner.path);
    expect(await site.title(), `title at ${partner.path}`).toBe(partner.title);
  }
});

test('AC-001-5: switching language on an untranslated post leads to the home page of the other language', async ({
  page,
}) => {
  const site = new Site(page);
  // Given every published post that has no published translation
  expectMinimum('m5');
  const untranslated = publishedPosts().filter((p) => !hasTranslation(p));
  for (const post of untranslated) {
    // When a visitor opens the post and switches language
    expect(await site.visitPost(post.lang, post.slug), `${post.path} answers`).toBe(200);
    await site.switchLanguage();
    // Then the visitor lands on the home page of the other language
    expect(site.currentPath(), `from ${post.path}`).toBe(homePath(otherLanguage(post.lang)));
  }
});

test('AC-001-6: a missing route shows the not-found page', async ({ page }) => {
  const site = new Site(page);
  const status = await site.visitMissingPage();
  expect(status).toBe(404);
  expect(await site.notFoundMessage()).toBe('Página no encontrada');
});
