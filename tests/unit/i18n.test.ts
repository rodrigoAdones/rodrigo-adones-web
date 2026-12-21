import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { feedPath, formatDate, isLocale, otherLocale, postPath, routeFor, t, LOCALES } from '../../src/lib/i18n';

describe('routeFor', () => {
  it('uses unprefixed Spanish routes and /en/ for English', () => {
    expect(routeFor('home', 'es')).toBe('/');
    expect(routeFor('about', 'es')).toBe('/sobre-mi/');
    expect(routeFor('blog', 'es')).toBe('/blog/');
    expect(routeFor('home', 'en')).toBe('/en/');
    expect(routeFor('about', 'en')).toBe('/en/about/');
    expect(routeFor('blog', 'en')).toBe('/en/blog/');
  });

  it('matches the public routes contract', () => {
    const contract = JSON.parse(readFileSync('contracts/routes.json', 'utf8')) as { routes: string[] };
    const fromCode = LOCALES.flatMap((l) => (['home', 'about', 'blog'] as const).map((k) => routeFor(k, l)));
    expect([...fromCode].sort()).toEqual([...contract.routes].sort());
  });
});

describe('feedPath', () => {
  it('uses /rss.xml for Spanish and /en/rss.xml for English', () => {
    expect(feedPath('es')).toBe('/rss.xml');
    expect(feedPath('en')).toBe('/en/rss.xml');
  });

  it('matches the feeds contract', () => {
    const contract = JSON.parse(readFileSync('contracts/routes.json', 'utf8')) as { feeds: Record<string, string> };
    expect(Object.fromEntries(LOCALES.map((l) => [l, feedPath(l)]))).toEqual(contract.feeds);
  });
});

describe('postPath', () => {
  it('builds the post route for each language', () => {
    expect(postPath('hola-mundo', 'es')).toBe('/blog/hola-mundo/');
    expect(postPath('hello-world', 'en')).toBe('/en/blog/hello-world/');
  });

  it('normalizes leading and trailing slashes in the slug', () => {
    expect(postPath('/hola/', 'es')).toBe('/blog/hola/');
    expect(postPath('//hola//', 'es')).toBe('/blog/hola/');
  });

  it('keeps inner slashes in a nested slug', () => {
    expect(postPath('serie/parte-1', 'en')).toBe('/en/blog/serie/parte-1/');
  });

  it("always produces a route under the language's blog, ending in /", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9-]{1,20}$/), fc.constantFrom(...LOCALES), (slug, locale) => {
        const path = postPath(slug, locale);
        expect(path.startsWith(routeFor('blog', locale))).toBe(true);
        expect(path.endsWith(`/${slug}/`)).toBe(true);
        expect(path).not.toContain('//');
      }),
    );
  });
});

describe('language helpers', () => {
  it('recognizes only supported languages', () => {
    expect(isLocale('es')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
  });

  it('toggles between Spanish and English', () => {
    expect(otherLocale('es')).toBe('en');
    expect(otherLocale('en')).toBe('es');
  });

  it('translates UI strings', () => {
    expect(t('es', 'nav.about')).toBe('Sobre mí');
    expect(t('en', 'nav.about')).toBe('About');
  });

  it('names the navigation landmark in each language', () => {
    expect(t('es', 'nav.label')).toBe('Principal');
    expect(t('en', 'nav.label')).toBe('Main');
  });

  it('names the site in the kickers', () => {
    expect(t('es', 'kicker.site')).toBe('rodrigoadones.com');
    expect(t('en', 'kicker.site')).toBe('rodrigoadones.com');
  });

  it('names the theme toggle in each language', () => {
    expect(t('es', 'theme.toggle')).toBe('Tema oscuro');
    expect(t('en', 'theme.toggle')).toBe('Dark theme');
  });

  it('words the two sides of the theme toggle in each language', () => {
    expect(t('es', 'theme.light')).toBe('Claro');
    expect(t('es', 'theme.dark')).toBe('Oscuro');
    expect(t('en', 'theme.light')).toBe('Light');
    expect(t('en', 'theme.dark')).toBe('Dark');
  });

  it('has the same keys in both languages', () => {
    const source = readFileSync('src/lib/i18n.ts', 'utf8');
    const keys = (block: string) => [...block.matchAll(/^\s+'([\w.]+)':/gm)].map((m) => m[1]).sort();
    const ui = source.slice(source.indexOf('const UI ='));
    const es = ui.slice(ui.indexOf('  es: {'), ui.indexOf('  en: {'));
    const en = ui.slice(ui.indexOf('  en: {'), ui.indexOf('} as const'));
    expect(keys(es)).toEqual(keys(en));
    expect(keys(es)).not.toContain('post.published');
  });

  it('formats dates per language, in UTC', () => {
    const date = new Date('2026-12-08T00:00:00Z');
    expect(formatDate(date, 'es')).toBe('8 de diciembre de 2026');
    expect(formatDate(date, 'en')).toBe('December 8, 2026');
  });
});
