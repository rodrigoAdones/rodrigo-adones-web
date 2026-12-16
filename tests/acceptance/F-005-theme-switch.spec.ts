import { expect, test } from '@playwright/test';
import { Site, palette, viewNamed, type Theme, type ToggleLook, type View } from './dsl/site';

const px = (value: string) => parseFloat(value);

const THEMES: Theme[] = ['paper', 'ink'];
const systemFor = (theme: Theme) => (theme === 'ink' ? 'dark' : 'light');

// The toggle views of F-005: a page, a post and the not-found page in Spanish, a page and a post in English.
// A post is the first one its language's blog index lists.
const TOGGLE_VIEWS: View[] = [
  'home (es)',
  'first listed post (es)',
  'not-found',
  'home (en)',
  'first listed post (en)',
].map(viewNamed);
const NARROW_VIEWS: View[] = ['home (es)', 'first listed post (es)', 'home (en)', 'first listed post (en)'].map(
  viewNamed,
);

const WORDS = {
  es: { light: 'CLARO', dark: 'OSCURO', name: 'Tema oscuro' },
  en: { light: 'LIGHT', dark: 'DARK', name: 'Dark theme' },
} as const;

// Opens the view as a visitor with no stored choice, the system set to the theme.
async function openIn(site: Site, view: View, theme: Theme) {
  await site.forgetTheme();
  await site.systemPrefers(systemFor(theme));
  await site.visitView(view);
}

type Rect = { left: number; right: number; top: number; bottom: number };
const overlapVertically = (a: Rect, b: Rect) => a.top < b.bottom && b.top < a.bottom;

// The alpha of a computed colour: 'rgb(...)' is opaque, 'rgba(r, g, b, a)' and 'color(... / a)' carry it, 'transparent' is 0.
function alphaOf(colour: string): number {
  const c = colour.trim().toLowerCase();
  if (c === 'transparent') return 0;
  const rgba = c.match(/^rgba\(\s*[^,]+,[^,]+,[^,]+,\s*([\d.]+%?)\s*\)$/);
  const slash = c.match(/\/\s*([\d.]+%?)\s*\)$/);
  const raw = rgba?.[1] ?? slash?.[1];
  if (raw === undefined) return 1;
  return raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw);
}

// A look whose five parts exist; fails with the name of the missing part otherwise.
function withParts(look: ToggleLook | null, where: string) {
  expect(look, `${where}: the theme toggle exists`).not.toBeNull();
  const l = look!;
  expect(l.light, `${where}: word for light (theme-toggle-light)`).not.toBeNull();
  expect(l.dark, `${where}: word for dark (theme-toggle-dark)`).not.toBeNull();
  expect(l.track, `${where}: track (theme-toggle-track)`).not.toBeNull();
  expect(l.knob, `${where}: knob (theme-toggle-knob)`).not.toBeNull();
  return { ...l, light: l.light!, dark: l.dark!, track: l.track!, knob: l.knob! };
}

// The knob's outer edge sits at the matching edge of the track's content box (inside the border and the padding):
// the start edge for light, the end edge for dark, within 1px.
function expectKnobAtSide(l: ReturnType<typeof withParts>, shown: Theme, where: string) {
  const width = (side: string) => px(l.track.borders.find((b) => b.side === side)!.width);
  const content = {
    left: l.track.rect.left + width('left') + l.track.padding.left,
    right: l.track.rect.right - width('right') - l.track.padding.right,
  };
  // The knob sits on its own side of the track: its centre is left of the track's centre in paper, right of it in ink.
  // A knob that fills the whole track touches both edges, so only this check tells it from a knob at one end.
  const knobCentre = (l.knob.rect.left + l.knob.rect.right) / 2;
  const trackCentre = (l.track.rect.left + l.track.rect.right) / 2;
  if (shown === 'paper') {
    expect(knobCentre, `${where}: knob centre is left of the track centre`).toBeLessThan(trackCentre);
  } else {
    expect(knobCentre, `${where}: knob centre is right of the track centre`).toBeGreaterThan(trackCentre);
  }
  if (shown === 'paper') {
    expect(
      Math.abs(l.knob.rect.left - content.left),
      `${where}: knob touches the start edge of the track`,
    ).toBeLessThanOrEqual(1);
  } else {
    expect(
      Math.abs(l.knob.rect.right - content.right),
      `${where}: knob touches the end edge of the track`,
    ).toBeLessThanOrEqual(1);
  }
}

// "Shows the light state" / "shows the dark state": word colours (AC-005-2) and knob side (AC-005-3).
function expectState(look: ToggleLook | null, shown: Theme, where: string) {
  const l = withParts(look, where);
  // Colours are those of the theme actually shown on the page, read from the design system tokens.
  const p = palette(shown);
  expect(l.light.color, `${where}: word for light`).toBe(shown === 'paper' ? p.ink : p.inkMuted);
  expect(l.dark.color, `${where}: word for dark`).toBe(shown === 'ink' ? p.ink : p.inkMuted);
  expectKnobAtSide(l, shown, where);
}

test('AC-005-1: the toggle shows the word for light, a track and the word for dark on one line, in label type', async ({
  page,
}) => {
  const site = new Site(page);
  // Given each toggle view in both themes, at a 1280px-wide viewport
  await site.atViewport(1280);
  for (const view of TOGGLE_VIEWS) {
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}`;
      // When a visitor opens it
      await openIn(site, view, theme);
      const look = withParts(await site.themeToggleLook(), where);
      const words = WORDS[view.lang];
      // Then the rendered text is the word for light followed by the word for dark, separated only by whitespace
      expect(look.text.trim(), `${where}: rendered text`).toMatch(new RegExp(`^${words.light}\\s*${words.dark}$`));
      expect(look.light.text.trim(), `${where}: word for light`).toBe(words.light);
      expect(look.dark.text.trim(), `${where}: word for dark`).toBe(words.dark);
      // And left to right: word for light, then the track, then the word for dark, all on one line
      expect(look.light.rect.right, `${where}: light word ends left of the track`).toBeLessThanOrEqual(
        look.track.rect.left,
      );
      expect(look.track.rect.right, `${where}: track ends left of the dark word`).toBeLessThanOrEqual(
        look.dark.rect.left,
      );
      expect(overlapVertically(look.light.rect, look.track.rect), `${where}: light word and track on one line`).toBe(
        true,
      );
      expect(overlapVertically(look.track.rect, look.dark.rect), `${where}: track and dark word on one line`).toBe(
        true,
      );
      expect(overlapVertically(look.light.rect, look.dark.rect), `${where}: both words on one line`).toBe(true);
      // And both words use the label type style
      for (const [name, word] of [
        ['light', look.light],
        ['dark', look.dark],
      ] as const) {
        const family = word.fontFamily.replace(/"/g, '');
        expect(family.startsWith('IBM Plex Mono'), `${where}: ${name} word in IBM Plex Mono first`).toBe(true);
        expect(word.fontSize, `${where}: ${name} word size`).toBe('12px');
        expect(word.lineHeight, `${where}: ${name} word line height`).toBe('16px');
        expect(word.fontWeight, `${where}: ${name} word weight`).toBe('500');
        expect(word.textTransform, `${where}: ${name} word case`).toBe('uppercase');
        expect(word.letterSpacing, `${where}: ${name} word letter spacing`).toBe('0.96px');
      }
    }
  }
});

test('AC-005-2: the word for the theme shown is ink, the other is ink-muted, and hovering changes nothing', async ({
  page,
}) => {
  const site = new Site(page);
  for (const view of TOGGLE_VIEWS) {
    // Given each toggle view; When a visitor opens it in paper, then in ink
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}`;
      await openIn(site, view, theme);
      expect(await site.activeTheme(), `${where}: theme applied`).toBe(theme);
      // Then the word for the theme shown is ink and the other word is ink-muted
      const resting = withParts(await site.themeToggleLook(), where);
      const p = palette(theme);
      expect(resting.light.color, `${where}: word for light`).toBe(theme === 'paper' ? p.ink : p.inkMuted);
      expect(resting.dark.color, `${where}: word for dark`).toBe(theme === 'ink' ? p.ink : p.inkMuted);
      // And with the pointer over the toggle the two word colours stay the same
      await site.pointerOverThemeToggle();
      const hovered = withParts(await site.themeToggleLook(), `${where} hovered`);
      expect(hovered.light.color, `${where} hovered: word for light`).toBe(resting.light.color);
      expect(hovered.dark.color, `${where} hovered: word for dark`).toBe(resting.dark.color);
    }
  }
});

test('AC-005-3: the track is a square ink hairline box with no fill, and a square ink knob sits at the start or end', async ({
  page,
}) => {
  const site = new Site(page);
  for (const view of TOGGLE_VIEWS) {
    // Given each toggle view in both themes; When a visitor opens it
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}`;
      await openIn(site, view, theme);
      const look = withParts(await site.themeToggleLook(), where);
      const ink = palette(theme).ink;
      // Then the track has a solid 1px border in ink on all four sides, no fill, no image, no rounding
      expect(look.track.borders.map((b) => b.side).sort(), `${where}: four sides`).toEqual([
        'bottom',
        'left',
        'right',
        'top',
      ]);
      for (const border of look.track.borders) {
        expect(border.style, `${where}: ${border.side} border style`).toBe('solid');
        expect(border.width, `${where}: ${border.side} border width`).toBe('1px');
        expect(border.color, `${where}: ${border.side} border colour is ink, not rule`).toBe(ink);
      }
      expect(look.track.background, `${where}: track has no fill`).toBe('rgba(0, 0, 0, 0)');
      expect(look.track.backgroundImage, `${where}: track has no image`).toBe('none');
      expect(look.track.radii, `${where}: track corners`).toEqual(['0px', '0px', '0px', '0px']);
      // And the knob is a square filled with ink, with square corners
      const knob = look.knob.rect;
      expect(Math.abs(knob.width - knob.height), `${where}: knob is square`).toBeLessThanOrEqual(0.5);
      expect(knob.width, `${where}: knob has a size`).toBeGreaterThan(0);
      expect(look.knob.background, `${where}: knob fill`).toBe(ink);
      expect(look.knob.radii, `${where}: knob corners`).toEqual(['0px', '0px', '0px', '0px']);
      expect(look.knob.insideTrackElement, `${where}: knob is a child of the track`).toBe(true);
      // And the knob lies entirely inside the track's inner box
      const track = look.track.rect;
      const width = (side: string) => px(look.track.borders.find((b) => b.side === side)!.width);
      const inner = {
        left: track.left + width('left'),
        right: track.right - width('right'),
        top: track.top + width('top'),
        bottom: track.bottom - width('bottom'),
      };
      expect(knob.left, `${where}: knob inside, left`).toBeGreaterThanOrEqual(inner.left - 0.01);
      expect(knob.right, `${where}: knob inside, right`).toBeLessThanOrEqual(inner.right + 0.01);
      expect(knob.top, `${where}: knob inside, top`).toBeGreaterThanOrEqual(inner.top - 0.01);
      expect(knob.bottom, `${where}: knob inside, bottom`).toBeLessThanOrEqual(inner.bottom + 0.01);
      // And the knob touches the start edge of the track's content box in paper and the end edge in ink
      expectKnobAtSide(look, theme, where);
    }
  }
});

test('AC-005-4: activating the toggle by click, Enter and Space switches the theme and its state without a reload', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the home page in each language, system light, no stored choice, showing the light state
  for (const view of ['home (es)', 'home (en)'].map(viewNamed)) {
    const where = view.name;
    await openIn(site, view, 'paper');
    expectState(await site.themeToggleLook(), 'paper', `${where} at first`);
    await site.markDocument();
    // When the visitor activates the toggle by click
    await site.activateThemeToggle('click');
    // Then, without a reload, the page is in ink and the toggle shows the dark state and is pressed
    expect(await site.activeTheme(), `${where}: click`).toBe('ink');
    expectState(await site.themeToggleLook(), 'ink', `${where} after click`);
    expect((await site.themeToggle()).pressed, `${where} after click`).toBe('true');
    // And Enter returns to paper and the light state
    await site.activateThemeToggle('Enter');
    expect(await site.activeTheme(), `${where}: Enter`).toBe('paper');
    expectState(await site.themeToggleLook(), 'paper', `${where} after Enter`);
    expect((await site.themeToggle()).pressed, `${where} after Enter`).toBe('false');
    // And Space switches it once more, to the dark state
    await site.activateThemeToggle('Space');
    expect(await site.activeTheme(), `${where}: Space`).toBe('ink');
    expectState(await site.themeToggleLook(), 'ink', `${where} after Space`);
    expect((await site.themeToggle()).pressed, `${where} after Space`).toBe('true');
    // And the page was never reloaded
    expect(await site.documentIsMarked(), `${where}: no reload`).toBe(true);
  }
});

test('AC-005-5: the toggle shows the stored theme from its first frame, and follows the system only without a stored choice', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Every page from here on records the toggle in the first frame in which it is rendered
  await site.watchThemeToggleFirstFrame();
  // Given a stored ink with the system light, and a stored paper with the system dark
  for (const [stored, system] of [
    ['ink', 'light'],
    ['paper', 'dark'],
  ] as const) {
    for (const lang of ['es', 'en'] as const) {
      const where = `stored ${stored}, system ${system}, ${lang}`;
      await site.rememberTheme(stored);
      await site.systemPrefers(system);
      // When a visitor opens the first post its blog index lists
      await site.visitListedPost(lang);
      // Then in the first frame the toggle already looks like the stored theme, whatever aria-pressed said then
      expectState(await site.themeToggleLookInFirstFrame(), stored, `${where}: first frame`);
      // And once the page has loaded the look and aria-pressed still match the stored theme
      expectState(await site.themeToggleLook(), stored, `${where}: loaded`);
      expect((await site.themeToggle()).pressed, `${where}: pressed`).toBe(stored === 'ink' ? 'true' : 'false');
    }
  }

  // And given no stored choice and a page in paper with the system light
  for (const lang of ['es', 'en'] as const) {
    const where = `no stored choice, ${lang}`;
    const fresh = await Site.freshVisitor(page.context().browser()!, new URL(page.url()).origin, { javaScript: true });
    try {
      await fresh.systemPrefers('light');
      await fresh.visitHome(lang);
      expectState(await fresh.themeToggleLook(), 'paper', `${where}: system light`);
      await fresh.markDocument();
      // When the system preference changes to dark, the toggle shows the dark state without a reload
      await fresh.systemPrefers('dark');
      expect(await fresh.activeTheme(), `${where}: page follows the system`).toBe('ink');
      expectState(await fresh.themeToggleLook(), 'ink', `${where}: system turned dark`);
      // And returns to the light state when the system changes back to light
      await fresh.systemPrefers('light');
      expectState(await fresh.themeToggleLook(), 'paper', `${where}: system back to light`);
      // And the page was never reloaded
      expect(await fresh.documentIsMarked(), `${where}: no reload`).toBe(true);
    } finally {
      await fresh.leave();
    }
  }

  // And given a stored paper, when the system preference changes to dark, the toggle keeps the light state
  for (const lang of ['es', 'en'] as const) {
    const where = `stored paper, ${lang}`;
    await site.rememberTheme('paper');
    await site.systemPrefers('light');
    await site.visitHome(lang);
    expectState(await site.themeToggleLook(), 'paper', `${where}: at first`);
    await site.markDocument();
    await site.systemPrefers('dark');
    expect(await site.activeTheme(), `${where}: page keeps the stored theme`).toBe('paper');
    expectState(await site.themeToggleLook(), 'paper', `${where}: system turned dark`);
    expect(await site.documentIsMarked(), `${where}: no reload`).toBe(true);
  }
});

test('AC-005-6: the toggle is one named, keyboard-operable button at the end of the navigation, outlined whole', async ({
  page,
}) => {
  const site = new Site(page);
  // Given each toggle view in both themes
  for (const view of TOGGLE_VIEWS) {
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}`;
      // When a visitor opens it
      await openIn(site, view, theme);
      // Then the navigation holds exactly one toggle, a button of type button, last, after the language switch
      const placement = await site.themeTogglePlacement();
      expect(placement.togglesInNavigation, `${where}: toggles in navigation`).toBe(1);
      expect(placement.togglesInPage, `${where}: toggles in page`).toBe(1);
      expect(placement.tag, `${where}: element`).toBe('BUTTON');
      expect(placement.type, `${where}: type`).toBe('button');
      expect(placement.lastItem, `${where}: last item of the navigation`).toBe(true);
      expect(placement.afterLanguageSwitch, `${where}: after the language switch`).toBe(true);
      // And its role is button, with the pressed state of the theme shown
      const toggle = await site.themeToggle();
      expect(toggle.role, `${where}: role`).toBe('button');
      expect(toggle.pressed, `${where}: pressed`).toBe(theme === 'ink' ? 'true' : 'false');
      // And its accessible name is the theme.toggle string, whatever the visible words, in both states
      expect(toggle.name, `${where}: name`).toBe(WORDS[view.lang].name);
      await site.activateThemeToggle('click');
      expect((await site.themeToggle()).name, `${where}: name after switching`).toBe(WORDS[view.lang].name);
    }
  }

  // And when it is focused with the keyboard it shows a solid 2px ink outline offset 2px around both words and the track
  for (const view of TOGGLE_VIEWS) {
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}`;
      await openIn(site, view, theme);
      expect(await site.tabToThemeToggle(), `${where}: reachable by Tab`).toBe(true);
      const ring = await site.focusRing();
      expect(ring.tag, `${where}: focused element`).toBe('BUTTON');
      expect(ring.outlineStyle, `${where}: outline style`).toBe('solid');
      expect(ring.outlineWidth, `${where}: outline width`).toBe('2px');
      expect(ring.outlineColor, `${where}: outline colour`).toBe(palette(theme).ink);
      expect(ring.outlineOffset, `${where}: outline offset`).toBe('2px');
      const look = withParts(await site.themeToggleLook(), where);
      const outlined = look.button;
      for (const [name, rect] of [
        ['word for light', look.light.rect],
        ['track', look.track.rect],
        ['word for dark', look.dark.rect],
      ] as const) {
        expect(rect.left, `${where}: ${name} inside the outlined box, left`).toBeGreaterThanOrEqual(
          outlined.left - 0.5,
        );
        expect(rect.right, `${where}: ${name} inside the outlined box, right`).toBeLessThanOrEqual(
          outlined.right + 0.5,
        );
        expect(rect.top, `${where}: ${name} inside the outlined box, top`).toBeGreaterThanOrEqual(outlined.top - 0.5);
        expect(rect.bottom, `${where}: ${name} inside the outlined box, bottom`).toBeLessThanOrEqual(
          outlined.bottom + 0.5,
        );
      }
    }
  }
});

test('AC-005-7: the toggle uses no signal, icon, image, emoji, shadow, gradient or rounded corner in any state', async ({
  page,
}) => {
  test.slow();
  const site = new Site(page);
  // Given each toggle view in both themes, with the toggle loaded, focused, hovered and after one activation
  for (const view of TOGGLE_VIEWS) {
    for (const theme of THEMES) {
      const states: [string, () => Promise<void>][] = [
        ['loaded', async () => {}],
        [
          'focused',
          async () => {
            expect(await site.tabToThemeToggle(), 'reachable by Tab').toBe(true);
          },
        ],
        ['hovered', () => site.pointerOverThemeToggle()],
        ['activated', () => site.activateThemeToggle('click')],
      ];
      await openIn(site, view, theme);
      for (const [state, reach] of states) {
        await reach();
        const where = `${view.name} in ${theme}, ${state}`;
        const shown = await site.activeTheme();
        expect(shown, `${where}: a theme is shown`).not.toBe('unknown');
        const shownTheme = shown as Theme;
        // When a visitor looks at it, then nothing inside the toggle, the button included, uses signal
        const audit = (await site.themeToggleAudit(shownTheme))!;
        expect(audit, `${where}: the toggle exists`).not.toBeNull();
        expect(audit.elements.length, `${where}: the toggle has parts`).toBeGreaterThan(3);
        for (const el of audit.elements) {
          expect(el.signalProperties, `${where}: ${el.name} uses signal`).toEqual([]);
          // And no shadow, no gradient or image, square corners, nothing generated by CSS
          expect(el.boxShadow, `${where}: ${el.name} box shadow`).toBe('none');
          expect(el.textShadow, `${where}: ${el.name} text shadow`).toBe('none');
          expect(el.backgroundImage, `${where}: ${el.name} background image`).toBe('none');
          expect(el.radii, `${where}: ${el.name} corners`).toEqual(['0px', '0px', '0px', '0px']);
          expect(el.generatedContent, `${where}: ${el.name} generated content`).toEqual([]);
        }
        // And the signature rule is still the only element counting toward the red budget
        expect(await site.elementsUsingSignal(shownTheme), `${where}: red budget`).toEqual(['signature-rule']);
        // And it holds no image-like element and no text but the letters of the two words
        expect(audit.forbiddenElements, `${where}: img, svg, picture, canvas or object`).toBe(0);
        const words = WORDS[view.lang];
        expect(audit.text.replace(/\s+/g, ''), `${where}: rendered text`).toBe(`${words.light}${words.dark}`);
      }
    }
  }
});

test('AC-005-8: at 375px and 320px the toggle stays on one line inside the viewport and the page does not scroll sideways', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the pages at a 375px-wide viewport and at a 320px one, in both themes
  for (const width of [375, 320]) {
    await site.atViewport(width);
    for (const view of NARROW_VIEWS) {
      for (const theme of THEMES) {
        const where = `${view.name} in ${theme} at ${width}px`;
        // When a visitor opens them
        await openIn(site, view, theme);
        const look = withParts(await site.themeToggleLook(), where);
        // Then the two words and the track overlap vertically, so they do not wrap onto separate lines
        expect(overlapVertically(look.light.rect, look.track.rect), `${where}: light word and track on one line`).toBe(
          true,
        );
        expect(overlapVertically(look.track.rect, look.dark.rect), `${where}: track and dark word on one line`).toBe(
          true,
        );
        expect(overlapVertically(look.light.rect, look.dark.rect), `${where}: both words on one line`).toBe(true);
        // And the toggle's box lies entirely within the viewport
        expect(look.button.left, `${where}: toggle left edge`).toBeGreaterThanOrEqual(0);
        expect(look.button.right, `${where}: toggle right edge`).toBeLessThanOrEqual(look.viewportWidth);
        // And the page does not scroll horizontally
        expect(await site.scrollsHorizontally(), `${where}: horizontal scroll`).toBe(false);
      }
    }
  }
});

test('AC-005-9: with forced colours active the knob stays visible and on the correct side in both states', async ({
  page,
}) => {
  const site = new Site(page);
  // Given the home page in each language with forced colours active
  await site.forcedColours(true);
  for (const view of ['home (es)', 'home (en)'].map(viewNamed)) {
    // When a visitor opens it in the light state and in the dark state
    for (const theme of THEMES) {
      const where = `${view.name} in ${theme}, forced colours`;
      await openIn(site, view, theme);
      const look = withParts(await site.themeToggleLook(), where);
      // Then the knob is visible: its fill differs from what is inside the track, or it has a border that does
      const interior = look.track.interiorBackground;
      // A qualifying fill or border colour has nonzero alpha: a transparent one shows the interior through it.
      const filled = alphaOf(look.knob.background) > 0 && look.knob.background !== interior;
      const outlined = look.knob.borders.some(
        (b) =>
          b.style !== 'none' && b.style !== 'hidden' && px(b.width) > 0 && alphaOf(b.color) > 0 && b.color !== interior,
      );
      expect(
        filled || outlined,
        `${where}: knob is visible (fill ${look.knob.background}, track interior ${interior}, borders ${JSON.stringify(look.knob.borders)})`,
      ).toBe(true);
      // And it sits on the correct side of the track
      expectKnobAtSide(look, theme, where);
    }
  }
});
