import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';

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
