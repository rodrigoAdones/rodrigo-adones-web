import { expect, test } from '@playwright/test';
import { expectedPostPath } from './dsl/content';
import { Site, palette, type Theme } from './dsl/site';

const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');

// The rendering fixtures: the translated pair that carries the three tables at the end of the post.
const FIXTURE_POSTS = [
  {
    lang: 'es',
    slug: 'fixture-rendering',
    plainText: ['Tiempo de entrega en días', 'Despliegues por semana', 'Registro de despliegues de'],
    cellLink: { text: 'el blog', href: '/blog/', cellText: 'Más en el blog' },
    headerText: 'FUENTE (deployLog)',
  },
  {
    lang: 'en',
    slug: 'fixture-rendering-en',
    plainText: ['Lead time in days', 'Deploys per week', 'Deploy log for'],
    cellLink: { text: 'the blog', href: '/en/blog/', cellText: 'More on the blog' },
    headerText: 'SOURCE (deployLog)',
  },
] as const;

// Each post holds three tables: metrics (4 columns), wide (10 columns), links (2 columns); a header row plus body rows.
const TABLES_PER_POST = 3;
const CELLS_PER_TABLE = [12, 20, 6];
const HEADERS_PER_POST = 16;

const NUMBERS = ['12', '2026', '2026', '3', '4', '9'];
// Left-aligned first and last columns, right-aligned numeric columns in between.
const COLUMN_ALIGNMENT = ['left', 'right', 'right', 'left'];

const normaliseAlign = (value: string) => (value === 'start' ? 'left' : value);
const isMono = (family: string) => family.replace(/"/g, '').startsWith('IBM Plex Mono');
const isSans = (family: string) => family.replace(/"/g, '').startsWith('IBM Plex Sans');

test('AC-003-1: every table spans the text column, aligned with the paragraphs', async ({ page }) => {
  const site = new Site(page);
  // Given the Spanish and the English fixture posts at a 1280px-wide viewport
  await site.atViewport(1280);
  for (const { lang, slug } of FIXTURE_POSTS) {
    // When the visitor opens each post
    await site.visitPost(lang, slug);
    const tables = await site.tableEdges();
    expect(tables.length, `${slug}: the post has its three tables`).toBe(TABLES_PER_POST);
    const paragraphs = await site.paragraphEdges();
    tables.forEach((edges, i) => {
      const where = `${slug}: table ${i}`;
      // Then every table's edges equal the paragraphs' edges (within 1px)
      expect(Math.abs(edges.left - paragraphs.left), `${where}: left edge`).toBeLessThanOrEqual(1);
      expect(Math.abs(edges.right - paragraphs.right), `${where}: right edge`).toBeLessThanOrEqual(1);
      // And the first column's text starts at the paragraphs' left edge and the last column's ends within the right edge
      expect(edges.firstColumnTextLefts.length, `${where}: rows measured`).toBeGreaterThan(1);
      for (const left of edges.firstColumnTextLefts) {
        expect(Math.abs(left - paragraphs.left), `${where}: first column text start`).toBeLessThanOrEqual(1);
      }
      for (const right of edges.lastColumnTextRights) {
        expect(right, `${where}: last column text end`).toBeLessThanOrEqual(paragraphs.right + 1);
      }
    });
  }
});

test('AC-003-2: rows are separated by hairline rules in rule, with no boxes, shading or shadows', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post in the paper theme and in the ink theme
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When the visitor opens it
      await site.visitPost(lang, slug);
      const tables = await site.tableBoxes();
      expect(tables.length, `${slug} in ${theme}: the post has its three tables`).toBe(TABLES_PER_POST);
      tables.forEach((boxes, t) => {
        const where = `${slug} in ${theme}: table ${t}`;
        expect(boxes.cells.length, `${where}: cells found`).toBe(CELLS_PER_TABLE[t]);
        // Then every cell ends in a solid 1px rule in the rule colour
        for (const cell of boxes.cells) {
          const name = `${where}: ${cell.kind} cell "${cell.text}"`;
          expect(cell.borderBottom, `${name}: bottom rule`).toEqual(['1px', 'solid', p.rule]);
          // And no cell has a left, right or top border of its own
          expect(cell.borderTop[0], `${name}: top border`).toBe('0px');
          expect(cell.borderRight[0], `${name}: right border`).toBe('0px');
          expect(cell.borderLeft[0], `${name}: left border`).toBe('0px');
        }
        // And the table has no outer border
        for (const side of ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'] as const) {
          expect(boxes.table[side][0], `${where}: table ${side}`).toBe('0px');
        }
        // And every row group and every row has a border width of 0 on all four sides, so no frame or extra rule
        // can come from them through the collapsed border model
        for (const [name, box] of [
          ...boxes.headGroups.map((g) => ['thead', g] as const),
          ...boxes.bodyGroups.map((g) => ['tbody', g] as const),
          ...boxes.rows.map((r, i) => [`row ${i}`, r] as const),
        ] as const) {
          for (const side of ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'] as const) {
            expect(box[side][0], `${where}: ${name} ${side} width`).toBe('0px');
          }
        }
        // And the table, its row groups, its rows and its cells are transparent, flat and square; a table with
        // no thead or no tbody fails, so a shaded row group cannot hide behind transparent rows and cells
        expect(boxes.headGroups.length, `${where}: thead found`).toBe(1);
        expect(boxes.bodyGroups.length, `${where}: tbody found`).toBe(1);
        for (const [name, box] of [
          ['table', boxes.table],
          ...boxes.headGroups.map((g) => ['thead', g] as const),
          ...boxes.bodyGroups.map((g) => ['tbody', g] as const),
          ...boxes.rows.map((r, i) => [`row ${i}`, r] as const),
          ...boxes.cells.map((c) => [`cell "${c.text}"`, c] as const),
        ] as const) {
          expect(box.background, `${where}: ${name} background`).toBe('rgba(0, 0, 0, 0)');
          expect(box.backgroundImage, `${where}: ${name} background image`).toBe('none');
          expect(box.boxShadow, `${where}: ${name} shadow`).toBe('none');
          expect(box.radii, `${where}: ${name} radius`).toEqual(['0px', '0px', '0px', '0px']);
        }
      });
    }
  }
});

test('AC-003-3: numbers marked as code in the table use the code style, without a chip', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post in the paper theme and in the ink theme
  for (const theme of THEMES) {
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When the visitor opens it
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      const numbers = await site.numbersInTable();
      // Then every number in the table body is an inline code element in the code style
      expect(numbers.map((n) => n.text).sort(), `${where}: numbers found`).toEqual(NUMBERS);
      for (const n of numbers) {
        const name = `${where}: number ${n.text}`;
        expect(isMono(n.fontFamily), `${name}: IBM Plex Mono`).toBe(true);
        expect(n.fontSize, `${name}: size`).toBe('15px');
        expect(n.lineHeight, `${name}: line height`).toBe('24px');
        expect(n.fontWeight, `${name}: weight`).toBe('400');
        // And they have no background, border, padding or radius
        expect(n.background, `${name}: background`).toBe('rgba(0, 0, 0, 0)');
        expect(n.borders, `${name}: borders`).toEqual(['0px', '0px', '0px', '0px']);
        expect(n.paddings, `${name}: padding`).toEqual(['0px', '0px', '0px', '0px']);
        expect(n.radii, `${name}: radius`).toEqual(['0px', '0px', '0px', '0px']);
      }
    }
  }
});

test('AC-003-4: text in table body cells that is not code is set like the post body', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post
  for (const { lang, slug, plainText } of FIXTURE_POSTS) {
    // When the visitor opens it
    await site.visitPost(lang, slug);
    const texts = await site.plainTextInTableBody();
    // Then the cell text is found, in IBM Plex Sans at 18px/29px, weight 400
    for (const expected of plainText) {
      expect(
        texts.map((t) => t.text),
        `${slug}: "${expected}" is in a body cell`,
      ).toContain(expected);
    }
    for (const t of texts) {
      const name = `${slug}: "${t.text}"`;
      expect(isSans(t.fontFamily), `${name}: IBM Plex Sans`).toBe(true);
      expect(t.fontSize, `${name}: size`).toBe('18px');
      expect(t.lineHeight, `${name}: line height`).toBe('29px');
      expect(t.fontWeight, `${name}: weight`).toBe('400');
    }
  }
});

test('AC-003-5: every digit in every published table is set in the full code style', async ({ page }) => {
  const site = new Site(page);
  // Given every published post listed on the Spanish and the English blog indexes
  let tablesSeen = 0;
  let digitsSeen = 0;
  for (const lang of ['es', 'en'] as const) {
    const paths = await site.publishedPostPaths(lang);
    expect(paths.length, `${lang}: posts are listed`).toBeGreaterThan(0);
    for (const path of paths) {
      // When the visitor opens each post and looks at every table in it
      await site.visitPath(path);
      const { tables, digits } = await site.digitsInTables();
      tablesSeen += tables;
      digitsSeen += digits.length;
      // Then every text node with a digit, in header and body cells, is IBM Plex Mono at 15px/24px, weight 400, letter-spacing normal
      // (a post with no table, or with no digit in its tables, passes on its own)
      for (const d of digits) {
        const name = `${path}: ${d.cell} cell "${d.text}"`;
        expect(isMono(d.fontFamily), `${name}: IBM Plex Mono (got ${d.fontFamily})`).toBe(true);
        expect(d.fontSize, `${name}: size`).toBe('15px');
        expect(d.lineHeight, `${name}: line height`).toBe('24px');
        expect(d.fontWeight, `${name}: weight`).toBe('400');
        // And the computed letter-spacing is normal, so a header's label spacing does not leak into the number
        expect(d.letterSpacing, `${name}: letter spacing`).toBe('normal');
      }
    }
  }
  // And across the whole scan at least one table and one digit were found, so the check cannot pass vacuously
  expect(tablesSeen, 'tables found across all posts').toBeGreaterThan(0);
  expect(digitsSeen, 'digit-bearing text nodes found across all posts').toBeGreaterThan(0);
});

test('AC-003-6: header cells of every table use the label style in ink', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post in the paper theme and in the ink theme
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When the visitor opens it
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      const cells = await site.cellsOfEveryTable();
      expect(new Set(cells.map((c) => c.table)).size, `${where}: tables found`).toBe(TABLES_PER_POST);
      const headers = cells.filter((c) => c.kind === 'header');
      expect(headers.length, `${where}: header cells found`).toBe(HEADERS_PER_POST);
      // Then every header cell is label: IBM Plex Mono 12px/16px, 500, 0.96px, uppercase, in ink
      for (const h of headers) {
        const name = `${where}: table ${h.table} header "${h.text}"`;
        expect(isMono(h.fontFamily), `${name}: IBM Plex Mono`).toBe(true);
        expect(h.fontSize, `${name}: size`).toBe('12px');
        expect(h.lineHeight, `${name}: line height`).toBe('16px');
        expect(h.fontWeight, `${name}: weight`).toBe('500');
        expect(h.letterSpacing, `${name}: letter spacing`).toBe('0.96px');
        expect(h.textTransform, `${name}: uppercase`).toBe('uppercase');
        expect(h.color, `${name}: colour`).toBe(p.ink);
      }
    }
  }
});

test('AC-003-7: the columns keep the alignment the author set', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post, with left-aligned first and last columns and right-aligned numeric columns between
  for (const { lang, slug } of FIXTURE_POSTS) {
    // When the visitor opens it
    await site.visitPost(lang, slug);
    const cells = await site.tableCells();
    expect(cells.length, `${slug}: cells found`).toBe(12);
    // Then header and body cells follow their column's alignment
    for (const cell of cells) {
      expect(normaliseAlign(cell.textAlign), `${slug}: ${cell.kind} cell "${cell.text}" in column ${cell.column}`).toBe(
        COLUMN_ALIGNMENT[cell.column],
      );
    }
  }
});

test('AC-003-8: on narrow screens every table of every published post wraps inside the column and the page does not scroll sideways', async ({
  page,
}) => {
  const site = new Site(page);
  // Given every published post listed on the Spanish and the English blog indexes, at 320px and at 375px
  const paths = [...(await site.publishedPostPaths('es')), ...(await site.publishedPostPaths('en'))];
  expect(paths.length, 'posts are listed').toBeGreaterThan(0);
  let tablesSeen = 0;
  const fixtureTables: Record<string, number> = {};
  for (const width of [320, 375]) {
    await site.atViewport(width);
    for (const path of paths) {
      // When the visitor opens each post that contains at least one table
      await site.visitPath(path);
      const count = await site.tablesInPost();
      if (count === 0) continue;
      const where = `${path} at ${width}px`;
      tablesSeen += count;
      if (FIXTURE_POSTS.some((f) => expectedPostPath(f.lang, f.slug) === path))
        fixtureTables[`${path} at ${width}px`] = count;
      // Then the document is not horizontally scrollable
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
      // And no table's right edge passes the paragraphs' right edge
      const tables = await site.tableEdges();
      const paragraphs = await site.paragraphEdges();
      tables.forEach((edges, i) => {
        expect(edges.right, `${where}: table ${i} right edge`).toBeLessThanOrEqual(paragraphs.right + 1);
      });
      // And in every table every cell's full text is visible, horizontally and vertically
      expect(await site.tableCellsHidingContent(), `${where}: cells hiding content`).toEqual([]);
    }
  }
  // And at least one table was found, and both fixture posts were scanned with their three tables at both widths
  expect(tablesSeen, 'tables found across all posts').toBeGreaterThan(0);
  for (const { lang, slug } of FIXTURE_POSTS) {
    const path = expectedPostPath(lang, slug);
    for (const width of [320, 375]) {
      const entries = Object.entries(fixtureTables).filter(([k]) => k === `${path} at ${width}px`);
      expect(entries.length, `${path} at ${width}px: rendering fixture scanned`).toBe(1);
      expect(entries[0][1], `${path} at ${width}px: rendering fixture tables`).toBe(TABLES_PER_POST);
    }
  }
});

test('AC-003-9: no table uses signal, apart from links in cells', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post in the paper theme and in the ink theme
  for (const theme of THEMES) {
    for (const { lang, slug } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When the visitor opens it
      await site.visitPost(lang, slug);
      expect(await site.tablesInPost(), `${slug} in ${theme}: the post has its three tables`).toBe(TABLES_PER_POST);
      // Then no text, border or background colour in any table equals signal; links in cells keep only their
      // text and underline colour, and still have no signal background or border
      expect(await site.tableElementsUsingSignal(theme), `${slug} in ${theme}: elements using signal`).toEqual([]);
    }
  }
});

test('AC-003-11: the ten-column table fits the column on narrow screens', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post at a 320px-wide and at a 375px-wide viewport
  for (const width of [320, 375]) {
    await site.atViewport(width);
    for (const { lang, slug } of FIXTURE_POSTS) {
      // When the visitor opens it
      await site.visitPost(lang, slug);
      const where = `${slug} at ${width}px`;
      // Then the post contains one ten-column table: a header row and a body row, a number in code in every cell
      // but the first column
      expect(await site.wideTableCount(), `${where}: ten-column tables found`).toBe(1);
      const wide = await site.wideTable();
      expect(wide, `${where}: the ten-column table`).not.toBeNull();
      expect(
        wide!.rows.map((r) => r.kind),
        `${where}: rows`,
      ).toEqual(['header', 'body']);
      for (const row of wide!.rows) {
        expect(row.cells.length, `${where}: ${row.kind} row columns`).toBe(10);
        row.cells.slice(1).forEach((cell, i) => {
          expect(cell.numberInCode, `${where}: ${row.kind} cell ${i + 1} "${cell.text}" is a number in code`).toBe(
            true,
          );
        });
      }
      // And the document is not horizontally scrollable
      expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
      // And the table's right edge does not pass the paragraphs' right edge, and it is not wider than itself
      const paragraphs = await site.paragraphEdges();
      expect(wide!.right, `${where}: table right edge`).toBeLessThanOrEqual(paragraphs.right + 1);
      expect(wide!.scrollWidth, `${where}: table scroll width`).toBeLessThanOrEqual(wide!.clientWidth);
      // And every cell shows its full text, inside the cell's bounds
      expect(await site.wideTableCellsHidingContent(), `${where}: cells hiding content`).toEqual([]);
    }
  }
});

test('AC-003-12: the link in a table cell keeps the running-text link style', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post in the paper theme and in the ink theme
  for (const theme of THEMES) {
    const p = palette(theme);
    for (const { lang, slug, cellLink } of FIXTURE_POSTS) {
      await site.systemPrefers(systemFor(theme));
      // When the visitor opens it
      await site.visitPost(lang, slug);
      const where = `${slug} in ${theme}`;
      // Then the links table holds exactly one link in a body cell
      const links = await site.linksInTableCells();
      expect(links.length, `${where}: links in table cells`).toBe(1);
      const link = links[0];
      expect(link.text, `${where}: link text`).toBe(cellLink.text);
      expect(link.href, `${where}: link destination`).toBe(cellLink.href);
      // And the cell holds text besides the link, so the link does not fill the cell alone
      expect(link.cellText, `${where}: the linked cell's text`).toBe(cellLink.cellText);
      // And it looks like the post's reference link (the first link in a paragraph outside any table):
      // signal, solid 1px underline, 3px offset, same type
      const reference = await site.linkInParagraphOutsideTables();
      expect(reference, `${where}: a reference link exists outside the tables`).not.toBeNull();
      expect(reference!.isTableLink, `${where}: the reference link is not the table link`).toBe(false);
      expect(reference!.text, `${where}: the reference link text`).toBe(cellLink.text);
      expect(link.color, `${where}: colour`).toBe(p.signal);
      expect(link.textDecorationLine, `${where}: underline`).toBe('underline');
      expect(link.textDecorationStyle, `${where}: underline style`).toBe('solid');
      expect(link.textDecorationThickness, `${where}: underline thickness`).toBe('1px');
      expect(link.textUnderlineOffset, `${where}: underline offset`).toBe('3px');
      expect(link.fontFamily, `${where}: font family`).toBe(reference!.fontFamily);
      expect(link.fontSize, `${where}: font size`).toBe(reference!.fontSize);
      expect(link.lineHeight, `${where}: line height`).toBe(reference!.lineHeight);
      expect(link.fontWeight, `${where}: weight`).toBe(reference!.fontWeight);
      // And it has a transparent background and no border
      expect(link.background, `${where}: background`).toBe('rgba(0, 0, 0, 0)');
      expect(link.backgroundImage, `${where}: background image`).toBe('none');
      expect(link.borderWidths, `${where}: border widths`).toEqual(['0px', '0px', '0px', '0px']);
    }
  }
});

test('AC-003-13: the same number is as wide in a table header as in the body', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post at a 1280px-wide viewport in the paper theme
  await site.atViewport(1280);
  await site.systemPrefers('light');
  for (const { lang, slug } of FIXTURE_POSTS) {
    // When the visitor opens it
    await site.visitPost(lang, slug);
    const where = `${slug}`;
    expect(await site.tablesInPost(), `${slug}: the post has its three tables`).toBe(TABLES_PER_POST);
    // Then the metrics table's header holds a code element `2026`, and its body holds at least one
    const { inHeader, inBody } = await site.codeValueInMetricsTable('2026');
    expect(inHeader.length, `${where}: header code "2026" found`).toBeGreaterThan(0);
    expect(inBody.length, `${where}: body code "2026" found`).toBeGreaterThan(0);
    // And the header's rendered width equals the first body one's, within 0.5px
    expect(
      Math.abs(inHeader[0].width - inBody[0].width),
      `${where}: width header ${inHeader[0].width} vs body ${inBody[0].width}`,
    ).toBeLessThanOrEqual(0.5);
    // And both have a computed letter-spacing of normal
    expect(inHeader[0].letterSpacing, `${where}: header letter spacing`).toBe('normal');
    expect(inBody[0].letterSpacing, `${where}: body letter spacing`).toBe('normal');
  }
});

test('AC-003-14: code in a table header keeps the case the author wrote', async ({ page }) => {
  const site = new Site(page);
  // Given each fixture post at a 1280px-wide viewport in the paper theme
  await site.atViewport(1280);
  await site.systemPrefers('light');
  for (const { lang, slug, headerText } of FIXTURE_POSTS) {
    // When the visitor opens it
    await site.visitPost(lang, slug);
    const where = `${slug}`;
    // Then the metrics table's last header cell holds exactly one code element whose source text is deployLog
    const cell = await site.lastHeaderCellOfMetricsTable();
    expect(cell, `${where}: the metrics table has a last header cell`).not.toBeNull();
    expect(cell!.codes.length, `${where}: code elements in the last header cell`).toBe(1);
    const code = cell!.codes[0];
    expect(code.sourceText, `${where}: code source text`).toBe('deployLog');
    // And its rendered text is exactly deployLog, with no text transform
    expect(code.renderedText, `${where}: code rendered text`).toBe('deployLog');
    expect(code.textTransform, `${where}: code text transform`).toBe('none');
    // And the label text around it stays uppercase
    expect(cell!.renderedText.replace(/\s+/g, ' ').trim(), `${where}: header cell text`).toBe(headerText);
  }
});
