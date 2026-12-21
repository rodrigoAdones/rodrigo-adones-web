import { expect, test } from '@playwright/test';
import { BuiltSite } from './dsl/built-site';
import { blogPath, draftPosts, homePath, postAtPath, type Lang } from './dsl/content';
import {
  EVERY_VIEW,
  Site,
  isHomeView,
  palette,
  type HomeSnapshot,
  type PixelPoint,
  type Theme,
  type View,
} from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const LANGS: Lang[] = ['es', 'en'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');
const homeViews = EVERY_VIEW.filter(isHomeView);
const firstFamily = (family: string) => family.replace(/"/g, '').split(',')[0].trim();

// The copy and targets the criteria name, as literals.
const ABOUT_PATH: Record<Lang, string> = { es: '/sobre-mi/', en: '/en/about/' };
const WORK = {
  es: { text: 'TRABAJA CONMIGO', target: '/#trabaja-conmigo', id: 'trabaja-conmigo' },
  en: { text: 'WORK WITH ME', target: '/en/#work-with-me', id: 'work-with-me' },
} as const;
const ESSAYS_HEADING: Record<Lang, string> = { es: 'Últimos ensayos', en: 'Latest essays' };
const TABLE_HEADERS: Record<Lang, string[]> = {
  es: ['Nº', 'ENSAYO', 'FECHA'],
  en: ['NO.', 'ESSAY', 'DATE'],
};
const SPEC_HEADER: Record<Lang, string> = { es: 'FICHA TÉCNICA', en: 'SPEC SHEET' };
const SPEC_ROWS: Record<Lang, [string, string][]> = {
  es: [
    ['ROL', 'Engineering Manager · Arquitecto de software'],
    ['EXPERIENCIA', 'Más de 15 años construyendo software'],
    ['SECTORES', 'Comercio · pagos · movilidad'],
    ['IDIOMAS', 'ES · EN · PT'],
    ['BASE', 'Chile'],
  ],
  en: [
    ['ROLE', 'Engineering Manager · Software architect'],
    ['EXPERIENCE', 'More than 15 years building software'],
    ['SECTORS', 'Commerce · payments · mobility'],
    ['LANGUAGES', 'ES · EN · PT'],
    ['BASE', 'Chile'],
  ],
};
const SERVICES_LABEL: Record<Lang, string> = { es: 'SERVICIOS · 3 PIEZAS', en: 'SERVICES · 3 PIECES' };
const SERVICES_HEADING: Record<Lang, string> = {
  es: 'En qué puedo ayudar a tu equipo',
  en: 'How I can help your team',
};
const SERVICES: Record<Lang, { duration: string; title: string; paragraph: string }[]> = {
  es: [
    {
      duration: '2 SEMANAS',
      title: 'Diagnóstico de delivery',
      paragraph:
        'Descubro dónde se pierde el tiempo entre la idea y producción, con una línea base de métricas DORA. Te dejo 5 cuellos de botella priorizados y un plan de 90 días.',
    },
    {
      duration: '1 A 2 SEMANAS',
      title: 'Revisión de arquitectura',
      paragraph:
        'Reviso tu sistema contra lo que el negocio necesita antes de escalar, migrar o rehacer. Te dejo los riesgos priorizados, las decisiones clave como ADRs y un roadmap.',
    },
    {
      duration: 'PILOTO DE 4 SEMANAS',
      title: 'Adopción de IA en equipos',
      paragraph:
        'Hago que las herramientas de IA que ya pagas se noten en lo que el equipo entrega. Te dejo guías, la configuración en un repo piloto y métricas antes y después.',
    },
  ],
  en: [
    {
      duration: '2 WEEKS',
      title: 'Delivery diagnostic',
      paragraph:
        'I find where time gets lost between the idea and production, starting from a DORA metrics baseline. You get 5 prioritised bottlenecks and a 90-day plan.',
    },
    {
      duration: '1 TO 2 WEEKS',
      title: 'Architecture review',
      paragraph:
        'I review your system against what the business needs before you scale, migrate or rebuild. You get the risks prioritised, the key decisions as ADRs and a roadmap.',
    },
    {
      duration: '4-WEEK PILOT',
      title: 'AI adoption in teams',
      paragraph:
        'I make the AI tools you already pay for show in what the team delivers. You get guides, the setup in a pilot repo and before-and-after metrics.',
    },
  ],
};
const PROFILES = [
  { text: 'LINKEDIN ↗', href: 'https://www.linkedin.com/in/rodrigo-adones-vicencio/' },
  { text: 'GITHUB ↗', href: 'https://github.com/rodrigoAdones' },
] as const;

// Type styles from design-system/tokens.css.
interface TypeStyle {
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
}
const TYPE = {
  label: { family: 'IBM Plex Mono', size: '12px', line: '16px', weight: '500' },
  code: { family: 'IBM Plex Mono', size: '15px', line: '24px', weight: '400' },
  h2: { family: 'Chakra Petch', size: '28px', line: '34px', weight: '600' },
  body: { family: 'IBM Plex Sans', size: '18px', line: '29px', weight: '400' },
  unit: { family: 'Chakra Petch', size: '15px', line: '20px', weight: '700' },
} as const;

function expectType(actual: TypeStyle, expected: (typeof TYPE)[keyof typeof TYPE], where: string) {
  expect(firstFamily(actual.fontFamily), `${where}: family`).toBe(expected.family);
  expect(actual.fontSize, `${where}: size`).toBe(expected.size);
  expect(actual.lineHeight, `${where}: line height`).toBe(expected.line);
  expect(actual.fontWeight, `${where}: weight`).toBe(expected.weight);
}
function expectLabel(actual: TypeStyle & { textTransform: string; letterSpacing: string }, where: string) {
  expectType(actual, TYPE.label, where);
  expect(actual.textTransform, `${where}: uppercase`).toBe('uppercase');
  expect(actual.letterSpacing, `${where}: letter spacing`).toBe('0.96px');
}

type Edge = { style: string; width: string; color: string };
const isRule = (edge: Edge, colour: string) => edge.style === 'solid' && edge.width === '1px' && edge.color === colour;
const SQUARE = ['0px', '0px', '0px', '0px'];

async function openIn(site: Site, view: View, theme: Theme, width: number) {
  await site.atViewport(width);
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

// The posts the blog index of each language lists, in order: the truth the home essays are checked against.
async function blogIndexes(site: Site) {
  const found = {} as Record<Lang, { path: string; title: string }[]>;
  for (const lang of LANGS) {
    found[lang] = await site.listedPosts(lang);
    expect(found[lang].length, `the ${lang} blog index lists at least two posts`).toBeGreaterThanOrEqual(2);
  }
  return found;
}

const expectedRows = (index: { path: string; title: string }[]) => index.slice(0, Math.min(2, index.length));

// ---- AC-010-1 ---------------------------------------------------------------------------------

test('AC-010-1: the navigation holds a work-with-me link to the services section, between about and the language switch', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then the navigation holds, in this order: home, blog, about, work with me, the language switch, the toggle
      expect(s.nav.length, `${where}: navigation items`).toBe(6);
      expect(
        s.nav.slice(0, 3).map((i) => i.href),
        `${where}: first three targets`,
      ).toEqual([homePath(view.lang), blogPath(view.lang), ABOUT_PATH[view.lang]]);
      expect(
        s.nav.slice(3).map((i) => i.testId),
        `${where}: the rest of the navigation`,
      ).toEqual(['nav-work', 'lang-switch', 'theme-toggle']);
      // And the work-with-me link reads the words of the language and targets the services fragment
      expect(s.navWork.length, `${where}: work-with-me links`).toBe(1);
      const [work] = s.navWork;
      expect(work.text, `${where}: text`).toBe(WORK[view.lang].text);
      expect(work.href, `${where}: target`).toBe(WORK[view.lang].target);
      // And it has the navigation-link style
      expectLabel(work, `${where}: work link`);
      expect(work.color, `${where}: colour`).toBe(p.inkMuted);
      expect(work.textDecorationLine, `${where}: underline`).toBe('none');
      const hovered = (await site.homeWhileHovering('nav-work')).navWork[0];
      expect(hovered.color, `${where}: hover colour`).toBe(p.ink);
      expect(hovered.textDecorationLine, `${where}: hover underline`).toBe('none');
      // And it never carries aria-current, the home views included
      expect(work.ariaCurrent, `${where}: aria-current`).toBeNull();
    }
  }
});

test('AC-010-1: the English not-found page has the same navigation (built file)', async ({ page }) => {
  // Given the built English not-found page, which the preview server cannot serve
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  const site = new Site(page);
  // When its navigation is read (the stylesheet does not load from a file, so the case is read from the text)
  const s = await site.home();
  // Then it holds the same items in the same order, with the work link to the English home services
  // (the theme toggle is drawn by script, so a file read without scripts running is not asked for it)
  expect(s.nav.slice(0, 3).map((i) => i.href)).toEqual(['/en/', '/en/blog/', '/en/about/']);
  expect(s.nav.slice(3, 5).map((i) => i.testId)).toEqual(['nav-work', 'lang-switch']);
  expect(s.nav[3].textContent.toUpperCase(), 'text').toBe(WORK.en.text);
  expect(s.nav[3].href, 'target').toBe(WORK.en.target);
  expect(s.nav[3].ariaCurrent, 'aria-current').toBeNull();
});

// ---- AC-010-2 ---------------------------------------------------------------------------------

test('AC-010-2: the home services section has the fragment id, and the work link from another page leads to it', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  await site.atViewport(1280);
  for (const lang of LANGS) {
    const id = WORK[lang].id;
    // Given each home view
    await site.visitHome(lang);
    // When a visitor opens it
    const s = await site.home();
    // Then exactly one element has the language's id, and it is the services section
    expect(
      s.fragmentTargets.filter((t) => t.id === id),
      `${lang}: elements with id ${id}`,
    ).toEqual([{ id, testId: 'services' }]);
    expect(s.services.count, `${lang}: services sections`).toBe(1);
    // And given the about page, when a visitor activates the work-with-me link
    await site.visitAbout(lang);
    const arrived = await site.followWorkLink();
    // Then the home page of the same language opens with the services section's top edge in the viewport
    expect(arrived.path, `${lang}: arrives at the home page`).toBe(homePath(lang));
    expect(arrived.hash, `${lang}: fragment`).toBe(`#${id}`);
    expect(await site.servicesTopInView(), `${lang}: services top edge in the viewport`).toBe(true);
  }
});

// ---- AC-010-3 to AC-010-5 ---------------------------------------------------------------------

test('AC-010-3: the home shows the latest essays as a table of at most two published posts, newest first', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  const indexes = await blogIndexes(site);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then an h2 reads the heading of the language, in h2 type
      expect(s.essays.column, `${where}: essays column`).not.toBeNull();
      expect(s.essays.headings, `${where}: headings in the essays column`).toBe(1);
      expect(s.essays.heading!.tag, `${where}: heading element`).toBe('H2');
      expect(s.essays.heading!.text, `${where}: heading`).toBe(ESSAYS_HEADING[view.lang]);
      expectType(s.essays.heading!, TYPE.h2, `${where}: heading`);
      // And the essays are a table whose header row has three column headers
      expect(s.essays.isTable, `${where}: the post list is a table`).toBe(true);
      expect(
        s.essays.headerCells.map((c) => [c.scope, c.text]),
        `${where}: column headers`,
      ).toEqual(TABLE_HEADERS[view.lang].map((text) => ['col', text]));
      // And it has min(2, N) body rows, the first entries of the blog index, newest first
      const expected = expectedRows(indexes[view.lang]);
      expect(s.essays.rows.length, `${where}: body rows`).toBe(expected.length);
      // And a draft's title appears nowhere on the page
      for (const draft of draftPosts().filter((d) => d.lang === view.lang)) {
        const targets = s.essays.rows.flatMap((r) => r.links.map((l) => l.href));
        expect(targets, `${where}: draft ${draft.path} is not linked from the table`).not.toContain(draft.path);
        // the title is searched in the whole page only for the controlled draft fixture
        if (draft.origin === 'fixture') expect(s.bodyText, `${where}: draft ${draft.path}`).not.toContain(draft.title);
      }
      expected.forEach((entry, i) => {
        const row = s.essays.rows[i];
        const post = postAtPath(entry.path);
        expect(post, `${where}: row ${i} is a known post`).toBeDefined();
        // And each row holds one title link with the post's title and path
        expect(row.links.length, `${where}: row ${i} title links`).toBe(1);
        expect(row.anchors, `${where}: row ${i} links of any kind`).toBe(1);
        expect(row.strayTexts, `${where}: row ${i} unmarked text`).toEqual([]);
        expect(row.links[0].text, `${where}: row ${i} title`).toBe(post!.title);
        expect(row.links[0].href, `${where}: row ${i} target`).toBe(entry.path);
        // And one date, a time element with the post's pubDate, shown as YYYY-MM-DD
        expect(row.dates.length, `${where}: row ${i} dates`).toBe(1);
        expect(row.dates[0].tag, `${where}: row ${i} date element`).toBe('TIME');
        expect(new Date(row.dates[0].datetime ?? '').getTime(), `${where}: row ${i} datetime`).toBe(
          post!.pubDate.getTime(),
        );
        expect(row.dates[0].text, `${where}: row ${i} date`).toBe(post!.pubDate.toISOString().slice(0, 10));
      });
      expect(s.essays.strayTexts, `${where}: unmarked text in the table`).toEqual([]);
      // And exactly one link to the blog follows the table
      expect(s.essays.blogLinks, `${where}: blog links`).toBe(1);
      expect(s.essays.blogLinkAfterTable, `${where}: blog link after the table`).toBe(true);
    }
  }
});

test('AC-010-4: each listed essay is numbered by its position among the published posts, the oldest being 001', async ({
  page,
}) => {
  const site = new Site(page);
  const indexes = await blogIndexes(site);
  // Given each home view
  for (const view of homeViews) {
    // When a visitor opens it
    await site.visitView(view);
    const s = await site.home();
    const total = indexes[view.lang].length;
    // Then each row's number is three digits and equals N minus the row's position on the blog index
    expect(s.essays.rows.length, `${view.name}: rows`).toBeGreaterThan(0);
    s.essays.rows.forEach((row, i) => {
      expect(row.numbers.length, `${view.name}: row ${i} numbers`).toBe(1);
      expect(row.numbers[0].text, `${view.name}: row ${i} number`).toMatch(/^\d{3}$/);
      expect(row.numbers[0].text, `${view.name}: row ${i} number`).toBe(String(total - i).padStart(3, '0'));
    });
  }
});

test('AC-010-5: a listed essay shows its first two tags under the title, and no tag line when it has none', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  const indexes = await blogIndexes(site);
  let withTags = 0;
  let withMoreThanTwo = 0;
  let withoutTags = 0;
  // Given each home view
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const s = await site.home();
      expect(s.essays.rows.length, `${view.name}: rows`).toBeGreaterThan(0);
      expectedRows(indexes[view.lang]).forEach((entry, i) => {
        const where = `${view.name} in ${theme}: row ${i}`;
        const post = postAtPath(entry.path)!;
        const row = s.essays.rows[i];
        if (post.tags.length > 0) {
          // Then a row whose post has tags shows exactly one tag line with the first two tags, joined by " · "
          if (theme === 'paper') {
            withTags += 1;
            if (post.tags.length > 2) withMoreThanTwo += 1;
          }
          expect(row.tags.length, `${where}: tag lines`).toBe(1);
          const [tags] = row.tags;
          expect(tags.text, `${where}: tag line`).toBe(post.tags.slice(0, 2).join(' · ').toUpperCase());
          // And it sits under the title link, in label type and ink-muted
          expect(tags.rect.top, `${where}: under the title`).toBeGreaterThanOrEqual(row.links[0].rect.bottom - 1);
          expectLabel(tags, `${where}: tag line`);
          expect(tags.color, `${where}: tag line colour`).toBe(p.inkMuted);
        } else {
          // And a row whose post has no tags shows no tag line
          if (theme === 'paper') withoutTags += 1;
          expect(row.tags.length, `${where}: tag lines`).toBe(0);
        }
      });
    }
  }
  // And the check met the three kinds of row it needs
  expect(withTags, 'a listed essay with tags was found').toBeGreaterThan(0);
  expect(withMoreThanTwo, 'a listed essay with more than two tags was found').toBeGreaterThan(0);
  expect(withoutTags, 'a listed essay without tags was found').toBeGreaterThan(0);
});

// ---- AC-010-6 ---------------------------------------------------------------------------------

test('AC-010-6: the essays table has an ink header bar, underlined Chakra Petch titles, code numbers and hairline rows', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes, at 1280px
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then the header row has the ink background and paper text in label type
      expect(s.essays.headerCells.length, `${where}: column headers`).toBe(3);
      for (const cell of s.essays.headerCells) {
        expect(cell.seenBackground, `${where}: header ${cell.text} background`).toBe(p.ink);
        expect(cell.color, `${where}: header ${cell.text} colour`).toBe(p.paper);
        expectLabel(cell, `${where}: header ${cell.text}`);
      }
      expect(s.essays.rows.length, `${where}: rows`).toBeGreaterThan(0);
      // And each title link is Chakra Petch 600, ink, underlined 1px offset 3px, not signal
      for (const [i, row] of s.essays.rows.entries()) {
        const [link] = row.links;
        expect(link, `${where}: row ${i} link`).toBeDefined();
        expect(firstFamily(link.fontFamily), `${where}: row ${i} title family`).toBe('Chakra Petch');
        expect(link.fontWeight, `${where}: row ${i} title weight`).toBe('600');
        expect(link.color, `${where}: row ${i} title colour`).toBe(p.ink);
        expect(link.color, `${where}: row ${i} title not signal`).not.toBe(p.signal);
        expect(link.textDecorationLine, `${where}: row ${i} underline`).toContain('underline');
        expect(link.textDecorationThickness, `${where}: row ${i} thickness`).toBe('1px');
        expect(link.textUnderlineOffset, `${where}: row ${i} offset`).toBe('3px');
        // and keeps the underline and colour on hover
        const hovered = (await site.homeWhileHovering('post-link', i)).essays.rows[i].links[0];
        expect(hovered.color, `${where}: row ${i} hover colour`).toBe(p.ink);
        expect(hovered.textDecorationLine, `${where}: row ${i} hover underline`).toContain('underline');
        // And each number and date is set in code type
        expectType(row.numbers[0], TYPE.code, `${where}: row ${i} number`);
        expectType(row.dates[0], TYPE.code, `${where}: row ${i} date`);
      }
      // And body rows are separated by hairline rules in rule colour
      const rows = s.essays.rows;
      for (let i = 0; i < rows.length - 1; i += 1) {
        const rule = isRule(rows[i].row.ruleBottom, p.rule) || isRule(rows[i + 1].row.ruleTop, p.rule);
        expect(rule, `${where}: a hairline rule between rows ${i} and ${i + 1}`).toBe(true);
      }
    }
  }
});

// ---- AC-010-7 ---------------------------------------------------------------------------------

test('AC-010-7: the author spec sheet has an ink header and exactly five rows, and no results row', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then exactly one spec sheet appears, with a 1px solid ink border on all four sides and square corners
      expect(s.spec.count, `${where}: spec sheets`).toBe(1);
      const sheet = s.spec.sheet!;
      for (const [i, edge] of sheet.borders.entries()) {
        expect(
          [edge.style, edge.width, edge.color],
          `${where}: border ${['top', 'right', 'bottom', 'left'][i]}`,
        ).toEqual(['solid', '1px', p.ink]);
      }
      expect(sheet.radii, `${where}: radii`).toEqual(SQUARE);
      // And its header row has the ink background, paper text in label type, the title at its left and RA-01 at its right
      const header = s.spec.header;
      expect(header, `${where}: header row`).not.toBeNull();
      expect(header!.seenBackground, `${where}: header background`).toBe(p.ink);
      expect(header!.color, `${where}: header colour`).toBe(p.paper);
      expectLabel(header!, `${where}: header`);
      const texts = header!.pieces.map((piece) => piece.text);
      expect(texts, `${where}: header texts`).toEqual([SPEC_HEADER[view.lang], 'RA-01']);
      expect(header!.pieces[0].left - header!.rect.left, `${where}: title at the left edge`).toBeLessThanOrEqual(24);
      expect(header!.rect.right - header!.pieces[1].right, `${where}: RA-01 at the right edge`).toBeLessThanOrEqual(24);
      // And it has exactly five rows, in order, each a label and a value
      expect(
        s.spec.rows.map((r) => [r.labels.map((l) => l.text), r.values.map((v) => v.text)]),
        `${where}: rows`,
      ).toEqual(SPEC_ROWS[view.lang].map(([name, value]) => [[name], [value]]));
      for (const [i, r] of s.spec.rows.entries()) {
        expectLabel(r.labels[0], `${where}: row ${i} name`);
        expect(r.labels[0].color, `${where}: row ${i} name colour`).toBe(p.inkMuted);
        expectType(r.values[0], TYPE.code, `${where}: row ${i} value`);
        expect(r.values[0].color, `${where}: row ${i} value colour`).toBe(p.ink);
      }
      // And the rows are separated by hairline rules in rule colour
      for (let i = 0; i < s.spec.rows.length - 1; i += 1) {
        const rule = isRule(s.spec.rows[i].row.ruleBottom, p.rule) || isRule(s.spec.rows[i + 1].row.ruleTop, p.rule);
        expect(rule, `${where}: a hairline rule between rows ${i} and ${i + 1}`).toBe(true);
      }
      // And nothing else is in the sheet: an unmarked row would leave text outside the names and values
      expect(s.spec.strayTexts, `${where}: unmarked text in the spec sheet`).toEqual([]);
      // And no row is a results row
      for (const r of s.spec.rows) expect(r.labels[0].text, `${where}: no results row`).not.toMatch(/^RESULT/);
    }
  }
});

// ---- AC-010-8 ---------------------------------------------------------------------------------

test('AC-010-8: the essays and the spec sheet sit side by side at 1280px and stack at 390px, in at most 1240px', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    for (const view of homeViews) {
      // When a visitor opens it at 1280px
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const wide = await site.home();
      const column = wide.essays.column;
      const sheet = wide.spec.sheet;
      expect(column, `${where}: essays column`).not.toBeNull();
      expect(sheet, `${where}: spec sheet`).not.toBeNull();
      // Then the essays column and the spec sheet sit side by side, tops aligned, the essays on the left
      expect(column!.holdsHeading && column!.holdsTable && column!.holdsBlogLink, `${where}: column holds`).toBe(true);
      expect(column!.rect.right, `${where}: essays left of the sheet`).toBeLessThanOrEqual(sheet!.rect.left + 0.5);
      expect(Math.abs(column!.rect.top - sheet!.rect.top), `${where}: tops aligned`).toBeLessThanOrEqual(1);
      const ratio = column!.rect.width / sheet!.rect.width;
      expect(ratio, `${where}: width ratio ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(1.5);
      expect(ratio, `${where}: width ratio ${ratio.toFixed(2)}`).toBeLessThanOrEqual(2.5);
      // And the home content is at most 1240px, starts at the margin and lines up with the header
      const main = wide.main!;
      expect(main.rect.width, `${where}: content width`).toBeLessThanOrEqual(1240);
      expect(main.rect.left, `${where}: content left edge`).toBeCloseTo(64, 0);
      expect(wide.headerLeft, `${where}: header edge`).toBeCloseTo(main.rect.left, 0);
      // And the h1 is no wider than 24ch of its own font, and the lede no wider than 680px
      expect(wide.h1, `${where}: h1`).not.toBeNull();
      expect(wide.h1!.rect.width, `${where}: h1 width`).toBeLessThanOrEqual(24 * wide.h1!.zeroWidth + 1);
      expect(wide.lede!.rect.width, `${where}: lede width`).toBeLessThanOrEqual(680);

      // When a visitor opens it at 1600px
      await openIn(site, view, theme, 1600);
      const huge = await site.home();
      // Then the content is capped at 1240px and stays at the page margin, left-aligned like the header
      expect(huge.main!.rect.width, `${where} at 1600px: content width`).toBeLessThanOrEqual(1240);
      expect(huge.main!.rect.width, `${where} at 1600px: content width`).toBeGreaterThanOrEqual(1239);
      expect(huge.main!.rect.left, `${where} at 1600px: content left edge`).toBeCloseTo(64, 0);
      expect(huge.headerLeft, `${where} at 1600px: header edge`).toBeCloseTo(huge.main!.rect.left, 0);

      // When a visitor opens it at 390px
      await openIn(site, view, theme, 390);
      const narrow = await site.home();
      // Then the spec sheet sits below the essays column, both spanning the content width
      expect(narrow.essays.column, `${where} at 390px: essays column`).not.toBeNull();
      expect(narrow.spec.sheet, `${where} at 390px: spec sheet`).not.toBeNull();
      const n = { column: narrow.essays.column!.rect, sheet: narrow.spec.sheet!.rect, main: narrow.main!.rect };
      expect(n.sheet.top, `${where} at 390px: sheet below the essays`).toBeGreaterThanOrEqual(n.column.bottom - 0.5);
      for (const [name, rect] of [
        ['essays', n.column],
        ['sheet', n.sheet],
      ] as const) {
        expect(rect.left, `${where} at 390px: ${name} left`).toBeCloseTo(n.main.left, 0);
        expect(rect.width, `${where} at 390px: ${name} width`).toBeCloseTo(n.main.width, 0);
      }
      expect(n.main.right, `${where} at 390px: right margin`).toBeCloseTo(390 - 16, 0);
      expect(await site.scrollsHorizontally(), `${where} at 390px: horizontal scroll`).toBe(false);
    }
  }
});

// ---- AC-010-9 ---------------------------------------------------------------------------------

test('AC-010-9: the services section has a label, a heading and three numbered pieces, and no link', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given each home view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of homeViews) {
      // When a visitor opens it at 1280px
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then the services section comes after the two columns, spans the content width, with a hairline rule on top
      expect(s.services.count, `${where}: services sections`).toBe(1);
      const section = s.services.section!;
      expect(s.services.followsColumns, `${where}: after the essays and the spec sheet`).toBe(true);
      expect(section.rect.left, `${where}: left edge`).toBeCloseTo(s.main!.rect.left, 0);
      expect(section.rect.width, `${where}: width`).toBeCloseTo(s.main!.rect.width, 0);
      expect(isRule(section.borders[0], p.rule), `${where}: top border ${JSON.stringify(section.borders[0])}`).toBe(
        true,
      );
      // And it starts with a label in label type and ink-muted that is not a kicker tag, then an h2
      const label = s.services.label;
      expect(label, `${where}: label`).not.toBeNull();
      expect(label!.text, `${where}: label text`).toBe(SERVICES_LABEL[view.lang]);
      expectLabel(label!, `${where}: label`);
      expect(label!.color, `${where}: label colour`).toBe(p.inkMuted);
      expect(label!.background, `${where}: label is not a tag`).not.toBe(p.signal);
      expect(s.services.labelBeforeHeading, `${where}: label before the heading`).toBe(true);
      expect(s.services.headings.length, `${where}: headings`).toBe(1);
      expect(s.services.headings[0].text, `${where}: heading`).toBe(SERVICES_HEADING[view.lang]);
      expectType(s.services.headings[0], TYPE.h2, `${where}: heading`);
      // And it holds exactly three pieces, in order, with their duration, title and paragraph
      expect(s.services.pieces.length, `${where}: pieces`).toBe(3);
      for (const [i, part] of s.services.pieces.entries()) {
        const at = `${where}: piece ${i + 1}`;
        const expected = SERVICES[view.lang][i];
        // each with a 1px solid ink border and square corners
        for (const edge of part.piece.borders)
          expect([edge.style, edge.width, edge.color], `${at}: border`).toEqual(['solid', '1px', p.ink]);
        expect(part.piece.radii, `${at}: radii`).toEqual(SQUARE);
        // a number in a hairline circle with an ink border and no fill
        expect(part.numbers.length, `${at}: numbers`).toBe(1);
        const [number] = part.numbers;
        expect(number.text, `${at}: number`).toBe(String(i + 1));
        for (const edge of number.borders)
          expect([edge.style, edge.width, edge.color], `${at}: circle border`).toEqual(['solid', '1px', p.ink]);
        expect(number.background, `${at}: circle fill`).toBe('rgba(0, 0, 0, 0)');
        expect(Math.abs(number.rect.width - number.rect.height), `${at}: circle is square`).toBeLessThanOrEqual(1);
        for (const radius of number.radii) {
          expect(
            radius === '50%' || parseFloat(radius) >= number.rect.width / 2,
            `${at}: circle radius ${radius}`,
          ).toBe(true);
        }
        // a duration in label type and ink-muted, at the right edge, on the number's line
        expect(part.durations.length, `${at}: durations`).toBe(1);
        const [duration] = part.durations;
        expect(duration.text, `${at}: duration`).toBe(expected.duration);
        expectLabel(duration, `${at}: duration`);
        expect(duration.color, `${at}: duration colour`).toBe(p.inkMuted);
        const paddingEdge = part.piece.rect.right - parseFloat(part.piece.borders[1].width) - part.piece.paddingRight;
        expect(duration.rect.right, `${at}: duration at the right padding edge`).toBeCloseTo(paddingEdge, 0);
        const middle = (r: { top: number; bottom: number }) => (r.top + r.bottom) / 2;
        expect(Math.abs(middle(duration.rect) - middle(number.rect)), `${at}: same line`).toBeLessThanOrEqual(8);
        // an h3 title in Chakra Petch 600, sentence case
        expect(part.titles.length, `${at}: titles`).toBe(1);
        const [title] = part.titles;
        expect(title.tag, `${at}: title element`).toBe('H3');
        expect(title.text, `${at}: title`).toBe(expected.title);
        expect(firstFamily(title.fontFamily), `${at}: title family`).toBe('Chakra Petch');
        expect(title.fontWeight, `${at}: title weight`).toBe('600');
        expect(title.textTransform, `${at}: title case`).toBe('none');
        // and one paragraph in body type
        expect(part.paragraphs.length, `${at}: paragraphs`).toBe(1);
        expect(part.paragraphs[0].text, `${at}: paragraph`).toBe(expected.paragraph);
        expectType(part.paragraphs[0], TYPE.body, `${at}: paragraph`);
      }
      // And nothing else is in the section or in a piece
      expect(s.services.strayTexts, `${where}: unmarked text in the services section`).toEqual([]);
      for (const [i, part] of s.services.pieces.entries())
        expect(part.strayTexts, `${where}: piece ${i + 1} unmarked text`).toEqual([]);
      // And the section holds no link
      expect(s.services.links, `${where}: links in the services section`).toBe(0);
      // And the three pieces sit in one row with equal widths and aligned tops
      const rects = s.services.pieces.map((part) => part.piece.rect);
      expect(rects.length, `${where}: pieces`).toBe(3);
      for (const r of rects) {
        expect(Math.abs(r.top - rects[0].top), `${where}: aligned tops`).toBeLessThanOrEqual(1);
        expect(Math.abs(r.width - rects[0].width), `${where}: equal widths`).toBeLessThanOrEqual(1);
      }
      expect(rects[0].right, `${where}: pieces side by side`).toBeLessThanOrEqual(rects[1].left + 0.5);
      expect(rects[1].right, `${where}: pieces side by side`).toBeLessThanOrEqual(rects[2].left + 0.5);

      // When a visitor opens it at 390px
      await openIn(site, view, theme, 390);
      const narrow = await site.home();
      // Then the pieces are stacked in order, each spanning the content width
      const stacked = narrow.services.pieces.map((part) => part.piece.rect);
      expect(stacked.length, `${where} at 390px: pieces`).toBe(3);
      for (const [i, r] of stacked.entries()) {
        if (i > 0)
          expect(r.top, `${where} at 390px: piece ${i + 1} below piece ${i}`).toBeGreaterThanOrEqual(
            stacked[i - 1].bottom - 0.5,
          );
        expect(r.left, `${where} at 390px: piece ${i + 1} left`).toBeCloseTo(narrow.main!.rect.left, 0);
        expect(r.width, `${where} at 390px: piece ${i + 1} width`).toBeCloseTo(narrow.main!.rect.width, 0);
      }
    }
  }
});

// ---- AC-010-10 --------------------------------------------------------------------------------

const NOTCH = {
  rowFill: { fromTop: 1, fromRight: 10 },
  rowBehind: { fromTop: 1, fromRight: 3 },
  columnBehind: { fromRight: 2, fromTop: 3 },
  columnFill: { fromRight: 2, fromTop: 10 },
  topLeft: { fromLeft: 1, fromTop: 1 },
  bottomLeft: { fromLeft: 1, fromBottom: 2 },
  bottomRight: { fromRight: 2, fromBottom: 2 },
} satisfies Record<string, PixelPoint>;

function expectFooterStructure(s: HomeSnapshot, where: string) {
  // Then exactly one footer comes after main, and the caution stripe is the only element after it
  expect(s.footer.footerElements, `${where}: footer elements`).toBe(1);
  expect(s.footer.count, `${where}: site footers`).toBe(1);
  expect(s.footer.isLandmark, `${where}: contentinfo landmark`).toBe(true);
  expect(s.footer.afterMain, `${where}: after main`).toBe(true);
  expect(s.footer.leavesAfterFooter, `${where}: what follows the footer`).toEqual(['caution-stripe']);
  // And at its left it shows the unit tag and the wordmark, neither a link
  expect(s.footer.unitTags.length, `${where}: footer unit tags`).toBe(1);
  expect(s.footer.wordmarks.length, `${where}: footer wordmarks`).toBe(1);
  const [tag] = s.footer.unitTags;
  const [wordmark] = s.footer.wordmarks;
  expect(tag.textContent, `${where}: unit tag text`).toBe('RA-01');
  expect(wordmark.textContent, `${where}: wordmark text`).toBe('Rodrigo Adones');
  expect(tag.insideLink, `${where}: unit tag is not a link`).toBe(false);
  expect(wordmark.insideLink, `${where}: wordmark is not a link`).toBe(false);
}

test('AC-010-10: every page ends with a footer holding the unit tag and the wordmark, then the caution stripe', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      expectFooterStructure(s, where);
      // And the footer has a hairline top border in rule colour
      const footer = s.footer.footer!;
      expect(isRule(footer.borders[0], p.rule), `${where}: top border ${JSON.stringify(footer.borders[0])}`).toBe(true);
      // And the unit tag is `unit` type on navy with on-navy text, a chamfered top-right corner, left of the wordmark
      const [tag] = s.footer.unitTags;
      const [wordmark] = s.footer.wordmarks;
      expectType(tag, TYPE.unit, `${where}: unit tag`);
      expect(tag.letterSpacing, `${where}: unit tag letter spacing`).toBe('0.9px');
      expect(tag.background, `${where}: unit tag fill`).toBe(p.navy);
      expect(tag.color, `${where}: unit tag text colour`).toBe(p.onNavy);
      expect(tag.radii, `${where}: unit tag radii`).toEqual(SQUARE);
      const pixels = await site.footerUnitTagPixels([
        NOTCH.rowFill,
        NOTCH.rowBehind,
        NOTCH.columnBehind,
        NOTCH.columnFill,
        NOTCH.topLeft,
        NOTCH.bottomLeft,
        NOTCH.bottomRight,
      ]);
      expect(pixels, `${where}: the footer unit tag can be photographed`).not.toBeNull();
      const [rowFill, rowBehind, columnBehind, columnFill, topLeft, bottomLeft, bottomRight] = pixels!;
      expect(rowFill, `${where}: unit tag fill, 10px from the right`).toBe(p.navy);
      expect(rowBehind, `${where}: unit tag top-right corner is cut away (row)`).toBe(p.paper);
      expect(columnBehind, `${where}: unit tag top-right corner is cut away (column)`).toBe(p.paper);
      expect(columnFill, `${where}: unit tag fill, 10px down`).toBe(p.navy);
      expect([topLeft, bottomLeft, bottomRight], `${where}: unit tag other corners`).toEqual([p.navy, p.navy, p.navy]);
      expect(tag.rect.right, `${where}: unit tag left of the wordmark`).toBeLessThanOrEqual(wordmark.rect.left + 0.5);
      expect(tag.rect.top < wordmark.rect.bottom && wordmark.rect.top < tag.rect.bottom, `${where}: one line`).toBe(
        true,
      );
      expect(tag.rect.left + tag.rect.width / 2, `${where}: at the left of the footer`).toBeLessThan(
        footer.rect.left + footer.rect.width / 2,
      );
      // And the wordmark is Chakra Petch 600 in ink
      expect(firstFamily(wordmark.fontFamily), `${where}: wordmark family`).toBe('Chakra Petch');
      expect(wordmark.fontWeight, `${where}: wordmark weight`).toBe('600');
      expect(wordmark.textTransform, `${where}: wordmark case`).toBe('none');
      expect(wordmark.color, `${where}: wordmark colour`).toBe(p.ink);
      // And the header is unchanged: one home link with the unit tag and the wordmark
      const header = await site.siteHeader();
      expect(header.homeCount, `${where}: home links in the header`).toBe(1);
      expect(header.home?.unitTag?.text, `${where}: header unit tag`).toBe('RA-01');
      expect(header.home?.wordmark?.text, `${where}: header wordmark`).toBe('Rodrigo Adones');
    }
  }
});

test('AC-010-10: the English not-found page has the same footer (built file)', async ({ page }) => {
  // Given the built English not-found page
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  const site = new Site(page);
  // When its footer is read
  // Then it has the footer structure of every page
  expectFooterStructure(await site.home(), 'English not-found page');
});

// ---- AC-010-11 --------------------------------------------------------------------------------

test('AC-010-11: the footer links to the LinkedIn and GitHub profiles first, in the navigation-link style', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view, in both themes
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 1280);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then the first two footer links are LinkedIn then GitHub, with the profile targets
      // (the count, the order of the rest and the RSS link are pinned by AC-011-7)
      const profiles = s.footer.links.slice(0, PROFILES.length);
      expect(
        profiles.map((l) => [l.text, l.href]),
        `${where}: first footer links`,
      ).toEqual(PROFILES.map((l) => [l.text, l.href]));
      const footer = s.footer.footer!;
      for (const [i, link] of profiles.entries()) {
        const at = `${where}: ${link.text}`;
        expect(link.rect.left + link.rect.width / 2, `${at}: at the right of the footer`).toBeGreaterThan(
          footer.rect.left + footer.rect.width / 2,
        );
        // And each is in label type, ink-muted, not underlined, not signal, with the arrow as a character
        expectLabel(link, at);
        expect(link.color, `${at}: colour`).toBe(p.inkMuted);
        expect(link.color, `${at}: not signal`).not.toBe(p.signal);
        expect(link.textDecorationLine, `${at}: underline`).toBe('none');
        expect(link.images, `${at}: no icon`).toBe(0);
        // and ink on hover
        const hovered = (await site.homeWhileHovering('footer-link', i)).footer.links[i];
        expect(hovered.color, `${at}: hover colour`).toBe(p.ink);
        expect(hovered.textDecorationLine, `${at}: hover underline`).toBe('none');
      }
      // And no footer link is `#`, an empty URL or a placeholder host, and each profile link is https
      for (const link of s.footer.links) {
        expect(link.href ?? '', `${where}: ${link.text} target`).not.toBe('');
        expect(link.href ?? '', `${where}: ${link.text} target`).not.toMatch(/#|example|placeholder|todo|localhost/i);
      }
      for (const link of profiles) expect(link.href ?? '', `${where}: ${link.text} target`).toMatch(/^https:\/\//);
    }
  }
});

test('AC-010-11: the English not-found page has the same profile links first (built file)', async ({ page }) => {
  // Given the built English not-found page
  const built = new BuiltSite(page);
  expect(await built.openFile('en/404.html'), 'en/404.html exists').toBe(true);
  const site = new Site(page);
  // When its footer is read
  const s = await site.home();
  // Then its first two links are the same profile links
  expect(
    s.footer.links.slice(0, PROFILES.length).map((l) => [l.textContent.toUpperCase(), l.href]),
    'first footer links',
  ).toEqual(PROFILES.map((l) => [l.text, l.href]));
});

// ---- AC-010-12 --------------------------------------------------------------------------------

test('AC-010-12: at 390px the navigation wraps, nothing scrolls sideways and every link and button is at least 44px', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view at 390px, in both themes
  for (const theme of THEMES) {
    for (const view of EVERY_VIEW) {
      // When a visitor opens it
      await openIn(site, view, theme, 390);
      const where = `${view.name} in ${theme}`;
      const s = await site.home();
      // Then the page does not scroll sideways, and the navigation wraps onto more than one line
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
      expect(s.nav.length, `${where}: navigation items`).toBeGreaterThan(0);
      const lines = new Set(s.nav.map((i) => Math.round(i.rect.top)));
      expect(lines.size, `${where}: navigation lines`).toBeGreaterThan(1);
      // And every link and button in the header and the footer, and on the home views in main, is at least 44x44
      const scopes = ['header', 'footer', ...(isHomeView(view) ? ['main'] : [])] as const;
      for (const scope of scopes) {
        const targets = s.tapTargets.filter((t) => t.scope === scope);
        expect(targets.length, `${where}: links and buttons in the ${scope}`).toBeGreaterThan(0);
        const small = targets
          .filter((t) => t.width < 43.5 || t.height < 43.5)
          .map((t) => `${t.testId ?? t.text} ${Math.round(t.width)}x${Math.round(t.height)}`);
        expect(small, `${where}: ${scope} targets under 44px`).toEqual([]);
      }
      expect(
        s.tapTargets.filter((t) => t.scope === 'header').map((t) => t.testId),
        `${where}: the theme toggle is among the header targets`,
      ).toContain('theme-toggle');
    }
  }
});

// ---- AC-010-13 --------------------------------------------------------------------------------

test('AC-010-13: the text of the home content and the footer has a contrast of at least 4.5:1', async ({ page }) => {
  test.slow();
  const site = new Site(page);
  // Given each home view and the footer of every view, in both themes, at 1280px and 390px
  for (const theme of THEMES) {
    for (const width of [1280, 390]) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        const s = await site.home();
        const scopes = isHomeView(view)
          ? ['home-essays', 'author-spec-sheet', 'services', 'site-footer']
          : ['site-footer'];
        for (const scope of scopes) {
          // Then every visible text node there has a contrast ratio of at least 4.5:1 against its background
          const texts = s.contrast.filter((c) => c.scope === scope);
          expect(texts.length, `${where}: text found in ${scope}`).toBeGreaterThan(0);
          const weak = texts
            .filter((c) => !(c.ratio >= 4.5))
            .map((c) => `"${c.text}" ${c.colour} on ${c.background} = ${c.ratio.toFixed(2)}`);
          expect(weak, `${where}: ${scope} text under 4.5:1`).toEqual([]);
        }
      }
    }
  }
});

// ---- AC-010-14 --------------------------------------------------------------------------------

test('AC-010-14: from 1024px the navigation and the theme toggle sit at the right edge of the header, the home link at the left', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given every view, in both themes
  for (const theme of THEMES) {
    for (const width of [1280, 1024]) {
      for (const view of EVERY_VIEW) {
        // When a visitor opens it at 1280px, and at 1024px
        await openIn(site, view, theme, width);
        const where = `${view.name} in ${theme} at ${width}px`;
        const s = await site.home();
        // Then the home link starts at the header's left edge
        expect(s.homeLinkLeft, `${where}: home link`).not.toBeNull();
        expect(s.homeLinkLeft!, `${where}: home link left edge`).toBeCloseTo(s.headerLeft!, 0);
        // And the theme toggle, the last navigation item, ends at the header's right edge
        const last = s.nav[s.nav.length - 1];
        expect(last?.testId, `${where}: last navigation item`).toBe('theme-toggle');
        expect(Math.abs(last.rect.right - s.headerRight!), `${where}: toggle right edge`).toBeLessThanOrEqual(1);
        // And the navigation is to the right of the home link
        const wordmarkRight = (await site.siteHeader()).home!.wordmark!.rect.right;
        for (const item of s.nav) {
          expect(item.rect.left, `${where}: ${item.testId ?? item.href} right of the wordmark`).toBeGreaterThanOrEqual(
            wordmarkRight,
          );
        }
      }
    }
  }
});
