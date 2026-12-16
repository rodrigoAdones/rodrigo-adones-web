import { expect, test } from '@playwright/test';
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
  await site.visitBlog('es');
  expect(await site.listedPostTitles()).toEqual([
    'La IA no acelera tu delivery si no miras el flujo completo',
    'Segundo artículo',
    'Hola, mundo',
  ]);

  await site.visitBlog('en');
  expect(await site.listedPostTitles()).toEqual(['Hello, world']);
});

test('AC-001-4: switching language on a translated post leads to its translation', async ({ page }) => {
  const site = new Site(page);
  await site.visitPost('es', 'hola-mundo');
  await site.switchLanguage();
  expect(site.currentPath()).toBe('/en/blog/hello-world/');
  expect(await site.title()).toBe('Hello, world');
});

test('AC-001-5: switching language on an untranslated post leads to the home page of the other language', async ({
  page,
}) => {
  const site = new Site(page);
  await site.visitPost('es', 'segundo-articulo');
  await site.switchLanguage();
  expect(site.currentPath()).toBe('/en/');
});

test('AC-001-6: a missing route shows the not-found page', async ({ page }) => {
  const site = new Site(page);
  const status = await site.visitMissingPage();
  expect(status).toBe(404);
  expect(await site.notFoundMessage()).toBe('Página no encontrada');
});
