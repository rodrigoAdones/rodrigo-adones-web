import { expect, test } from '@playwright/test';
import { EVERY_VIEW, Site, isHomeView, type Theme, type View } from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');
const WIDTHS = [1280, 390];
const homeViews = EVERY_VIEW.filter(isHomeView);

// The wording the criteria name, as literals.
const LATEST_HEADING = { es: 'Últimos artículos', en: 'Latest articles' } as const;
const OLD_HEADINGS = ['Últimos ensayos', 'Latest essays'] as const;
const TABLE_HEADERS = {
  es: ['Nº', 'ARTÍCULO', 'FECHA'],
  en: ['NO.', 'ARTICLE', 'DATE'],
} as const;

async function openIn(site: Site, view: View, theme: Theme, width: number) {
  await site.atViewport(width);
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

test('AC-012-1: the latest-posts heading says articles, and no heading says essays', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes, at 1280px and 390px
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      for (const view of homeViews) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        const s = await site.home();
        // Then the h2 of the latest-posts column reads the wording of the language
        expect(s.essays.heading, `${where}: heading`).not.toBeNull();
        expect(s.essays.heading!.tag, `${where}: heading element`).toBe('H2');
        expect(s.essays.heading!.text, `${where}: heading`).toBe(LATEST_HEADING[view.lang]);
        // And no heading on the page reads the old wording
        const headings = await site.pageHeadings();
        for (const old of OLD_HEADINGS) expect(headings, `${where}: no heading "${old}"`).not.toContain(old);
      }
    }
  }
});

test('AC-012-2: the posts table heads its title column Article, between number and date', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes, at 1280px and 390px
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      for (const view of homeViews) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        const s = await site.home();
        // Then the header row reads, in order, number, article, date, in uppercase
        expect(
          s.essays.headerCells.map((c) => c.text),
          `${where}: column headers`,
        ).toEqual([...TABLE_HEADERS[view.lang]]);
      }
    }
  }
});
