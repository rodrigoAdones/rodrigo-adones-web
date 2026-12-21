// Driver: the only layer that knows how to talk to the system (a browser).
// If the way the site is served changes, only this file changes.
import type { Locator, Page } from '@playwright/test';
import { readHome, type HomeSnapshot } from './home-reads';

export type { HomeSnapshot };

export type ColourScheme = 'dark' | 'light' | 'no-preference';
export type Style = Record<string, string>;

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

// A pixel of a screenshot, measured from its edges (whole pixels), or (for page crops) given in page coordinates.
export interface PixelPoint {
  fromLeft?: number;
  fromRight?: number;
  fromTop?: number;
  fromBottom?: number;
  x?: number;
  y?: number;
}

export interface LinkSnapshot {
  text: string;
  href: string | null;
  ariaCurrent: string | null;
  color: string;
  textDecorationLine: string;
  textDecorationThickness: string;
  textUnderlineOffset: string;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
  textTransform: string;
  letterSpacing: string;
}

export interface FocusedElement {
  tag: string;
  testId: string | null;
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
  outlineOffset: string;
}

export interface ToggleWord {
  text: string;
  rect: Rect;
  color: string;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: string;
  textTransform: string;
  letterSpacing: string;
}

export interface ToggleTrack {
  rect: Rect;
  borders: { side: string; style: string; width: string; color: string }[];
  background: string;
  backgroundImage: string;
  radii: string[];
  // Space between the border and the content box, per side.
  padding: { left: number; right: number; top: number; bottom: number };
  // The colour a visitor sees inside the track: its own fill, or else that of the nearest ancestor that has one.
  interiorBackground: string;
}

export interface ToggleKnob {
  rect: Rect;
  background: string;
  borders: { side: string; style: string; width: string; color: string }[];
  radii: string[];
  insideTrackElement: boolean;
}

// What a visitor sees of the theme toggle: its rendered text and the boxes and colours of its parts.
export interface ToggleLook {
  text: string;
  button: Rect;
  viewportWidth: number;
  pressed: string | null;
  light: ToggleWord | null;
  dark: ToggleWord | null;
  track: ToggleTrack | null;
  knob: ToggleKnob | null;
}

export interface ToggleAudit {
  elements: {
    name: string;
    signalProperties: string[];
    boxShadow: string;
    textShadow: string;
    backgroundImage: string;
    radii: string[];
    generatedContent: string[];
  }[];
  forbiddenElements: number;
  text: string;
}

export interface TogglePlacement {
  togglesInNavigation: number;
  togglesInPage: number;
  tag: string | null;
  type: string | null;
  lastItem: boolean;
  afterLanguageSwitch: boolean;
}

// Runs inside the page (serialised by Playwright), so it must not use anything from this module.
function readToggleLookInPage(): ToggleLook | null {
  const button = document.querySelector('[data-testid="theme-toggle"]') as HTMLElement | null;
  if (!button) return null;
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const radii = (cs: CSSStyleDeclaration) => [
    cs.borderTopLeftRadius,
    cs.borderTopRightRadius,
    cs.borderBottomLeftRadius,
    cs.borderBottomRightRadius,
  ];
  const find = (id: string) => button.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
  const word = (id: string) => {
    const el = find(id);
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      text: el.innerText,
      rect: box(el),
      color: cs.color,
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      lineHeight: cs.lineHeight,
      fontWeight: cs.fontWeight,
      textTransform: cs.textTransform,
      letterSpacing: cs.letterSpacing,
    };
  };
  const trackEl = find('theme-toggle-track');
  const knobEl = find('theme-toggle-knob');
  let track = null;
  if (trackEl) {
    const cs = getComputedStyle(trackEl);
    track = {
      rect: box(trackEl),
      borders: [
        { side: 'top', style: cs.borderTopStyle, width: cs.borderTopWidth, color: cs.borderTopColor },
        { side: 'right', style: cs.borderRightStyle, width: cs.borderRightWidth, color: cs.borderRightColor },
        { side: 'bottom', style: cs.borderBottomStyle, width: cs.borderBottomWidth, color: cs.borderBottomColor },
        { side: 'left', style: cs.borderLeftStyle, width: cs.borderLeftWidth, color: cs.borderLeftColor },
      ],
      background: cs.backgroundColor,
      backgroundImage: cs.backgroundImage,
      radii: radii(cs),
      padding: {
        left: parseFloat(cs.paddingLeft),
        right: parseFloat(cs.paddingRight),
        top: parseFloat(cs.paddingTop),
        bottom: parseFloat(cs.paddingBottom),
      },
      interiorBackground: (() => {
        for (let el: Element | null = trackEl; el; el = el.parentElement) {
          const bg = getComputedStyle(el).backgroundColor;
          if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
        }
        return 'rgba(0, 0, 0, 0)';
      })(),
    };
  }
  let knob = null;
  if (knobEl) {
    const cs = getComputedStyle(knobEl);
    knob = {
      rect: box(knobEl),
      background: cs.backgroundColor,
      borders: [
        { side: 'top', style: cs.borderTopStyle, width: cs.borderTopWidth, color: cs.borderTopColor },
        { side: 'right', style: cs.borderRightStyle, width: cs.borderRightWidth, color: cs.borderRightColor },
        { side: 'bottom', style: cs.borderBottomStyle, width: cs.borderBottomWidth, color: cs.borderBottomColor },
        { side: 'left', style: cs.borderLeftStyle, width: cs.borderLeftWidth, color: cs.borderLeftColor },
      ],
      radii: radii(cs),
      insideTrackElement: !!trackEl && trackEl.contains(knobEl),
    };
  }
  return {
    text: button.innerText,
    button: box(button),
    viewportWidth: document.documentElement.clientWidth,
    pressed: button.getAttribute('aria-pressed'),
    light: word('theme-toggle-light'),
    dark: word('theme-toggle-dark'),
    track,
    knob,
  };
}

function auditToggleInPage(signal: string): ToggleAudit | null {
  const button = document.querySelector('[data-testid="theme-toggle"]') as HTMLElement | null;
  if (!button) return null;
  const props = [
    'color',
    'backgroundColor',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'outlineColor',
    'textDecorationColor',
  ] as const;
  const elements = [button, ...button.querySelectorAll('*')].map((el) => {
    const cs = getComputedStyle(el);
    return {
      name: el.getAttribute('data-testid') ?? el.tagName.toLowerCase(),
      signalProperties: props.filter((p) => cs[p] === signal),
      boxShadow: cs.boxShadow,
      textShadow: cs.textShadow,
      backgroundImage: cs.backgroundImage,
      radii: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius],
      generatedContent: ['::before', '::after']
        .map((pseudo) => getComputedStyle(el, pseudo).content)
        .filter((content) => content !== 'none' && content !== 'normal'),
    };
  });
  return {
    elements,
    forbiddenElements: button.querySelectorAll('img, svg, picture, canvas, object').length,
    text: button.innerText,
  };
}

const LINK_PROPS = [
  'color',
  'text-decoration-line',
  'text-decoration-thickness',
  'text-underline-offset',
  'font-family',
  'font-size',
  'line-height',
  'font-weight',
  'text-transform',
  'letter-spacing',
] as const;

// Hooks of elements that may be paragraphs but are set in their own type style (label or code), not in body.
const NOT_BODY = [
  'kicker',
  'lede',
  'services-label',
  'service-number',
  'service-duration',
  'essay-number',
  'essay-tags',
  'essay-date',
  'spec-sheet-header',
  'spec-label',
  'spec-value',
];

export class BrowserDriver {
  private readonly requests: { url: string; type: string }[] = [];
  private readonly errors: string[] = [];
  private siteOrigin: string | null = null;

  constructor(private readonly page: Page) {
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) this.requests.push({ url: request.url(), type: request.resourceType() });
    });
    page.on('pageerror', (error) => this.errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      if (message.location().url.endsWith('/favicon.ico')) return;
      this.errors.push(`console: ${message.text()}`);
    });
  }

  // ---- navigation and environment -------------------------------------------------------------

  async open(path: string): Promise<number | null> {
    const response = await this.page.goto(path);
    if (!this.siteOrigin) this.siteOrigin = new URL(this.page.url()).origin;
    return response?.status() ?? null;
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  async setViewportWidth(width: number): Promise<void> {
    await this.page.setViewportSize({ width, height: 900 });
  }

  async emulateColourScheme(scheme: ColourScheme): Promise<void> {
    await this.page.emulateMedia({ colorScheme: scheme });
  }

  async markDocument(): Promise<void> {
    await this.page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));
  }

  async documentIsMarked(): Promise<boolean> {
    return this.page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept === true);
  }

  async emulateForcedColours(active: boolean): Promise<void> {
    await this.page.emulateMedia({ forcedColors: active ? 'active' : 'none' });
  }

  async refuseStorage(mode: 'property' | 'methods'): Promise<void> {
    await this.page.addInitScript((m) => {
      const refuse = () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      };
      if (m === 'property') {
        Object.defineProperty(window, 'localStorage', { configurable: true, get: refuse });
      } else {
        Storage.prototype.getItem = refuse;
        Storage.prototype.setItem = refuse;
      }
    }, mode);
  }

  async recordThemeAttribute(): Promise<void> {
    await this.page.addInitScript(() => {
      type Mutation = { oldValue: string | null; value: string | null };
      const record = { atBody: '__unset__', mutations: [] as Mutation[] };
      const w = window as unknown as {
        __themeRecord: typeof record;
        __themeObserver: MutationObserver | null;
      };
      w.__themeRecord = record;
      const collect = (records: MutationRecord[]) => {
        for (const r of records) {
          record.mutations.push({
            oldValue: r.oldValue,
            value: (r.target as Element).getAttribute('data-theme'),
          });
        }
      };
      let attributes: MutationObserver | null = null;
      w.__themeObserver = null;
      const check = () => {
        const html = document.documentElement;
        if (html && !attributes) {
          attributes = new MutationObserver(collect);
          w.__themeObserver = attributes;
          attributes.observe(html, { attributes: true, attributeFilter: ['data-theme'], attributeOldValue: true });
          // An attribute already present when the observer starts is a change nobody can see the old value of.
          if (html.hasAttribute('data-theme')) {
            record.mutations.push({ oldValue: null, value: html.getAttribute('data-theme') });
          }
        }
        if (html && document.body && record.atBody === '__unset__') {
          record.atBody = html.getAttribute('data-theme') ?? '__none__';
        }
      };
      new MutationObserver(check).observe(document, { childList: true, subtree: true });
      check();
    });
  }

  async themeAttributeWhenBodyAppeared(): Promise<string | null> {
    const value = await this.page.evaluate(
      () => (window as unknown as { __themeRecord: { atBody: string } }).__themeRecord.atBody,
    );
    if (value === '__unset__') throw new Error('The theme recorder never saw <body> appear');
    return value === '__none__' ? null : value;
  }

  // Every change of data-theme on <html> since the start of the navigation, including undone ones.
  async themeAttributeMutations(): Promise<{ oldValue: string | null; value: string | null }[]> {
    return this.page.evaluate(() => {
      const w = window as unknown as {
        __themeRecord: { mutations: { oldValue: string | null; value: string | null }[] };
        __themeObserver: MutationObserver | null;
      };
      for (const r of w.__themeObserver?.takeRecords() ?? []) {
        w.__themeRecord.mutations.push({
          oldValue: r.oldValue,
          value: (r.target as Element).getAttribute('data-theme'),
        });
      }
      return w.__themeRecord.mutations;
    });
  }

  async htmlAttribute(name: string): Promise<string | null> {
    return this.page.locator('html').getAttribute(name);
  }

  async readStorage(key: string): Promise<string | null> {
    return this.page.evaluate((k) => {
      try {
        return window.localStorage.getItem(k);
      } catch {
        return null;
      }
    }, key);
  }

  async writeStorage(key: string, value: string): Promise<void> {
    // Storage needs a real origin: go to the site first when nothing is open yet.
    if (this.page.url() === 'about:blank') await this.open('/');
    await this.page.evaluate(([k, v]) => window.localStorage.setItem(k, v), [key, value]);
  }

  async eraseStorage(key: string): Promise<void> {
    if (this.page.url() === 'about:blank') await this.open('/');
    await this.page.evaluate((k) => window.localStorage.removeItem(k), key);
  }

  consoleErrors(): string[] {
    return [...this.errors];
  }

  // ---- network ----------------------------------------------------------------------------------

  requestOrigins(): string[] {
    return [...new Set(this.requests.map((r) => new URL(r.url).origin))];
  }

  fontRequestUrls(): string[] {
    return this.requests.filter((r) => r.type === 'font').map((r) => r.url);
  }

  ownOrigin(): string {
    if (!this.siteOrigin) throw new Error('No page has been opened yet');
    return this.siteOrigin;
  }

  // Loads the face for the request, then looks for a declared face that really covers it: same family,
  // same declared style, a declared weight (single value or range) that includes the weight, status loaded.
  // The browser substituting another face does not count.
  async declaredFaceFor(family: string, weight: number, style: 'normal' | 'italic') {
    return this.page.evaluate(
      async ([f, w, s]) => {
        await document.fonts.load(`${s} ${w} 16px "${f}"`, 'Hola ñ');
        const target = Number(w);
        const unquote = (v: string) => v.trim().replace(/^["']|["']$/g, '');
        const covers = (declared: string) => {
          const words: Record<string, number> = { normal: 400, bold: 700 };
          const nums = declared
            .trim()
            .split(/\s+/)
            .map((x) => words[x] ?? Number(x));
          const [min, max] = nums.length === 1 ? [nums[0], nums[0]] : [nums[0], nums[1]];
          return min <= target && target <= max;
        };
        const loadedFaces = [...document.fonts].filter(
          (face) => unquote(face.family) === f && face.style === s && covers(face.weight) && face.status === 'loaded',
        ).length;
        const urls: string[] = [];
        for (const sheet of [...document.styleSheets]) {
          let rules: CSSRule[];
          try {
            rules = [...sheet.cssRules];
          } catch {
            continue;
          }
          for (const rule of rules) {
            if (!(rule instanceof CSSFontFaceRule)) continue;
            const style2 = rule.style.getPropertyValue('font-style').trim() || 'normal';
            const weight2 = rule.style.getPropertyValue('font-weight').trim() || 'normal';
            if (unquote(rule.style.getPropertyValue('font-family')) !== f || style2 !== s || !covers(weight2)) continue;
            for (const m of rule.style.getPropertyValue('src').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
              urls.push(new URL(m[1], sheet.href ?? location.href).href);
            }
          }
        }
        return { loadedFaces, urls };
      },
      [family, String(weight), style] as const,
    );
  }

  // ---- generic reading --------------------------------------------------------------------------

  private async styles(locator: Locator, props: readonly string[]): Promise<Style> {
    return locator.evaluate(
      (el, names) => {
        const cs = getComputedStyle(el);
        return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n)]));
      },
      [...props],
    );
  }

  private async rectOf(locator: Locator): Promise<Rect> {
    return locator.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    });
  }

  async documentLang(): Promise<string | null> {
    return this.page.locator('html').getAttribute('lang');
  }

  async textOf(testId: string): Promise<string> {
    return (await this.page.getByTestId(testId).first().textContent())?.trim() ?? '';
  }

  async renderedTextOf(testId: string): Promise<string> {
    return (await this.page.getByTestId(testId).first().innerText({ timeout: 5000 })).trim();
  }

  async textsOf(testId: string): Promise<string[]> {
    return (await this.page.getByTestId(testId).allTextContents()).map((s) => s.trim());
  }

  async hrefOf(testId: string): Promise<string | null> {
    return this.page.getByTestId(testId).first().getAttribute('href');
  }

  async click(testId: string): Promise<void> {
    await this.page.getByTestId(testId).first().click();
  }

  async documentTitle(): Promise<string> {
    return this.page.title();
  }

  // The text of the main landmark with the post list left out (its titles come from real posts).
  async mainTextWithoutPostList(): Promise<string> {
    return this.page.locator('main').evaluate((main) => {
      const copy = main.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[data-testid="post-list"]').forEach((el) => el.remove());
      return copy.textContent ?? '';
    });
  }

  // The lede and how it sits under the page title; null when the page has no lede.
  async ledeLook() {
    const count = await this.page.getByTestId('lede').count();
    if (count === 0) return null;
    return this.page.evaluate((n) => {
      const lede = document.querySelector('[data-testid="lede"]') as HTMLElement;
      const h1 = document.querySelector('h1');
      const cs = getComputedStyle(lede);
      const r = lede.getBoundingClientRect();
      const h = h1?.getBoundingClientRect();
      return {
        count: n,
        tag: lede.tagName,
        text: lede.innerText.trim(),
        followsTitle: !!h1 && h1.nextElementSibling === lede,
        belowTitle: !!h && r.top >= h.bottom - 0.5,
        left: r.left,
        titleLeft: h ? h.left : null,
        width: r.width,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        fontWeight: cs.fontWeight,
        fontStyle: cs.fontStyle,
        textTransform: cs.textTransform,
        color: cs.color,
      };
    }, count);
  }

  // Whether the link to the blog comes after the post list in the document, and how many of each there are.
  async blogLinkPlacement() {
    return this.page.evaluate(() => {
      const links = document.querySelectorAll('[data-testid="blog-link"]');
      const list = document.querySelector('[data-testid="post-list"]');
      const link = links[0] ?? null;
      return {
        links: links.length,
        afterPostList: !!link && !!list && !!(list.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING),
      };
    });
  }

  async heading(): Promise<string> {
    return (await this.page.locator('h1').first().textContent())?.trim() ?? '';
  }

  currentPath(): string {
    return new URL(this.page.url()).pathname;
  }

  // ---- theme ------------------------------------------------------------------------------------

  async pageColours(): Promise<{ background: string; text: string }> {
    const html = await this.styles(this.page.locator('html'), ['background-color']);
    const body = await this.styles(this.page.locator('body'), ['background-color', 'color']);
    const transparent = (c: string) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
    return {
      background: transparent(body['background-color']) ? html['background-color'] : body['background-color'],
      text: body['color'],
    };
  }

  async metadataColours(): Promise<string[]> {
    // The kicker and the date inside the kicker tag are set on `signal`, so they are not metadata; any other kicker or date is.
    const kickers = await this.page
      .getByTestId('kicker')
      .evaluateAll((els) =>
        els.filter((e) => !e.closest('[data-testid="kicker-tag"]')).map((e) => getComputedStyle(e).color),
      );
    // The post date inside the kicker tag is kicker text, also on `signal`.
    const times = await this.page
      .locator('time')
      .evaluateAll((els) =>
        els.filter((e) => !e.closest('[data-testid="kicker-tag"]')).map((e) => getComputedStyle(e).color),
      );
    return [...kickers, ...times];
  }

  // ---- theme toggle -----------------------------------------------------------------------------

  async toggleState(): Promise<{ visible: boolean; role: string | null; name: string | null; pressed: string | null }> {
    const toggle = this.page.getByTestId('theme-toggle');
    if ((await toggle.count()) === 0) return { visible: false, role: null, name: null, pressed: null };
    const visible = await toggle.first().isVisible();
    const snapshot = await toggle.first().ariaSnapshot({ timeout: 5000 });
    return {
      visible,
      role: snapshot.match(/^- (\w+)/)?.[1] ?? null,
      name: snapshot.match(/^- \w+ "([^"]*)"/)?.[1] ?? null,
      pressed: await toggle.first().getAttribute('aria-pressed'),
    };
  }

  async activateToggle(how: 'click' | 'Enter' | 'Space'): Promise<void> {
    const toggle = this.page.getByTestId('theme-toggle').first();
    if (how === 'click') {
      await toggle.click({ timeout: 5000 });
      return;
    }
    const focused = await toggle.evaluate((el) => el === document.activeElement);
    if (!focused) await toggle.focus({ timeout: 5000 });
    await this.page.keyboard.press(how === 'Space' ? 'Space' : 'Enter');
  }

  async tabUntilToggleFocused(): Promise<boolean> {
    return this.tabUntil({ testId: 'theme-toggle', href: null });
  }

  async tabUntilLinkFocused(href: string): Promise<boolean> {
    return this.tabUntil({ testId: null, href });
  }

  private async tabUntil(target: { testId: string | null; href: string | null }): Promise<boolean> {
    await this.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (let i = 0; i < 40; i += 1) {
      await this.page.keyboard.press('Tab');
      const found = await this.page.evaluate((t) => {
        const el = document.activeElement;
        if (!el) return false;
        if (t.testId !== null) return el.getAttribute('data-testid') === t.testId;
        return el.tagName === 'A' && el.getAttribute('href') === t.href;
      }, target);
      if (found) return true;
    }
    return false;
  }

  async focusedElement(): Promise<FocusedElement> {
    return this.page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return {
        tag: el.tagName,
        testId: el.getAttribute('data-testid'),
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
        outlineColor: cs.outlineColor,
        outlineOffset: cs.outlineOffset,
      };
    });
  }

  async tabThroughEverything(): Promise<FocusedElement[]> {
    await this.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const seen = new Set<string>();
    const result: FocusedElement[] = [];
    for (let i = 0; i < 60; i += 1) {
      await this.page.keyboard.press('Tab');
      const key = await this.page.evaluate(() => {
        const all = [...document.querySelectorAll('*')];
        return document.activeElement === document.body ? 'body' : String(all.indexOf(document.activeElement!));
      });
      if (key === 'body' || seen.has(key)) break;
      seen.add(key);
      result.push(await this.focusedElement());
    }
    return result;
  }

  // ---- theme toggle parts -----------------------------------------------------------------------

  async toggleLook(): Promise<ToggleLook | null> {
    return this.page.evaluate(readToggleLookInPage);
  }

  // Call before visiting. Records how the toggle looks in the first animation frame after it exists, using a
  // frame callback registered before any page script runs. Until that frame has been read, the browser also
  // holds back every script write of aria-pressed on the toggle, as a slow script would, so a look that only
  // follows aria-pressed is caught instead of being rescued by a script that happened to run first.
  async watchToggleFirstFrame(): Promise<void> {
    await this.page.addInitScript((source) => {
      const read = new Function(`return (${source})`)() as () => unknown;
      const w = window as unknown as { __toggleFirstFrame: unknown };
      w.__toggleFirstFrame = null;
      let recorded = false;
      let armed = false;
      const held: (() => void)[] = [];
      const isToggle = (el: unknown) => el instanceof Element && el.getAttribute('data-testid') === 'theme-toggle';
      const originalSet = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (name: string, value: string) {
        if (!recorded && name.toLowerCase() === 'aria-pressed' && isToggle(this)) {
          held.push(() => originalSet.call(this, name, value));
          return;
        }
        return originalSet.call(this, name, value);
      };
      const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'ariaPressed');
      if (descriptor?.set) {
        const originalProperty = descriptor.set;
        Object.defineProperty(Element.prototype, 'ariaPressed', {
          ...descriptor,
          set(value: string | null) {
            if (!recorded && isToggle(this)) {
              held.push(() => originalProperty.call(this, value));
              return;
            }
            originalProperty.call(this, value);
          },
        });
      }
      const arm = () => {
        if (armed || !document.querySelector('[data-testid="theme-toggle"]')) return;
        armed = true;
        requestAnimationFrame(() => {
          w.__toggleFirstFrame = read();
          recorded = true;
          for (const apply of held.splice(0)) apply();
        });
      };
      new MutationObserver(arm).observe(document, { childList: true, subtree: true });
      arm();
    }, readToggleLookInPage.toString());
  }

  async toggleLookAtFirstFrame(): Promise<ToggleLook | null> {
    await this.page.waitForFunction(
      () => (window as unknown as { __toggleFirstFrame: unknown }).__toggleFirstFrame !== null,
      undefined,
      { timeout: 5000 },
    );
    return this.page.evaluate(() => (window as unknown as { __toggleFirstFrame: ToggleLook }).__toggleFirstFrame);
  }

  async toggleAudit(signal: string): Promise<ToggleAudit | null> {
    return this.page.evaluate(auditToggleInPage, signal);
  }

  async togglePlacement(): Promise<TogglePlacement> {
    return this.page.evaluate(() => {
      const inNav = [...document.querySelectorAll('header nav [data-testid="theme-toggle"]')];
      const toggle = inNav[0] ?? null;
      const nav = toggle?.closest('nav') ?? null;
      const items = nav ? [...nav.children].filter((c) => !['SCRIPT', 'STYLE'].includes(c.tagName)) : [];
      const language = items.findIndex((c) => c.getAttribute('data-testid') === 'lang-switch');
      return {
        togglesInNavigation: inNav.length,
        togglesInPage: document.querySelectorAll('[data-testid="theme-toggle"]').length,
        tag: toggle?.tagName ?? null,
        type: toggle?.getAttribute('type') ?? null,
        lastItem: !!toggle && items[items.length - 1] === toggle,
        afterLanguageSwitch: !!toggle && language >= 0 && language < items.indexOf(toggle),
      };
    });
  }

  async hoverToggle(): Promise<void> {
    await this.page.getByTestId('theme-toggle').first().hover({ timeout: 5000 });
  }

  async pointerAwayFromEverything(): Promise<void> {
    await this.page.mouse.move(0, 0);
  }

  // ---- type -------------------------------------------------------------------------------------

  private typographyLocator(kind: string): Locator {
    switch (kind) {
      case 'body paragraph':
        // Paragraph-like parts of the home content that have their own type style are not body paragraphs.
        return this.page.locator('main p' + NOT_BODY.map((id) => `:not([data-testid="${id}"])`).join(''));
      case 'post title':
      case 'page title':
        return this.page.locator('h1');
      case 'section heading':
        return this.page.locator('main h2');
      case 'kicker':
        return this.page.getByTestId('kicker');
      case 'navigation item':
        return this.page.getByRole('navigation').locator('a, button');
      default:
        throw new Error(`Unknown text kind: ${kind}`);
    }
  }

  async typographyOf(kind: string) {
    const locator = this.typographyLocator(kind);
    return locator.evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        return {
          text: (el.textContent ?? '').trim(),
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          fontWeight: cs.fontWeight,
          textTransform: cs.textTransform,
          letterSpacing: cs.letterSpacing,
          color: cs.color,
        };
      }),
    );
  }

  // ---- layout -----------------------------------------------------------------------------------

  async textColumn() {
    const main = this.page.getByRole('main');
    const rect = await this.rectOf(main);
    const style = await this.styles(main, ['text-align']);
    return { width: rect.width, left: rect.left, right: rect.right, textAlign: style['text-align'] };
  }

  async headerLeftEdge(): Promise<number> {
    return (await this.rectOf(this.page.getByRole('banner').first())).left;
  }

  // Everything the home content, the navigation and the footer show, read in one pass. With a hook and a position,
  // the pointer rests on that element while it is read (to see its hover state).
  async homeSnapshot(hover?: { testId: string; index: number }): Promise<HomeSnapshot> {
    if (hover) await this.page.getByTestId(hover.testId).nth(hover.index).hover({ timeout: 5000 });
    const snapshot = await readHome(this.page);
    if (hover) await this.pointerAwayFromEverything();
    return snapshot;
  }

  // Follows the work-with-me link of the navigation, then waits until the page has moved to a fragment.
  async followNavWork(): Promise<void> {
    await this.page.getByTestId('nav-work').first().click({ timeout: 5000 });
    await this.page.waitForURL((url) => url.hash.length > 1, { timeout: 5000 });
  }

  currentHash(): string {
    return new URL(this.page.url()).hash;
  }

  // True when the top edge of the element is inside the viewport, once any scrolling has settled.
  async topEdgeInView(testId: string): Promise<boolean> {
    try {
      await this.page.waitForFunction(
        (id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          if (!el) return false;
          const top = el.getBoundingClientRect().top;
          return top >= -1 && top < window.innerHeight;
        },
        testId,
        { timeout: 3000 },
      );
      return true;
    } catch {
      return false;
    }
  }

  async scrollsHorizontally(): Promise<boolean> {
    return this.page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  }

  // ---- headers ----------------------------------------------------------------------------------

  async elementCount(testId: string): Promise<number> {
    return this.page.getByTestId(testId).count();
  }

  // Every kicker tag: its box, fill, corners and the kicker it holds, with that kicker's type.
  async kickerTags() {
    return this.page.getByTestId('kicker-tag').evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const kicker = el.querySelector('[data-testid="kicker"]') as HTMLElement | null;
        const kcs = kicker ? getComputedStyle(kicker) : null;
        return {
          width: r.width,
          height: r.height,
          left: r.left,
          background: cs.backgroundColor,
          radii: [
            cs.borderTopLeftRadius,
            cs.borderTopRightRadius,
            cs.borderBottomLeftRadius,
            cs.borderBottomRightRadius,
          ],
          kickerText: kicker ? kicker.innerText.trim() : null,
          kickerColor: kcs?.color ?? null,
          kickerFontFamily: kcs?.fontFamily ?? null,
          kickerFontSize: kcs?.fontSize ?? null,
          kickerLineHeight: kcs?.lineHeight ?? null,
          kickerFontWeight: kcs?.fontWeight ?? null,
          kickerTextTransform: kcs?.textTransform ?? null,
          kickerLetterSpacing: kcs?.letterSpacing ?? null,
        };
      }),
    );
  }

  // How the kicker tag and the title sit; null when the page lacks a kicker tag, a kicker or a title.
  async headerStack() {
    return this.page.evaluate(() => {
      const tag = document.querySelector('[data-testid="kicker-tag"]');
      const kicker = document.querySelector('[data-testid="kicker"]');
      const title = document.querySelector('h1');
      if (!tag || !kicker || !title) return null;
      return {
        kickerInsideTag: tag.contains(kicker),
        titleFollowsKickerTag: tag.nextElementSibling === title,
        gapKickerTagToTitle: title.getBoundingClientRect().top - tag.getBoundingClientRect().bottom,
        tagLeft: tag.getBoundingClientRect().left,
        titleLeft: title.getBoundingClientRect().left,
      };
    });
  }

  // The header (banner landmark): its home link, with the unit tag and wordmark it holds. `home` is null when the
  // header has no home link.
  async siteHeader() {
    const banner = this.page.getByRole('banner').first();
    const read = await banner.evaluate((header) => {
      const homes = [...header.querySelectorAll('[data-testid="site-home"]')] as HTMLElement[];
      const links = [...header.querySelectorAll('a')];
      const nav = header.querySelector('nav');
      const home = homes[0] ?? null;
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      const type = (el: HTMLElement) => {
        const cs = getComputedStyle(el);
        return {
          text: el.innerText.trim(),
          rect: box(el),
          color: cs.color,
          background: cs.backgroundColor,
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          fontWeight: cs.fontWeight,
          letterSpacing: cs.letterSpacing,
          textTransform: cs.textTransform,
          radii: [
            cs.borderTopLeftRadius,
            cs.borderTopRightRadius,
            cs.borderBottomLeftRadius,
            cs.borderBottomRightRadius,
          ],
        };
      };
      const unit = home?.querySelector('[data-testid="unit-tag"]') as HTMLElement | null | undefined;
      const wordmark = home?.querySelector('[data-testid="wordmark"]') as HTMLElement | null | undefined;
      return {
        homeCount: homes.length,
        home: home
          ? {
              href: home.getAttribute('href'),
              firstLinkInHeader: links[0] === home,
              insideNavigation: home.closest('nav') !== null,
              beforeNavigation: !!nav && !!(home.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING),
              color: getComputedStyle(home).color,
              unitTag: unit ? type(unit) : null,
              wordmark: wordmark ? type(wordmark) : null,
            }
          : null,
        viewportWidth: document.documentElement.clientWidth,
      };
    });
    let accessibleName: string | null = null;
    if (read.home) {
      const snapshot = await this.page.getByTestId('site-home').first().ariaSnapshot({ timeout: 5000 });
      accessibleName = snapshot.match(/^- link "([^"]*)"/)?.[1] ?? null;
    }
    return { ...read, accessibleName };
  }

  // Colours of single pixels in a screenshot of the element: points are measured from its edges in whole pixels
  // (`fromLeft: 0` is the first column, `fromRight: 1` the last one, and so on).
  async pixelsOf(testId: string, points: PixelPoint[], index = 0): Promise<string[] | null> {
    // Without the element there is nothing to photograph; do not wait for it.
    if ((await this.page.getByTestId(testId).count()) <= index) return null;
    const png = await this.page.getByTestId(testId).nth(index).screenshot();
    return this.readPixels(png.toString('base64'), points, null);
  }

  private async readPixels(base64: string, points: PixelPoint[], origin: { x: number; y: number } | null) {
    return this.page.evaluate(
      async ([data, pts, o]) => {
        const bytes = Uint8Array.from(atob(data as string), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(bitmap, 0, 0);
        return (pts as PixelPoint[]).map((point) => {
          const x = o ? (point.x as number) - (o as { x: number }).x : 0;
          const y = o ? (point.y as number) - (o as { y: number }).y : 0;
          const px =
            point.fromLeft !== undefined
              ? point.fromLeft
              : point.fromRight !== undefined
                ? bitmap.width - point.fromRight
                : x;
          const py =
            point.fromTop !== undefined
              ? point.fromTop
              : point.fromBottom !== undefined
                ? bitmap.height - point.fromBottom
                : y;
          const [r, g, b] = context.getImageData(px, py, 1, 1).data;
          return `rgb(${r}, ${g}, ${b})`;
        });
      },
      [base64, points, origin] as const,
    );
  }

  // Moves focus to the element with this test id with Tab; false if it never gets it.
  async tabUntilTestIdFocused(testId: string): Promise<boolean> {
    return this.tabUntil({ testId, href: null });
  }

  // The computed clip-path of the element and of every ancestor of it.
  async clipPathsAlong(testId: string): Promise<{ name: string; clipPath: string }[]> {
    return this.page
      .getByTestId(testId)
      .first()
      .evaluate((el) => {
        const found: { name: string; clipPath: string }[] = [];
        for (let node: Element | null = el; node; node = node.parentElement) {
          found.push({
            name: node.getAttribute('data-testid') ?? node.tagName.toLowerCase(),
            clipPath: getComputedStyle(node).clipPath,
          });
        }
        return found;
      });
  }

  // For the element that has focus (a solid outline drawn around its box): the colour of the pixel 1px inside
  // each outer corner of the outline, in a screenshot of the page.
  async focusOutlineCorners(): Promise<{ topLeft: string; topRight: string; bottomLeft: string; bottomRight: string }> {
    const box = await this.page.evaluate(() => {
      const r = (document.activeElement as HTMLElement).getBoundingClientRect();
      const cs = getComputedStyle(document.activeElement as HTMLElement);
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        reach: parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset),
      };
    });
    const reach = Math.round(box.reach);
    const margin = reach + 4;
    const x0 = Math.max(0, Math.floor(box.left) - margin);
    const y0 = Math.max(0, Math.floor(box.top) - margin);
    const x1 = Math.ceil(box.right) + margin;
    const y1 = Math.ceil(box.bottom) + margin;
    const png = await this.page.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
    // The outline's outer corner is `reach` px away from the border box; the pixel 1px inside it is the second
    // pixel of the band, counted from the outside.
    const left = Math.round(box.left) - reach + 1;
    const right = Math.round(box.right) + reach - 2;
    const top = Math.round(box.top) - reach + 1;
    const bottom = Math.round(box.bottom) + reach - 2;
    const at = (x: number, y: number): PixelPoint => ({ x, y });
    const [topLeft, topRight, bottomLeft, bottomRight] = await this.readPixels(
      png.toString('base64'),
      [at(left, top), at(right, top), at(left, bottom), at(right, bottom)],
      { x: x0, y: y0 },
    );
    return { topLeft, topRight, bottomLeft, bottomRight };
  }

  // ---- caution stripe and fonts in the document ---------------------------------------------------

  // Scrolls to the bottom and reads the caution stripe: how many there are, where the last one sits, and whether
  // anything is rendered below or after it.
  async cautionStripe() {
    const count = await this.page.getByTestId('caution-stripe').count();
    await this.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const read = await this.page.evaluate(() => {
      const stripes = [...document.querySelectorAll('[data-testid="caution-stripe"]')] as HTMLElement[];
      const el = stripes[stripes.length - 1];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const doc = document.documentElement;
      const cs = getComputedStyle(el);
      const rendered = (n: Element) => n.getClientRects().length > 0;
      let lowest = 0;
      for (const n of document.body.querySelectorAll('*')) {
        if (!rendered(n) || el.contains(n) || n.contains(el)) continue;
        lowest = Math.max(lowest, n.getBoundingClientRect().bottom + window.scrollY);
      }
      const after = [...document.body.querySelectorAll('*')].filter(
        (n) =>
          !el.contains(n) &&
          !n.contains(el) &&
          rendered(n) &&
          !!(el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING),
      );
      return {
        left: r.left,
        width: r.width,
        height: r.height,
        bottomOfDocument: r.bottom + window.scrollY,
        documentHeight: doc.scrollHeight,
        viewportWidth: doc.clientWidth,
        lowestOtherContent: lowest,
        renderedAfter: after.map((n) => n.getAttribute('data-testid') ?? n.tagName.toLowerCase()),
        ariaHidden: el.getAttribute('aria-hidden'),
        insideAriaHidden: el.closest('[aria-hidden="true"]') !== null,
        text: (el.textContent ?? '').trim(),
        focusableInside: el.querySelectorAll('a, button, input, [tabindex]').length,
        backgroundImage: cs.backgroundImage,
      };
    });
    return { count, stripe: read };
  }

  // The image the stripe uses: the urls in its computed background image, and how the site answers for the first.
  async cautionStripeImage() {
    const background = await this.page
      .getByTestId('caution-stripe')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    const urls = [...background.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]);
    const first = urls[0];
    if (!first) return { background, urls, status: null, contentType: null };
    const response = await this.page.request.get(first);
    return { background, urls, status: response.status(), contentType: response.headers()['content-type'] ?? null };
  }

  // A screenshot of the stripe, as it looks right now.
  // Colours of the stripe's pixels at the given rows (from its top edge), for the first `columns` columns (from its
  // left edge), read from a screenshot of the last stripe on the page.
  async cautionStripeRows(rows: number[], columns: number): Promise<string[][]> {
    const png = await this.page.getByTestId('caution-stripe').last().screenshot();
    const points: PixelPoint[] = rows.flatMap((fromTop) =>
      Array.from({ length: columns }, (_, fromLeft) => ({ fromLeft, fromTop })),
    );
    const flat = await this.readPixels(png.toString('base64'), points, null);
    return rows.map((_, i) => flat.slice(i * columns, (i + 1) * columns));
  }

  async cautionStripeCrop(): Promise<Buffer> {
    return this.page.getByTestId('caution-stripe').last().screenshot();
  }

  // Every <link rel="preload"> of the document, as the browser resolved it.
  async preloadLinks() {
    return this.page.locator('link[rel="preload"]').evaluateAll((els) =>
      els.map((e) => {
        const link = e as HTMLLinkElement;
        return {
          as: link.getAttribute('as'),
          type: link.getAttribute('type'),
          crossorigin: link.hasAttribute('crossorigin'),
          href: link.href,
          inHead: link.parentElement === document.head,
        };
      }),
    );
  }

  // Font families of every declared font face (style sheets and the font set), as written.
  async declaredFontFamilies(): Promise<string[]> {
    return this.page.evaluate(() => {
      const unquote = (v: string) => v.trim().replace(/^["']|["']$/g, '');
      const families = new Set<string>();
      for (const face of document.fonts) families.add(unquote(face.family));
      for (const sheet of [...document.styleSheets]) {
        let rules: CSSRule[];
        try {
          rules = [...sheet.cssRules];
        } catch {
          continue;
        }
        for (const rule of rules) {
          if (rule instanceof CSSFontFaceRule) families.add(unquote(rule.style.getPropertyValue('font-family')));
        }
      }
      return [...families];
    });
  }

  // Rendered elements (and the root) whose computed font family names this family, case-insensitive.
  async elementsNamingFont(family: string): Promise<string[]> {
    return this.page.evaluate((wanted) => {
      const found: string[] = [];
      for (const el of [document.documentElement, ...document.querySelectorAll('*')]) {
        if (getComputedStyle(el).fontFamily.toLowerCase().includes(wanted.toLowerCase())) {
          found.push(el.getAttribute('data-testid') ?? el.tagName.toLowerCase());
        }
      }
      return found;
    }, family);
  }

  requestUrls(): string[] {
    return this.requests.map((r) => r.url);
  }

  // Rendered elements, with their ::before and ::after, whose computed background image is not `none`.
  async backgroundImageCensus(): Promise<string[]> {
    return this.page.evaluate(() => {
      const found: string[] = [];
      for (const el of [document.documentElement, ...document.querySelectorAll('*')]) {
        if (el !== document.documentElement && el.getClientRects().length === 0) continue;
        const name = el.getAttribute('data-testid') ?? el.tagName.toLowerCase();
        if (getComputedStyle(el).backgroundImage !== 'none') found.push(name);
        for (const pseudo of ['::before', '::after']) {
          const cs = getComputedStyle(el, pseudo);
          if (cs.content !== 'none' && cs.content !== 'normal' && cs.backgroundImage !== 'none') {
            found.push(`${name}${pseudo}`);
          }
        }
      }
      return found;
    });
  }

  // ---- code -------------------------------------------------------------------------------------

  async codeBlockCount(): Promise<number> {
    return this.page.getByTestId('code-block').count();
  }

  private preOfBlock(index: number): Locator {
    return this.page.getByTestId('code-block').nth(index).locator('pre');
  }

  async codeBlock(index = 0) {
    const pre = this.preOfBlock(index);
    const style = await this.styles(pre, [
      'background-color',
      'border-top-width',
      'border-top-style',
      'border-top-color',
      'border-right-width',
      'border-bottom-width',
      'border-left-width',
      'border-top-left-radius',
      'border-top-right-radius',
      'border-bottom-left-radius',
      'border-bottom-right-radius',
      'padding-top',
      'padding-right',
      'padding-bottom',
      'padding-left',
      'font-family',
      'font-size',
      'line-height',
    ]);
    const rect = await this.rectOf(pre);
    return { style, left: rect.left, right: rect.right, top: rect.top };
  }

  // The deepest rendered element holding the text (a token span, or the code element for plain text).
  async codeToken(text: string, index = 0) {
    const pre = this.preOfBlock(index);
    return pre.evaluate((el, wanted) => {
      const leaves = [el, ...el.querySelectorAll('*')].filter((n) => n.children.length === 0);
      const hit =
        leaves.find((s) => (s.textContent ?? '').trim() === wanted) ??
        leaves.find((s) => (s.textContent ?? '').includes(wanted));
      if (!hit) return null;
      const cs = getComputedStyle(hit);
      return {
        color: cs.color,
        fontWeight: cs.fontWeight,
        fontStyle: cs.fontStyle,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
      };
    }, text);
  }

  async coloursInsideCodeBlock(index = 0) {
    const pre = this.preOfBlock(index);
    return pre.evaluate((el) => {
      const all = [el, ...el.querySelectorAll('*')];
      const text = new Set<string>();
      const backgrounds = new Set<string>();
      for (const node of all) {
        const cs = getComputedStyle(node);
        text.add(cs.color);
        if (node !== el && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') backgrounds.add(cs.backgroundColor);
      }
      return { text: [...text], backgrounds: [...backgrounds] };
    });
  }

  // The label of the index-th code block, or null when that block has none.
  async codeLabel(index = 0) {
    const block = this.page.getByTestId('code-block').nth(index);
    const label = block.getByTestId('code-label');
    if ((await label.count()) === 0) return null;
    const text = (await label.first().innerText({ timeout: 5000 })).trim();
    const style = await this.styles(label.first(), [
      'font-family',
      'font-size',
      'line-height',
      'font-weight',
      'text-transform',
    ]);
    const geometry = await block.evaluate((figure) => {
      const l = figure.querySelector('[data-testid="code-label"]')!;
      const pre = figure.querySelector('pre')!;
      return {
        directlyAbove: l.nextElementSibling === pre,
        bottom: l.getBoundingClientRect().bottom,
        blockTop: pre.getBoundingClientRect().top,
      };
    });
    return { text, style, ...geometry };
  }

  // Inline code spans containing the text, in the first paragraph of the post body.
  async inlineCodeInFirstParagraph(text: string) {
    const code = this.page.getByTestId('running-text').locator('p').first().locator('code', { hasText: text });
    return code.evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        return {
          text: (el.textContent ?? '').trim(),
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          fontWeight: cs.fontWeight,
        };
      }),
    );
  }

  async postSectionHeadings() {
    return this.page
      .getByTestId('running-text')
      .locator('h2')
      .evaluateAll((els) =>
        els.map((el) => {
          const cs = getComputedStyle(el);
          return {
            text: (el.textContent ?? '').trim(),
            fontFamily: cs.fontFamily,
            fontSize: cs.fontSize,
            lineHeight: cs.lineHeight,
            fontWeight: cs.fontWeight,
          };
        }),
      );
  }

  async paragraphEdges() {
    const p = this.page.getByTestId('running-text').first().locator('p').first();
    const rect = await this.rectOf(p);
    return { left: rect.left, right: rect.right };
  }

  // ---- links ------------------------------------------------------------------------------------

  private async snapshotLinks(locator: Locator, hovering: boolean): Promise<LinkSnapshot[]> {
    const count = await locator.count();
    const result: LinkSnapshot[] = [];
    for (let i = 0; i < count; i += 1) {
      const link = locator.nth(i);
      if (hovering) await link.hover();
      const style = await this.styles(link, LINK_PROPS);
      result.push({
        text: ((await link.textContent()) ?? '').trim(),
        href: await link.getAttribute('href'),
        ariaCurrent: await link.getAttribute('aria-current'),
        color: style['color'],
        textDecorationLine: style['text-decoration-line'],
        textDecorationThickness: style['text-decoration-thickness'],
        textUnderlineOffset: style['text-underline-offset'],
        fontFamily: style['font-family'],
        fontSize: style['font-size'],
        lineHeight: style['line-height'],
        fontWeight: style['font-weight'],
        textTransform: style['text-transform'],
        letterSpacing: style['letter-spacing'],
      });
    }
    if (hovering) await this.pointerAwayFromEverything();
    return result;
  }

  runningTextLinks(hovering: boolean) {
    return this.snapshotLinks(this.page.getByTestId('running-text').locator('a'), hovering);
  }

  navigationLinks(hovering: boolean) {
    return this.snapshotLinks(this.page.getByRole('navigation').locator('a'), hovering);
  }

  postListTitleLinks(hovering: boolean) {
    return this.snapshotLinks(this.page.getByTestId('post-link'), hovering);
  }

  homeBlogLink(hovering: boolean) {
    return this.snapshotLinks(this.page.getByTestId('blog-link'), hovering);
  }

  async hoverNavigationLink(): Promise<void> {
    await this.page.getByRole('navigation').locator('a').first().hover();
  }

  // Chrome hides :visited from getComputedStyle, so this compares pixels of the same link before and after
  // it has been followed (a real click, which is what Chrome records for styling) and the post reopened.
  async visitedLinkLooksUnvisited(linkIndex: number): Promise<boolean> {
    const link = this.page.getByTestId('running-text').locator('a').nth(linkIndex);
    const start = this.page.url();
    await this.page.evaluate(() => document.fonts.ready);
    await this.pointerAwayFromEverything();
    const before = await link.screenshot();
    await link.click();
    await this.page.waitForURL((url) => url.href !== start);
    await this.page.goto(start);
    await this.page.evaluate(() => document.fonts.ready);
    await this.pointerAwayFromEverything();
    const after = await this.page.getByTestId('running-text').locator('a').nth(linkIndex).screenshot();
    return before.equals(after);
  }

  // ---- tables -----------------------------------------------------------------------------------

  // Every table in the post body (inside the running-text container).
  private tables(): Locator {
    return this.page.getByTestId('running-text').locator('table');
  }

  async tableCount(): Promise<number> {
    return this.tables().count();
  }

  // Every <link rel="alternate"> in the document head, as the page declares it.
  async alternateLinks(): Promise<{ hreflang: string | null; href: string }[]> {
    return this.page
      .locator('link[rel="alternate"]')
      .evaluateAll((els) =>
        els.map((e) => ({ hreflang: e.getAttribute('hreflang'), href: e.getAttribute('href') ?? '' })),
      );
  }

  // Elements that make up a list in the main content: list containers and their items.
  async listElementCount(): Promise<number> {
    return this.page.locator('main ul, main ol, main li, main [role="list"], main [role="listitem"]').count();
  }

  async postLinkTargetsInMain(): Promise<string[]> {
    return this.page
      .locator('main a')
      .evaluateAll((els) =>
        els.map((e) => e.getAttribute('href') ?? '').filter((h) => /^\/(en\/)?blog\/[^/]+\/?$/.test(h)),
      );
  }

  // The first paragraph after the section heading with this text, in document order, with its type style;
  // null when there is no such heading or no paragraph after it.
  async paragraphAfterHeading(heading: string) {
    return this.page.evaluate((text) => {
      const h = [...document.querySelectorAll('main h2')].find((el) => (el.textContent ?? '').trim() === text);
      if (!h) return null;
      const paragraphs = [...document.querySelectorAll('main p:not([data-testid="kicker"])')];
      const next = paragraphs.find((p) => h.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (!next) return null;
      const cs = getComputedStyle(next);
      return {
        text: (next.textContent ?? '').trim(),
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        fontWeight: cs.fontWeight,
      };
    }, heading);
  }

  // The text of every heading (h1 to h6) on the page.
  async headingTexts(): Promise<string[]> {
    return this.page
      .locator('h1, h2, h3, h4, h5, h6')
      .evaluateAll((els) => els.map((el) => (el.textContent ?? '').trim()));
  }

  async hrefsOf(testId: string): Promise<string[]> {
    return this.page.getByTestId(testId).evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
  }

  // Left and right edge of every table in the post, plus where the text of each first-column and last-column
  // cell starts and ends. Empty when the post has no table.
  async tableEdges() {
    return this.tables().evaluateAll((tables) =>
      tables.map((table) => {
        const rect = table.getBoundingClientRect();
        const rows = [...table.querySelectorAll('tr')];
        const textBox = (cell: Element) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          return range.getBoundingClientRect();
        };
        return {
          left: rect.left,
          right: rect.right,
          firstColumnTextLefts: rows.map((r) => textBox(r.cells[0]).left),
          lastColumnTextRights: rows.map((r) => textBox(r.cells[r.cells.length - 1]).right),
        };
      }),
    );
  }

  // Box styles of every table, its rows and each of its cells. Empty when the post has no table.
  async tableBoxes() {
    return this.tables().evaluateAll((tables) =>
      tables.map((table) => {
        const box = (el: Element) => {
          const cs = getComputedStyle(el);
          return {
            borderTop: [cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor],
            borderRight: [cs.borderRightWidth, cs.borderRightStyle, cs.borderRightColor],
            borderBottom: [cs.borderBottomWidth, cs.borderBottomStyle, cs.borderBottomColor],
            borderLeft: [cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor],
            background: cs.backgroundColor,
            backgroundImage: cs.backgroundImage,
            boxShadow: cs.boxShadow,
            radii: [
              cs.borderTopLeftRadius,
              cs.borderTopRightRadius,
              cs.borderBottomLeftRadius,
              cs.borderBottomRightRadius,
            ],
          };
        };
        return {
          table: box(table),
          rows: [...table.querySelectorAll('tr')].map(box),
          headGroups: [...table.querySelectorAll(':scope > thead')].map(box),
          bodyGroups: [...table.querySelectorAll(':scope > tbody')].map(box),
          cells: [...table.querySelectorAll('th, td')].map((cell) => ({
            kind: cell.tagName === 'TH' ? ('header' as const) : ('body' as const),
            text: (cell.textContent ?? '').trim(),
            ...box(cell),
          })),
        };
      }),
    );
  }

  // Header and body cells, row by row, with type and alignment: of the first table, or of every table
  // (each cell then carries the position of its table in the post).
  async tableCells(scope: 'first' | 'every') {
    return this.tables().evaluateAll(
      (tables, only) =>
        (only === 'first' ? tables.slice(0, 1) : tables).flatMap((table, tableIndex) =>
          [...table.querySelectorAll('tr')].flatMap((row, rowIndex) =>
            [...row.cells].map((cell, column) => {
              const cs = getComputedStyle(cell);
              return {
                table: tableIndex,
                kind: cell.tagName === 'TH' ? ('header' as const) : ('body' as const),
                row: rowIndex,
                column,
                text: (cell.textContent ?? '').trim(),
                textAlign: cs.textAlign,
                color: cs.color,
                fontFamily: cs.fontFamily,
                fontSize: cs.fontSize,
                lineHeight: cs.lineHeight,
                fontWeight: cs.fontWeight,
                textTransform: cs.textTransform,
                letterSpacing: cs.letterSpacing,
              };
            }),
          ),
        ),
      scope,
    );
  }

  // Inline code elements inside body cells of the first table.
  async tableNumbers() {
    return this.tables()
      .first()
      .locator('td code')
      .evaluateAll((els) =>
        els.map((el) => {
          const cs = getComputedStyle(el);
          return {
            text: (el.textContent ?? '').trim(),
            fontFamily: cs.fontFamily,
            fontSize: cs.fontSize,
            lineHeight: cs.lineHeight,
            fontWeight: cs.fontWeight,
            background: cs.backgroundColor,
            borders: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth],
            paddings: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft],
            radii: [
              cs.borderTopLeftRadius,
              cs.borderTopRightRadius,
              cs.borderBottomLeftRadius,
              cs.borderBottomRightRadius,
            ],
          };
        }),
      );
  }

  // Text in body cells of the first table that is not inside inline code, with the style of the element that holds it.
  async tableBodyText() {
    if ((await this.tables().count()) === 0) return [];
    return this.tables()
      .first()
      .evaluate((table) => {
        const found: {
          text: string;
          fontFamily: string;
          fontSize: string;
          lineHeight: string;
          fontWeight: string;
        }[] = [];
        for (const cell of table.querySelectorAll('td')) {
          const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = (n.textContent ?? '').trim();
            const holder = n.parentElement!;
            if (!text || holder.closest('code')) continue;
            const cs = getComputedStyle(holder);
            found.push({
              text,
              fontFamily: cs.fontFamily,
              fontSize: cs.fontSize,
              lineHeight: cs.lineHeight,
              fontWeight: cs.fontWeight,
            });
          }
        }
        return found;
      });
  }

  // Every text node with a digit in any header or body cell of any table of the page, with the type style of the
  // element that holds it.
  async digitsInTables() {
    return this.page.getByTestId('running-text').evaluate((root) => {
      const digits: {
        text: string;
        cell: 'header' | 'body';
        fontFamily: string;
        fontSize: string;
        lineHeight: string;
        fontWeight: string;
        letterSpacing: string;
      }[] = [];
      const tables = [...root.querySelectorAll('table')];
      for (const table of tables) {
        for (const cell of table.querySelectorAll('th, td')) {
          const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = (n.textContent ?? '').trim();
            if (!/\d/.test(text)) continue;
            const cs = getComputedStyle(n.parentElement!);
            digits.push({
              text,
              cell: cell.tagName === 'TH' ? 'header' : 'body',
              fontFamily: cs.fontFamily,
              fontSize: cs.fontSize,
              lineHeight: cs.lineHeight,
              fontWeight: cs.fontWeight,
              letterSpacing: cs.letterSpacing,
            });
          }
        }
      }
      return { tables: tables.length, digits };
    });
  }

  // Cells of the chosen tables whose text is clipped, hidden or pushed outside the cell or the viewport,
  // horizontally or vertically.
  async tableCellsHidingContent(scope: 'every' | 'wide') {
    return this.tablesIn(scope).evaluateAll((tables) => {
      const bad: string[] = [];
      const viewport = document.documentElement.clientWidth;
      for (const table of tables) {
        for (const cell of table.querySelectorAll('th, td')) {
          const cs = getComputedStyle(cell);
          const range = document.createRange();
          range.selectNodeContents(cell);
          const content = range.getBoundingClientRect();
          const box = cell.getBoundingClientRect();
          const clipsX = cs.overflowX !== 'visible' && cell.scrollWidth > cell.clientWidth + 1;
          const clipsY = cs.overflowY !== 'visible' && cell.scrollHeight > cell.clientHeight + 1;
          const spillsX = content.right > box.right + 1 || content.left < box.left - 1;
          const spillsY = content.bottom > box.bottom + 1 || content.top < box.top - 1;
          const offscreen = content.right > viewport + 1 || content.left < -1;
          const hidden = cs.visibility !== 'visible' || cs.display === 'none';
          if (clipsX || clipsY || spillsX || spillsY || offscreen || hidden) bad.push((cell.textContent ?? '').trim());
        }
      }
      return bad;
    });
  }

  // Elements in every table (and the tables themselves) that use the colour for text, border or background.
  // Links inside cells are exempt for their text and underline colour only.
  async tableElementsUsingColour(colour: string): Promise<string[]> {
    return this.tables().evaluateAll((tables, target) => {
      const found: string[] = [];
      for (const table of tables) {
        for (const el of [table, ...table.querySelectorAll('*')]) {
          const cs = getComputedStyle(el);
          const inLink = el.closest('a') !== null;
          const own = inLink
            ? []
            : [cs.color, cs.textDecorationColor, cs.outlineColor, cs.borderTopColor, cs.borderRightColor];
          const sides = [
            [cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor],
            [cs.borderRightWidth, cs.borderRightStyle, cs.borderRightColor],
            [cs.borderBottomWidth, cs.borderBottomStyle, cs.borderBottomColor],
            [cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor],
          ];
          // Inside a link, a border colour only counts when a border is actually drawn (it defaults to the text colour).
          const drawn = sides.filter(([w, s]) => w !== '0px' && s !== 'none').map(([, , c]) => c);
          const colours = inLink
            ? [cs.backgroundColor, ...drawn]
            : [...own, cs.backgroundColor, cs.borderBottomColor, cs.borderLeftColor];
          if (colours.includes(target)) found.push(el.tagName.toLowerCase());
        }
      }
      return found;
    }, colour);
  }

  // The tables of the post addressed by their structure: all, or the one with ten columns.
  private tablesIn(scope: 'every' | 'wide'): Locator {
    if (scope === 'every') return this.tables();
    return this.tables().filter({
      has: this.page.locator('tr > :nth-child(10)'),
      hasNot: this.page.locator('tr > :nth-child(11)'),
    });
  }

  // The ten-column table: its cells row by row, and how it sits in the column.
  async wideTable() {
    const found = this.tablesIn('wide');
    const count = await found.count();
    if (count === 0) return null;
    return found.first().evaluate((table) => ({
      count: 1,
      right: table.getBoundingClientRect().right,
      scrollWidth: table.scrollWidth,
      clientWidth: table.clientWidth,
      rows: [...table.querySelectorAll('tr')].map((row) => ({
        kind: row.cells[0]?.tagName === 'TH' ? ('header' as const) : ('body' as const),
        cells: [...row.cells].map((cell) => {
          const codeText = [...cell.querySelectorAll('code')].map((c) => c.textContent ?? '').join('');
          const cs = cell.querySelector('code') ? getComputedStyle(cell.querySelector('code')!) : null;
          return {
            text: (cell.textContent ?? '').trim(),
            numberInCode: /\d/.test(codeText) && codeText.trim() === (cell.textContent ?? '').trim(),
            codeFontFamily: cs?.fontFamily ?? '',
          };
        }),
      })),
    }));
  }

  wideTableCount() {
    return this.tablesIn('wide').count();
  }

  // Links inside body cells, in tables that hold one, with their style and box.
  async linksInTableCells() {
    return this.tables()
      .locator('td a')
      .evaluateAll((links) =>
        links.map((a) => {
          const cs = getComputedStyle(a);
          return {
            text: (a.textContent ?? '').trim(),
            cellText: (a.closest('td')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
            href: a.getAttribute('href'),
            color: cs.color,
            textDecorationLine: cs.textDecorationLine,
            textDecorationStyle: cs.textDecorationStyle,
            textDecorationThickness: cs.textDecorationThickness,
            textUnderlineOffset: cs.textUnderlineOffset,
            fontFamily: cs.fontFamily,
            fontSize: cs.fontSize,
            lineHeight: cs.lineHeight,
            fontWeight: cs.fontWeight,
            background: cs.backgroundColor,
            backgroundImage: cs.backgroundImage,
            borderWidths: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth],
            borderStyles: [cs.borderTopStyle, cs.borderRightStyle, cs.borderBottomStyle, cs.borderLeftStyle],
          };
        }),
      );
  }

  // The first link inside a paragraph of the post body that has no table among its ancestors, with its style.
  // Null when there is none. `isTableLink` tells whether it sits inside a table.
  async firstParagraphLinkOutsideTables() {
    return this.page.getByTestId('running-text').evaluate((root) => {
      const a = [...root.querySelectorAll('p a')].find((link) => link.closest('table') === null);
      if (!a) return null;
      const cs = getComputedStyle(a);
      return {
        text: (a.textContent ?? '').trim(),
        href: a.getAttribute('href'),
        isTableLink: a.closest('table') !== null,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        fontWeight: cs.fontWeight,
      };
    });
  }

  // Inline code elements with the given text in the first table: those in header cells and those in body cells,
  // with their rendered width and letter-spacing.
  async codeValueInFirstTable(value: string) {
    return this.tables()
      .first()
      .evaluate((table, wanted) => {
        const measure = (el: Element) => ({
          text: (el.textContent ?? '').trim(),
          width: el.getBoundingClientRect().width,
          letterSpacing: getComputedStyle(el).letterSpacing,
        });
        const find = (selector: string) =>
          [...table.querySelectorAll(selector)].filter((el) => (el.textContent ?? '').trim() === wanted).map(measure);
        return { inHeader: find('th code'), inBody: find('td code') };
      }, value);
  }

  // The last header cell of the first table (the metrics table): its code elements with their source and
  // rendered text and text transform, and the cell's own rendered text. Null when the post has no table.
  async lastHeaderCellOfFirstTable() {
    if ((await this.tables().count()) === 0) return null;
    return this.tables()
      .first()
      .evaluate((table) => {
        const cells = [...table.querySelectorAll('thead th')];
        const cell = cells[cells.length - 1] as HTMLElement | undefined;
        if (!cell) return null;
        return {
          renderedText: cell.innerText,
          codes: [...cell.querySelectorAll('code')].map((code) => ({
            sourceText: code.textContent ?? '',
            renderedText: (code as HTMLElement).innerText,
            textTransform: getComputedStyle(code).textTransform,
          })),
        };
      });
  }

  // ---- budget and bans --------------------------------------------------------------------------

  // Running-text links are exempt only from the signal budget (README, Links and focus), so the exemption is opt-in.
  async elementsUsingColour(colour: string, exemptRunningTextLinks = false): Promise<string[]> {
    return this.page.evaluate(
      ([target, exempt]) => {
        const props = [
          'color',
          'backgroundColor',
          'borderTopColor',
          'borderRightColor',
          'borderBottomColor',
          'borderLeftColor',
          'outlineColor',
          'textDecorationColor',
        ] as const;
        const found: string[] = [];
        for (const el of document.body.querySelectorAll('*')) {
          if (el.getClientRects().length === 0) continue;
          if (exempt && el.closest('[data-testid="running-text"] a')) continue;
          const cs = getComputedStyle(el);
          if (props.some((p) => cs[p] === target))
            found.push(el.getAttribute('data-testid') ?? el.tagName.toLowerCase());
        }
        return found;
      },
      [colour, exemptRunningTextLinks] as const,
    );
  }

  async designViolations() {
    return this.page.evaluate(() => {
      const banned = ['inter', 'roboto', 'poppins', 'space grotesk', 'montserrat', 'orbitron'];
      const out = {
        shadows: [] as string[],
        gradients: [] as string[],
        radii: [] as string[],
        bannedFonts: [] as string[],
      };
      for (const el of [document.documentElement, ...document.querySelectorAll('*')]) {
        if (el !== document.documentElement && el.getClientRects().length === 0) continue;
        const cs = getComputedStyle(el);
        const name = el.getAttribute('data-testid') ?? el.tagName.toLowerCase();
        if (cs.boxShadow !== 'none' || cs.textShadow !== 'none') out.shadows.push(name);
        if (cs.backgroundImage.includes('gradient')) out.gradients.push(name);
        const radii = [
          cs.borderTopLeftRadius,
          cs.borderTopRightRadius,
          cs.borderBottomLeftRadius,
          cs.borderBottomRightRadius,
        ];
        // The numbered circle of a service piece is the one allowed full radius (README, Shape, Numbered parts).
        // AC-010-9 pins that it is a circle; every other element keeps square corners.
        if (name !== 'service-number' && radii.some((r) => r !== '0px')) out.radii.push(`${name}: ${radii.join(' ')}`);
        const families = cs.fontFamily
          .toLowerCase()
          .split(',')
          .map((f) => f.trim().replace(/^["']|["']$/g, ''));
        if (families.some((f) => banned.includes(f))) out.bannedFonts.push(`${name}: ${cs.fontFamily}`);
      }
      return out;
    });
  }
}
