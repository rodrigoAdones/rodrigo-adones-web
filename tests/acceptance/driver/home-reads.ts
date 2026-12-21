// Driver: reads what a visitor sees of the home content, the navigation and the footer (F-010) in one pass.
// The reader runs inside the page; it knows the test hooks, nothing else about the markup.
// Acceptance tests use only the DSL; never this file.
import type { Page } from '@playwright/test';

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface Edge {
  style: string;
  width: string;
  color: string;
}

// What is known of one rendered element.
export interface Look {
  testId: string | null;
  tag: string;
  text: string;
  textContent: string;
  href: string | null;
  ariaCurrent: string | null;
  datetime: string | null;
  scope: string | null;
  insideLink: boolean;
  images: number;
  rect: Rect;
  // Computed values: colours as rgb(), lengths in px.
  color: string;
  background: string;
  // The colour a visitor sees behind the element: its own fill, or else that of the nearest ancestor that has one.
  seenBackground: string;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
  textTransform: string;
  letterSpacing: string;
  textDecorationLine: string;
  textDecorationThickness: string;
  textUnderlineOffset: string;
  clipPath: string;
  paddingLeft: number;
  paddingRight: number;
  radii: string[];
  // The four border edges (top, right, bottom, left).
  borders: Edge[];
  // The rule a visitor sees along the top and bottom of the element: its own border, or else the border of one of
  // its direct children (a table row draws its rules on its cells).
  ruleTop: Edge;
  ruleBottom: Edge;
  // The pieces of text the element holds, left to right, as rendered, each with its left and right edge.
  pieces: { text: string; left: number; right: number }[];
}

export interface NavItem {
  testId: string | null;
  tag: string;
  href: string | null;
  text: string;
  textContent: string;
  ariaCurrent: string | null;
  rect: Rect;
}

export interface TapTarget {
  scope: 'header' | 'footer' | 'main';
  testId: string | null;
  text: string;
  width: number;
  height: number;
}

export interface TextContrast {
  scope: string;
  text: string;
  colour: string;
  background: string;
  ratio: number;
}

export interface HomeSnapshot {
  viewportWidth: number;
  headerLeft: number | null;
  headerRight: number | null;
  homeLinkLeft: number | null;
  bodyText: string;
  main: Look | null;
  h1: (Look & { zeroWidth: number }) | null;
  lede: Look | null;
  // Elements that carry the fragment ids of the services section, and the hook each one has.
  fragmentTargets: { id: string; testId: string | null }[];
  essays: {
    column: (Look & { holdsHeading: boolean; holdsTable: boolean; holdsBlogLink: boolean }) | null;
    heading: Look | null;
    headings: number;
    postList: Look | null;
    isTable: boolean;
    headerRow: Look | null;
    headerCells: (Look & { scope: string | null })[];
    rows: {
      row: Look;
      numbers: Look[];
      links: Look[];
      tags: Look[];
      dates: Look[];
      // Every link in the row, marked or not, and text in the row outside the number, title, tags and date.
      anchors: number;
      strayTexts: string[];
    }[];
    // Text in the table outside its header cells and body rows.
    strayTexts: string[];
    blogLinks: number;
    blogLinkAfterTable: boolean;
  };
  spec: {
    count: number;
    sheet: Look | null;
    header: Look | null;
    rows: { row: Look; labels: Look[]; values: Look[] }[];
    // Text in the sheet outside its header, row names and row values (an unmarked extra row shows up here).
    strayTexts: string[];
    followsEssays: boolean;
  };
  services: {
    count: number;
    section: Look | null;
    followsColumns: boolean;
    label: Look | null;
    labelBeforeHeading: boolean;
    headings: Look[];
    links: number;
    // Text in the section outside its label, heading and pieces (an unmarked extra piece shows up here).
    strayTexts: string[];
    pieces: {
      piece: Look;
      strayTexts: string[];
      numbers: Look[];
      durations: Look[];
      titles: Look[];
      paragraphs: Look[];
    }[];
  };
  footer: {
    footerElements: number;
    count: number;
    isLandmark: boolean;
    afterMain: boolean;
    footer: Look | null;
    leavesAfterFooter: string[];
    unitTags: Look[];
    wordmarks: Look[];
    links: Look[];
  };
  nav: NavItem[];
  navWork: Look[];
  tapTargets: TapTarget[];
  contrast: TextContrast[];
}

// Runs inside the page (serialised by Playwright), so it must not use anything from this module.
function readHomeInPage(): HomeSnapshot {
  const SCOPES = ['home-essays', 'author-spec-sheet', 'services', 'site-footer'];
  const q = (root: ParentNode, id: string) => [...root.querySelectorAll(`[data-testid="${id}"]`)] as HTMLElement[];
  const first = (root: ParentNode, id: string) => q(root, id)[0] ?? null;
  const shown = (el: Element) => el.getClientRects().length > 0;
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const transparent = (c: string) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
  const rgba = (c: string): [number, number, number, number] => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return [NaN, NaN, NaN, 1];
    const [r, g, b, a] = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map(Number);
    return [r, g, b, a === undefined ? 1 : a];
  };
  const seenBackground = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const bg = getComputedStyle(e).backgroundColor;
      if (!transparent(bg)) return bg;
    }
    return 'rgb(255, 255, 255)';
  };
  const edgeOf = (cs: CSSStyleDeclaration, side: string): Edge => ({
    style: cs.getPropertyValue(`border-${side}-style`),
    width: cs.getPropertyValue(`border-${side}-width`),
    color: cs.getPropertyValue(`border-${side}-color`),
  });
  const visibleRule = (el: Element, side: 'top' | 'bottom'): Edge => {
    const own = edgeOf(getComputedStyle(el), side);
    if (own.width !== '0px' && own.style !== 'none') return own;
    for (const child of el.children) {
      const e = edgeOf(getComputedStyle(child), side);
      if (e.width !== '0px' && e.style !== 'none') return e;
    }
    return own;
  };
  const pieces = (el: Element) => {
    const out: { text: string; left: number; right: number }[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const raw = (n.textContent ?? '').trim();
      if (!raw || !n.parentElement || !shown(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      const upper = getComputedStyle(n.parentElement).textTransform === 'uppercase';
      out.push({ text: upper ? raw.toUpperCase() : raw, left: r.left, right: r.right });
    }
    return out.sort((a, b) => a.left - b.left);
  };
  const look = (el: HTMLElement): Look => {
    const cs = getComputedStyle(el);
    return {
      testId: el.getAttribute('data-testid'),
      tag: el.tagName,
      text: el.innerText?.trim() ?? '',
      textContent: (el.textContent ?? '').trim(),
      href: el.getAttribute('href'),
      ariaCurrent: el.getAttribute('aria-current'),
      datetime: el.getAttribute('datetime'),
      scope: el.getAttribute('scope'),
      insideLink: el.closest('a') !== null,
      images: el.querySelectorAll('img, svg, picture, canvas').length,
      rect: box(el),
      color: cs.color,
      background: cs.backgroundColor,
      seenBackground: seenBackground(el),
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      lineHeight: cs.lineHeight,
      fontWeight: cs.fontWeight,
      textTransform: cs.textTransform,
      letterSpacing: cs.letterSpacing,
      textDecorationLine: cs.textDecorationLine,
      textDecorationThickness: cs.textDecorationThickness,
      textUnderlineOffset: cs.textUnderlineOffset,
      clipPath: cs.clipPath,
      paddingLeft: parseFloat(cs.paddingLeft),
      paddingRight: parseFloat(cs.paddingRight),
      radii: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius],
      borders: ['top', 'right', 'bottom', 'left'].map((s) => edgeOf(cs, s)),
      ruleTop: visibleRule(el, 'top'),
      ruleBottom: visibleRule(el, 'bottom'),
      pieces: pieces(el),
    };
  };
  // Text of the elements below root that sits outside every element matching the given selectors.
  const strays = (root: Element, inside: string[]) => {
    const out: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? '').trim();
      const parent = n.parentElement;
      if (!text || !parent || !shown(parent)) continue;
      if (!parent.closest(inside.join(', '))) out.push(text);
    }
    return out;
  };
  const byId = (id: string) => `[data-testid="${id}"]`;
  const looks = (els: HTMLElement[]) => els.filter(shown).map(look);
  const firstLook = (root: ParentNode, id: string) => {
    const el = first(root, id);
    return el && shown(el) ? look(el) : null;
  };
  const follows = (a: Node | null, b: Node | null) =>
    !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  const main = document.querySelector('main') as HTMLElement | null;
  const h1El = document.querySelector('h1') as HTMLElement | null;
  let h1: HomeSnapshot['h1'] = null;
  if (h1El) {
    const cs = getComputedStyle(h1El);
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    h1 = { ...look(h1El), zeroWidth: context.measureText('0').width };
  }

  // ---- essays -------------------------------------------------------------------------------
  const columnEl = first(document, 'home-essays');
  const postListEl = first(document, 'post-list');
  const tableEl = postListEl && postListEl.tagName === 'TABLE' ? postListEl : null;
  const headRow = tableEl ? (tableEl.querySelector('thead tr') ?? tableEl.querySelector('tr')) : null;
  const bodyRows = tableEl ? ([...tableEl.querySelectorAll('tbody tr')] as HTMLElement[]) : ([] as HTMLElement[]);
  const blogLinkEls = q(document, 'blog-link');
  const essays: HomeSnapshot['essays'] = {
    column: columnEl
      ? {
          ...look(columnEl),
          holdsHeading: columnEl.querySelector('h2') !== null,
          holdsTable: columnEl.querySelector('table') !== null,
          holdsBlogLink: first(columnEl, 'blog-link') !== null,
        }
      : null,
    heading: columnEl?.querySelector('h2') ? look(columnEl.querySelector('h2') as HTMLElement) : null,
    headings: columnEl ? columnEl.querySelectorAll('h2').length : 0,
    postList: postListEl ? look(postListEl) : null,
    isTable: tableEl !== null,
    headerRow: headRow ? look(headRow as HTMLElement) : null,
    headerCells: headRow
      ? ([...headRow.querySelectorAll('th')] as HTMLElement[]).map((c) => ({
          ...look(c),
          scope: c.getAttribute('scope'),
        }))
      : [],
    rows: bodyRows.map((row) => ({
      row: look(row),
      numbers: looks(q(row, 'essay-number')),
      links: looks(q(row, 'post-link')),
      tags: looks(q(row, 'essay-tags')),
      dates: looks(q(row, 'essay-date')),
      anchors: row.querySelectorAll('a').length,
      strayTexts: strays(row, ['essay-number', 'post-link', 'essay-tags', 'essay-date'].map(byId)),
    })),
    strayTexts: tableEl ? strays(tableEl, ['th', 'tbody tr']) : [],
    blogLinks: blogLinkEls.length,
    blogLinkAfterTable: !!tableEl && blogLinkEls.length > 0 && follows(tableEl, blogLinkEls[0]),
  };

  // ---- spec sheet ---------------------------------------------------------------------------
  const sheetEls = q(document, 'author-spec-sheet');
  const sheetEl = sheetEls[0] ?? null;
  const spec: HomeSnapshot['spec'] = {
    count: sheetEls.length,
    sheet: sheetEl ? look(sheetEl) : null,
    header: sheetEl ? firstLook(sheetEl, 'spec-sheet-header') : null,
    rows: sheetEl
      ? q(sheetEl, 'spec-row')
          .filter(shown)
          .map((row) => ({ row: look(row), labels: looks(q(row, 'spec-label')), values: looks(q(row, 'spec-value')) }))
      : [],
    strayTexts: sheetEl ? strays(sheetEl, ['spec-sheet-header', 'spec-label', 'spec-value'].map(byId)) : [],
    followsEssays: follows(columnEl, sheetEl),
  };

  // ---- services -----------------------------------------------------------------------------
  const serviceEls = q(document, 'services');
  const sectionEl = serviceEls[0] ?? null;
  const labelEl = sectionEl ? first(sectionEl, 'services-label') : null;
  const headingEls = sectionEl ? ([...sectionEl.querySelectorAll('h2')] as HTMLElement[]) : [];
  const services: HomeSnapshot['services'] = {
    count: serviceEls.length,
    section: sectionEl ? look(sectionEl) : null,
    followsColumns: follows(columnEl, sectionEl) && follows(sheetEl, sectionEl),
    label: labelEl ? look(labelEl) : null,
    labelBeforeHeading: !!labelEl && headingEls.length > 0 && follows(labelEl, headingEls[0]),
    headings: headingEls.map(look),
    links: sectionEl ? sectionEl.querySelectorAll('a').length : 0,
    strayTexts: sectionEl ? strays(sectionEl, [byId('services-label'), 'h2', byId('service')]) : [],
    pieces: sectionEl
      ? q(sectionEl, 'service').map((piece) => ({
          piece: look(piece),
          strayTexts: strays(piece, [...['service-number', 'service-duration', 'service-title'].map(byId), 'p']),
          numbers: looks(q(piece, 'service-number')),
          durations: looks(q(piece, 'service-duration')),
          titles: looks(q(piece, 'service-title')),
          paragraphs: ([...piece.querySelectorAll('p')] as HTMLElement[])
            .filter((p) => !p.hasAttribute('data-testid') && shown(p))
            .map(look),
        }))
      : [],
  };

  // ---- footer -------------------------------------------------------------------------------
  const footerEls = q(document, 'site-footer');
  const footerEl = footerEls[0] ?? null;
  const leaves: string[] = [];
  if (footerEl) {
    const stripe = first(document, 'caution-stripe');
    for (const el of document.body.querySelectorAll('*')) {
      if (!follows(footerEl, el) || footerEl.contains(el)) continue;
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK'].includes(el.tagName)) continue;
      if (stripe && el !== stripe && stripe.contains(el)) continue;
      if (el !== stripe && el.children.length > 0) continue;
      leaves.push(el.getAttribute('data-testid') ?? el.tagName.toLowerCase());
    }
  }
  const footer: HomeSnapshot['footer'] = {
    footerElements: document.querySelectorAll('footer').length,
    count: footerEls.length,
    isLandmark:
      !!footerEl && footerEl.tagName === 'FOOTER' && footerEl.closest('main, article, section, aside, nav') === null,
    afterMain: follows(main, footerEl),
    footer: footerEl ? look(footerEl) : null,
    leavesAfterFooter: leaves,
    unitTags: looks(footerEl ? q(footerEl, 'footer-unit-tag') : []),
    wordmarks: looks(footerEl ? q(footerEl, 'footer-wordmark') : []),
    // every anchor in the footer, marked or not
    links: looks(footerEl ? ([...footerEl.querySelectorAll('a')] as HTMLElement[]) : []),
  };

  // ---- navigation, tap targets, contrast ----------------------------------------------------
  const navEl = document.querySelector('header nav, [role="banner"] nav');
  const nav: NavItem[] = navEl
    ? ([...navEl.querySelectorAll('a, button')] as HTMLElement[]).filter(shown).map((el) => ({
        testId: el.getAttribute('data-testid'),
        tag: el.tagName,
        href: el.getAttribute('href'),
        text: el.innerText.trim(),
        textContent: (el.textContent ?? '').trim(),
        ariaCurrent: el.getAttribute('aria-current'),
        rect: box(el),
      }))
    : [];

  const tapTargets: TapTarget[] = [];
  for (const [scope, root] of [
    ['header', document.querySelector('header, [role="banner"]')],
    ['footer', footerEl ?? document.querySelector('footer')],
    ['main', main],
  ] as const) {
    if (!root) continue;
    for (const el of root.querySelectorAll('a, button')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      tapTargets.push({
        scope,
        testId: el.getAttribute('data-testid'),
        text: ((el as HTMLElement).innerText ?? el.textContent ?? '').trim(),
        width: r.width,
        height: r.height,
      });
    }
  }

  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const over = (top: number[], alpha: number, under: number[]) => top.map((v, i) => v * alpha + under[i] * (1 - alpha));
  const flatBackground = (el: Element): number[] => {
    const layers: [number, number, number, number][] = [];
    for (let e: Element | null = el; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1) break;
    }
    let result = [255, 255, 255];
    for (const [r, g, b, a] of layers.reverse()) result = over([r, g, b], a, result);
    return result;
  };
  const contrast: TextContrast[] = [];
  for (const scope of SCOPES) {
    for (const root of q(document, scope)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = (n.textContent ?? '').trim();
        const parent = n.parentElement;
        if (!text || !parent || !shown(parent)) continue;
        const cs = getComputedStyle(parent);
        if (cs.visibility !== 'visible') continue;
        const background = flatBackground(parent);
        const [r, g, b, a] = rgba(cs.color);
        const foreground = over([r, g, b], a, background);
        const l1 = luminance(foreground);
        const l2 = luminance(background);
        contrast.push({
          scope,
          text,
          colour: cs.color,
          background: `rgb(${background.map(Math.round).join(', ')})`,
          ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05),
        });
      }
    }
  }

  const lede = first(document, 'lede');
  return {
    viewportWidth: document.documentElement.clientWidth,
    headerLeft: document.querySelector('header, [role="banner"]')?.getBoundingClientRect().left ?? null,
    headerRight: document.querySelector('header, [role="banner"]')?.getBoundingClientRect().right ?? null,
    homeLinkLeft: first(document, 'site-home')?.getBoundingClientRect().left ?? null,
    bodyText: document.body.innerText,
    main: main ? look(main) : null,
    h1,
    lede: lede ? look(lede) : null,
    fragmentTargets: ['trabaja-conmigo', 'work-with-me'].flatMap((id) =>
      [...document.querySelectorAll(`[id="${id}"]`)].map((el) => ({ id, testId: el.getAttribute('data-testid') })),
    ),
    essays,
    spec,
    services,
    footer,
    nav,
    navWork: looks(q(document, 'nav-work')),
    tapTargets,
    contrast,
  };
}

export async function readHome(page: Page): Promise<HomeSnapshot> {
  return page.evaluate(readHomeInPage);
}
