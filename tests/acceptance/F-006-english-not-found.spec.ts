import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';
import { Hosting } from './dsl/hosting';
import { Site } from './dsl/site';

test('AC-006-1: the built site has an English not-found page that mirrors the Spanish one', async ({ page }) => {
  // Given the built site
  const built = new BuiltSite(page);
  // When its file en/404.html is read
  const exists = await built.openFile('en/404.html');
  // Then it exists and is an HTML document whose <html> has lang="en"
  expect(exists, 'en/404.html exists').toBe(true);
  expect(await built.pageLanguage()).toBe('en');
  // And its not-found title reads exactly "Page not found", and its document title starts with "Page not found"
  expect(await built.notFoundMessage()).toBe('Page not found');
  expect(await built.documentTitle()).toMatch(/^Page not found/);
  // And its kicker reads "rodrigoadones.com"
  expect(await built.kicker()).toBe('rodrigoadones.com');
  // And its running text links to the English home, then to the Spanish home marked lang="es"
  expect(await built.runningTextLinks()).toEqual([
    { href: '/en/', lang: null, text: 'Home' },
    { href: '/', lang: 'es', text: 'Inicio' },
  ]);
  // And its language switch points to /
  expect(await built.languageSwitchTarget()).toBe('/');
});

test('AC-006-2: the English not-found page is not a public route and the Spanish one remains', ({ page }) => {
  // Given the built site
  const built = new BuiltSite(page);
  // When its file tree is inspected
  // Then it contains neither en/404/index.html nor an en/404/ directory, nor an en/404.html/ directory
  expect(built.hasFile('en/404/index.html'), 'en/404/index.html').toBe(false);
  expect(built.hasDirectory('en/404'), 'en/404/ directory').toBe(false);
  expect(built.hasDirectory('en/404.html'), 'en/404.html/ directory').toBe(false);
  // And the root 404.html still exists
  expect(built.hasFile('404.html'), '404.html').toBe(true);
  // And the English page does exist as a file, so the absence above is the move and not a missing page
  expect(built.hasFile('en/404.html'), 'en/404.html').toBe(true);
});

test('AC-006-3: a missing route outside /en/ still gets the Spanish not-found page with status 404', async ({
  page,
}) => {
  // Given the published site
  const site = new Site(page);
  // When a visitor opens a route that does not exist outside /en/
  const status = await site.visitPath('/no-existe/');
  // Then they get status 404 and the Spanish not-found page
  expect(status).toBe(404);
  expect(await site.pageLanguage()).toBe('es');
  expect(await site.notFoundMessage()).toBe('Página no encontrada');
});

test('AC-006-4: the hosting serves the nearest 404.html for missing routes', () => {
  // Given the hosting configuration (wrangler.jsonc)
  const hosting = new Hosting();
  // When it is read
  const worker = hosting.workerConfiguration();
  // Then its assets not_found_handling is "404-page"
  expect(worker.notFoundHandling).toBe('404-page');
});
