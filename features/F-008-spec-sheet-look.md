---
id: F-008
tier: T1
status: done
phase: closed
triggers: []
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0002-monochrome-code-highlighting.md, ../docs/adr/0003-theme-application.md]
---

## Intent

> "I will make a redisign on my site."

> "I create a backup for v1. The new files are in design-system folder. read the brief and analize how to move forward"

The requested scope is the "F-008 — Spec-sheet look (T1)" section of `design-system/site-redesign-v2-brief.md`, which Rodrigo committed on this branch with the v2 `design-system/README.md`, `tokens.css` and `tokens.json`. That brief replaces the earlier generic brief he pasted in the session (it says so in its first paragraph).

Desired outcome: every page of the site looks the way `design-system/README.md` v2 describes for the site shell and page headers, in both themes. That means cool white paper, a navy dark theme, Chakra Petch / IBM Plex Sans / IBM Plex Mono served from the site itself, the `RA-01` unit tag and the wordmark in the header, a red chamfered kicker tag as the one red element, square code blocks and the caution stripe at the foot of every page. Routes, content and the theme mechanism do not change.

Tier: **T1**. It needs more than one session, rewrites v1 acceptance assertions and adds new ones, so it fails the T0 test. It touches no T2 trigger. `contracts/`, `src/content.config.ts`, `astro.config.mjs` and `wrangler.jsonc` stay as they are, no personal data is involved, nothing is sent from the site, and everything can be reverted.

Unchanged, and protected by the criteria below:

- Routes and content.
- The theme mechanism (ADR 0003): the `theme` storage key, the values `paper` and `ink`, the theme ids in `tokens.css`, following the system without JavaScript, and the head script.
- Monochrome code highlighting (ADR 0002) and the code-block label.
- The 680px text column and the page margins.
- The link and focus rules (README, Links and focus).
- The theme toggle's design and behaviour (F-005).

Out of scope:

- **Favicon redraw.** Rodrigo supplies the five drawn files. Swapping them is a separate T0 PR.
- **F-009, the post spec sheet.** This also covers essay numbers (`ENSAYO · 014`), reading time, status, numbered parts (①②③) and the `lede` under the post title.
- **OG images** (F-010 in the brief). The site has no OG image or `og:` meta today.
- **A footer.** The caution stripe alone marks the page foot.
- **Diagrams and charts.** No component exists yet.
- **Circled part numbers** and registration ticks.
- **Highlighting one code line with a 4px `signal` bar** (README, Code). F-002 left this out too, and it would be a second red element.
- **The design-lint change** (brief Part H.2), README additions and moving the brief out of `design-system/`. These are protected and only a person changes them (see the Log).
- **The home page title.** It reads "Rodrigo Adones", the same as the new wordmark directly above it (see the Log, observation for Rodrigo).

## Behavior (EARS)

REQ-008-1: The site shall serve, from its own origin only, Chakra Petch at 600 and 700, IBM Plex Sans at 400, 500 and 400 italic, and IBM Plex Mono at 400, 500 and 400 italic. It shall declare, request and use no Newsreader face.

REQ-008-2: When a page loads, the site shall preload the IBM Plex Sans 400 normal file and no other font file.

REQ-008-3: The site shall set text in the v2 type styles of `design-system/tokens.css`:

- IBM Plex Sans for reading text (`body`);
- Chakra Petch 600 for the post title (`display`, or `h1` below 640px), page titles (`h1`) and section headings (`h2`);
- IBM Plex Mono for labels and code, as before.

REQ-008-4: The site shall render the `paper` and `ink` themes with the v2 colour values of `design-system/tokens.css`. The `ink` ground is deep navy, never black.

REQ-008-5: The site shall start the header of every page with one link to the home page of the page's language. The link holds the `RA-01` unit tag (a `navy` tag with a `chamfer-sm` top-right cut and `on-navy` text in `unit` type), followed by the wordmark "Rodrigo Adones" in Chakra Petch 600, and it comes before the navigation.

REQ-008-6: When the header link to the home page receives keyboard focus, the site shall show the full 2px `ink` focus outline, offset 2px, with no part of it clipped by the chamfer.

REQ-008-7: The site shall put a kicker tag in place of the signature rule on every page and post header. The kicker tag is the kicker text in `label` type and `on-signal` colour on a `signal` tag with a `chamfer-sm` top-right cut. Leaving out running-text links, it shall be the only element in any view that uses `signal`.

REQ-008-8: The site shall show the caution stripe exactly once on every page, as the last thing at the page foot. It shall be hidden from assistive technology and look the same in both themes.

REQ-008-9: The site shall render no rounded corner (code blocks included), shadow, gradient or banned font family. The only background image on any page shall be the caution stripe.

REQ-008-10: The site shall keep the theme mechanism and the theme toggle exactly as F-002 and F-005 define them, now showing the v2 palettes. A choice a device stored under the `theme` key before the migration shall still apply after it.

## Acceptance criteria

Common ground for every criterion below, unless it says otherwise:

- **Every view:** `/`, `/sobre-mi/`, `/blog/`, `/en/`, `/en/about/`, `/en/blog/`, every published post linked from the Spanish and English blog indexes (rendering fixtures included), and the Spanish and English not-found pages.
- **Themes:** each view is checked in both themes, set the way F-002 and F-007 already do it: no stored choice, with the system emulated as light for `paper` and dark for `ink`.
- **Widths:** each view is checked at viewports 1280px and 390px wide.
- **Expected values:** they come from `design-system/tokens.css` v2, which the tests read, never from `src/`. Where a criterion also writes a literal hex value, the test pins that literal too. That way a stale `tokens.css` cannot make a v1 page pass.
- **Hooks:** elements are found through the test hooks in ASSUMPTION-1.

AC-008-1 (REQ-008-1)
Given an empty browser cache
When a visitor opens every view, activates the theme toggle and reloads
Then every request goes to the site's own origin
And each of these eight faces is matched by a declared font face that has loaded from the site's own origin and whose file was requested:

- Chakra Petch 600 normal and 700 normal;
- IBM Plex Sans 400 normal, 500 normal and 400 italic;
- IBM Plex Mono 400 normal, 500 normal and 400 italic.

The match follows the existing font-face rule: same family, same declared style, and a declared weight (single value or range) that includes the required weight.
And no declared font face has the family Newsreader, no requested URL contains "newsreader" (case-insensitive), and no rendered element's computed `font-family` names Newsreader
(Source: README, Typography: "Three families … self-host them in the site"; brief, F-008 scope 1.)

AC-008-2 (REQ-008-2)
Given every view
When its HTML is loaded
Then the document head has exactly one `<link rel="preload" as="font">`. It has `type="font/woff2"` and `crossorigin`, and its `href` resolves to the same URL as the source of the declared IBM Plex Sans 400 normal face
(Source: brief, F-008 scope 1: "Change the `<link rel="preload">` … to IBM Plex Sans 400 (the body face)".)

AC-008-3 (REQ-008-3)
Given every view at a viewport 1280px wide, in both themes
When a visitor opens it
Then text is set as follows (the family is the first entry of the computed `font-family`):

- Body paragraphs: IBM Plex Sans 18px/29px, weight 400 (`body`).
- Text in table body cells that is not code: the same. The rendering fixtures have tables, and the check fails if none is found.
- A post title: Chakra Petch 56px/60px, weight 600, letter-spacing -0.01em (`display`).
- Page titles: Chakra Petch 40px/46px, weight 600 (`h1`).
- Markdown `##` section headings in post bodies: Chakra Petch 28px/34px, weight 600 (`h2`). Each rendering fixture has at least one, and the check fails if none is found.
- Post-list title links: IBM Plex Sans (ASSUMPTION-6).
- Kickers, navigation items and code-block labels: IBM Plex Mono 12px/16px, weight 500, uppercase, letter-spacing 0.08em (`label`), unchanged.
- Code-block text and inline code: IBM Plex Mono 15px/24px, weight 400 (`code`), unchanged.

(Source: README, Typography; `tokens.css` type styles; brief, F-008 scope 2.)

AC-008-4 (REQ-008-3)
Given every post view at a viewport 390px wide, in both themes
When a visitor opens it
Then the post title is Chakra Petch 40px/46px, weight 600 (`h1`), instead of `display`
And body paragraphs, page titles and section headings keep the styles in the previous criterion
And the page does not scroll horizontally
(Source: README, Layout and spacing: "Below 640px, set the post title in `h1`".)

AC-008-5 (REQ-008-4)
Given every view
When a visitor opens it in the `paper` theme
Then the page background is `--paper` (#eceeec), body text is `--ink` (#14171c), and metadata (kickers outside the kicker tag, post-list dates) is `--ink-muted` (#4c525c)
And in the `ink` theme the page background is the ink theme's `--paper`, deep navy #141d33 (not black), body text is #e6e9ee and metadata is #a9b2c3
And code blocks sit on the active `--paper-raised` (#f7f8f7 in `paper`, #1d2b4f in `ink`) with a 1px `--rule` edge (#b9bdc0 in `paper`, #34425f in `ink`)
(Source: README, Color: "the dark theme is deep navy, never black"; `tokens.css`.)

AC-008-6 (REQ-008-5)
Given every view in both themes, at 1280px and at 390px
When a visitor opens it
Then the header (the `banner` landmark) contains exactly one home link (`site-home`). It is the first link in the header, it comes before the `navigation` landmark and is not inside it, and its `href` is the home of the page's language (`/` on Spanish pages, the not-found page included, and `/en/` on English pages)
And inside it, from left to right on one line (their boxes overlap vertically), are the unit tag (`unit-tag`) and the wordmark (`wordmark`)
And the unit tag reads exactly "RA-01". It uses Chakra Petch 15px/20px, weight 700, letter-spacing 0.06em (`unit`). Its background is the active `--navy` (#1d2b4f in `paper`, #3b5594 in `ink`), its text is the active `--on-navy` (#eceeec in `paper`, #e6e9ee in `ink`), and its four border radii are 0
And the wordmark reads exactly "Rodrigo Adones", with no text transform, in Chakra Petch at weight 600, in the active `--ink`
And the link's accessible name is "Rodrigo Adones" (ASSUMPTION-4)
And at 390px both the unit tag and the wordmark lie entirely inside the viewport, and the page does not scroll horizontally
(Source: README, Shape, Unit tag: "`RA-01` in `unit` type on a `navy` chamfered tag, `on-navy` text. It precedes the wordmark"; Name and logo: "Chakra Petch 600 in `ink`"; Channels, Blog post: "header with unit tag + wordmark and `label` nav"; brief, F-008 scope 3.)

AC-008-7 (REQ-008-5)
Also covers REQ-008-7.
Given every view in both themes, at 1280px
When a visitor opens it
Then the unit tag and the kicker tag each have their top-right corner cut at 45° by `chamfer-sm` (8px) and their other three corners square, as their rendered pixels show:

- Row 1px below the tag's top edge: the pixel 10px from the right edge is the tag fill, and the pixel 3px from the right edge is the colour behind the tag (the active `--paper`).
- Column 1px left of the tag's right edge: the pixel 3px below the top edge is the colour behind the tag, and the pixel 10px below the top edge is the tag fill.
- The pixels 1px inside the top-left, bottom-left and bottom-right corners are the tag fill.

(Source: README, Shape, Chamfer: "a cut on the top-right corner, `chamfer-sm` on tags … Everything else is square".)

AC-008-8 (REQ-008-6)
Given every view in both themes
When a keyboard user moves focus to the header home link with Tab
Then the link shows a solid 2px outline in the active `--ink`, offset 2px
And the link and every ancestor of it have a computed `clip-path` of `none`
And in a screenshot of the focused link, the outline is drawn in the active `--ink` at all four corners, the top-right corner included: for each corner, the pixel 1px inside the outline's outer corner
(Source: README, Links and focus: "Focus is a solid 2px outline in `ink`, offset 2px, on every link and control … Never remove it"; ASSUMPTION-3.)

AC-008-9 (REQ-008-7)
Given every page header (home, about, blog index, not-found) and every post header, in both languages and both themes
When a visitor opens it
Then no element has the test hook `signature-rule`
And exactly one kicker tag (`kicker-tag`) appears. It contains the kicker (`kicker`), whose rendered text is the same as before the migration: "RODRIGOADONES.COM" on pages (ASSUMPTION-2), and the date in the page language, then " · " and the first tag when it is not blank, on posts
And the kicker tag's background is the active `--signal` (#d0202a in `paper`, #ff6a5f in `ink`). The kicker text is the active `--on-signal` (#ffffff in `paper`, #141d33 in `ink`) in `label` type (IBM Plex Mono 12px/16px, weight 500, uppercase, letter-spacing 0.08em)
And the kicker tag is narrower than the text column (it fits its text, ASSUMPTION-5), and its left edge lines up with the title's left edge
And the `<h1>` is the element directly after the kicker tag, below it, with 4px (`space-1`) between the bottom of the kicker tag and the top of the title
(Source: README, Shape, Kicker tag: "`label` text … on a `signal` chamfered tag"; Typography: "`display` … Preceded by a kicker tag"; Color: "Text on `signal` is `on-signal`"; brief, F-008 scope 4.)

AC-008-10 (REQ-008-7)
Given every view in both themes: at rest, with the theme toggle focused, and with the pointer over a navigation link
When a visitor opens it
Then, leaving out running-text links, exactly one rendered element uses the active `--signal` in any colour property (text, background, border, outline or text-decoration), and it is the kicker tag
And no standalone link (navigation, post-list titles, the home page's link to the blog, the header home link) is `--signal`
(Source: README, Color: "`signal` red is a budget … at most one red element per view"; Links and focus: "A link counts toward the one-red-thing budget only when it stands alone"; AGENTS.md, Visual design.)

AC-008-11 (REQ-008-8)
Given every view in both themes, at 1280px and at 390px
When a visitor opens it and scrolls to the bottom
Then exactly one caution stripe (`caution-stripe`) is rendered, and it is the last rendered element of the page:

- its bottom edge is at the bottom of the document, and no rendered content lies below it;
- it is `--stripe-pitch` (14px) tall, starts at the viewport's left edge and is as wide as the viewport.

And it is hidden from assistive technology (`aria-hidden="true"`, absent from the accessibility tree) and holds no text
And its computed background image is one `url(...)` on the site's own origin, which answers 200 with an SVG content type
And it looks the same in both themes: the computed background image is identical, and a screenshot crop of the stripe in `paper` is pixel-identical to the same crop in `ink`
And no rendered element uses the `--caution` colour (#e8b400) in any CSS colour property: the caution yellow appears only inside the stripe image
(Source: README, Shape, Caution stripe: "at the very bottom of a page … Once per surface. It looks the same in both themes. On the site it is a static SVG pattern file used as a background image, not a CSS gradient"; Color: "`caution` yellow appears in exactly one place"; brief, F-008 scope 3; ASSUMPTION-7.)

AC-008-12 (REQ-008-9)
Given every view in both themes
When a visitor opens it
Then:

- every corner radius of every rendered element is 0, code blocks included (the old 2px exception is gone);
- no element has a box or text shadow;
- no background image is a gradient;
- the only rendered element whose computed `background-image` is not `none` is the caution stripe;
- no computed font family names Inter, Roboto, Poppins, Space Grotesk, Montserrat or Orbitron.

And each code block (in the rendering fixtures) keeps its `--paper-raised` background, 1px solid `--rule` border, 16px padding and label, with square corners
(Source: README, Shape, Chamfer: "Everything else is square (`radius-0`)"; Code: "square corners"; Typography: banned fonts; Color: "Never add … gradients"; brief, F-008 scope 2.)

AC-008-13 (REQ-008-10)
Given no theme choice is stored and the system is set to light
When a visitor opens `/` and activates the theme toggle
Then the page shows the ink theme (ground #141d33, text #e6e9ee), `<html>` has `data-theme="ink"`, the toggle reports `aria-pressed="true"`, and `localStorage['theme']` is `ink`
And after a reload, and on `/en/`, the page is still in the ink theme
And given a device that stored `paper` under `theme` while the system is dark, or `ink` while the system is light, the page opens in the stored theme with the v2 colours, from before the body exists (the existing check that no frame is painted in the system theme)
And with JavaScript disabled, the page follows the system (ground #141d33 for dark, #eceeec for light) and the toggle is not shown
And the toggle keeps its F-005 look and position: the last item of the navigation, with the word for light, a square `--ink` hairline track with its knob, and the word for dark, and no `signal`
(Source: ADR 0003; README, Color: "The site follows the system setting through `prefers-color-scheme` with no JavaScript; a `data-theme` attribute on `<html>` overrides it"; brief, "What does not change".)

## Existing criteria re-expressed

The closed feature docs (F-002, F-003, F-005, F-007) are not edited (F-007 ASSUMPTION-10 precedent). This section records which existing assertions encode v1 and how the test-author changes them. Criterion IDs, test titles and behaviour-index lines stay, except where noted. The test-author works from the v2 README, the brief and this doc, without reading `src/`.

**F-002 (`tests/acceptance/F-002-design-system.spec.ts`)**

- `expectType` family helper: `'serif' → 'Newsreader'` becomes three families (`display` → Chakra Petch, `sans` → IBM Plex Sans, `mono` → IBM Plex Mono).
- AC-002-1:
  - body paragraphs 19/30 → 18/29 in IBM Plex Sans;
  - post title (`display`), page title (`h1`), section heading (`h2`) and the post title below 640px: weight 500 → 600, family Newsreader → Chakra Petch;
  - display letter-spacing -0.01em.
- AC-002-3: "the signature rule is ink-theme `--signal`" becomes "the kicker tag background is ink-theme `--signal`". The palette values come from `tokens.css`, so the colour values change on their own.
- AC-002-12: the signature-rule checks (count 1, 48 × 4px, `signal`, square) become kicker-tag checks: count 1, `signal`, title directly after it with a 4px gap. Chamfer and colours are covered by AC-008-7 and AC-008-9. The test title names the signature rule, so it changes, and `pnpm behavior:index` regenerates the line.
- AC-002-13: unchanged while ASSUMPTION-2 holds ("RODRIGOADONES.COM" on pages; date and pillar on posts). `kicker` stays the hook of the kicker text.
- AC-002-14 and AC-002-20: code-block corner radius `2px` → `0px`.
- AC-002-15: the post-list title font `toContain('Newsreader')` → IBM Plex Sans (ASSUMPTION-6). Links and focus are otherwise unchanged. The new header home link is one more keyboard stop, so it must show the outline too.
- AC-002-16: the required faces (Newsreader 400, 500, 600, normal and italic, plus Plex Mono) become the eight faces of AC-008-1.
- AC-002-17: `['signature-rule']` → `['kicker-tag']` in all three states. The test title names the signature rule, so it changes.
- AC-002-18:
  - the radius exception for `pre` in a code block (`2px`) goes, so every radius must be 0;
  - add Orbitron to the banned list;
  - its gradient check matches only `gradient` in `background-image`, so the stripe's `url(...)` passes it as written. The "only background image is the stripe" rule is AC-008-12. The test title mentions "rounded corners other than code blocks", so it changes.

**F-003 (`tests/acceptance/F-003-markdown-tables.spec.ts`)**

- `isSerif` (Newsreader) for body-cell text → IBM Plex Sans 18px/29px, weight 400 (AC-003-4, which is "set like the post body").
- The other table checks (hairlines, `label` headers, `code` numbers, `backgroundImage: none` on table parts) are unaffected.

**F-005 (`tests/acceptance/F-005-theme-switch.spec.ts`)**

- AC-005-7, the red budget (around line 421): `['signature-rule']` → `['kicker-tag']`.
- Everything else reads colours from `tokens.css` and should pass unchanged.

**F-007 (`tests/acceptance/F-007-content-agnostic-tests.spec.ts`)**

- AC-007-3:
  - "one signature rule" and the rule colour → one kicker tag with a `signal` background;
  - the paragraph family `/^Newsreader/` → `/^IBM Plex Sans/` and the size 19/30 → 18/29;
  - the red budget `['signature-rule']` → `['kicker-tag']`.

**DSL and driver**

- `dsl/site.ts`: `FontSystem` → `'Chakra Petch' | 'IBM Plex Sans' | 'IBM Plex Mono'`. `signatureRules()` is replaced by a kicker-tag reader.
- `driver/browser.ts`:
  - `signatureRules()` and `headerStack()` look for `signature-rule`; they move to `kicker-tag`;
  - `designViolations()` changes as AC-002-18 above says.
- `dsl/palette.ts`: add `navy`, `onNavy`, `onSignal` and `caution`. The `[data-theme="ink"]` block has no `--caution`, so it falls back to the `:root` value: the stripe and caution are the same in both themes. Do not parse `--inverse`, which is `var(--navy)` in `paper`.
- New readers: unit tag, wordmark, header home link, chamfer pixel sampling, caution stripe (box, background image, accessibility, crop), preload links, background-image census.

## Assumptions

- ASSUMPTION-1 (test hooks; the test-author does not read `src/`):
  - `data-testid="site-home"` on the header home link, `unit-tag` on the unit tag box, `wordmark` on the wordmark;
  - `kicker-tag` on the kicker tag box (it replaces `signature-rule`), and `kicker` on the element inside it whose `innerText` is the kicker;
  - `caution-stripe` on the stripe element.

  Existing hooks stay (`lang-switch`, `blog-link`, `post-link`, `post-list`, `not-found`, `theme-toggle` and its parts, `code-block`, `code-label`, `running-text`). Reversible.

- ASSUMPTION-2 (confirmed by Rodrigo on 2026-12-20: keep the site kicker; the kicker on non-post pages). The brief says the kicker tag's text "is today's kicker … the site kicker for pages", so home, about, blog index and not-found keep "rodrigoadones.com", uppercased by CSS. This option adds no string, keeps AC-002-13 as it is, and is easy to change later. Its cost: the domain sits right under the new "RA-01 Rodrigo Adones" wordmark, so the name appears twice near the top of every page. The alternatives each have a cost too:
  - (b) the section name from the existing `nav.*` strings (INICIO/HOME, SOBRE MÍ/ABOUT, BLOG). This repeats the `<h1>` directly below it on the about and blog pages ("BLOG" above "Blog", "SOBRE MÍ" above "Sobre mí"), and the not-found page needs a new string.
  - (c) a section code in the spec-sheet voice (for example `SEC · 01`). It needs new strings and a numbering rule the README does not define.
  - (d) no kicker tag on non-post pages. The README requires a kicker tag only before a `display` title, and page titles use `h1`. Such pages would then have no `signal` element.

  If Rodrigo picks another option, AC-008-9, AC-002-13 and AC-007-3 change before the test-author starts.

- ASSUMPTION-3 (chamfer mechanism): the chamfer is a `clip-path` polygon built from `var(--chamfer-sm)` on an inner element (the unit tag box and the kicker tag box). The focusable `<a>` is never clipped, and neither is any of its ancestors, so the focus outline is drawn in full (AC-008-8). The kicker tag is not focusable. Reversible.
- ASSUMPTION-4 (home link name): the header home link is one `<a>` that holds both the unit tag and the wordmark. The unit tag is marked `aria-hidden="true"` as a visual mark, so the accessible name is "Rodrigo Adones". The visible "RA-01 Rodrigo Adones" contains that name (WCAG 2.5.3, label in name). The link has no `aria-current` and is not a navigation item. Its outline and hover are the standard link focus. It does not change colour on hover (the most restrained option). Reversible.
- ASSUMPTION-5 (confirmed by Rodrigo on 2026-12-20; tag sizes, the README sets none): both tags fit their text (`inline-block` or `fit-content`), with `space-1` vertical and `space-2` horizontal padding, from spacing tokens only. The wordmark is Chakra Petch 600 at the `unit` size and line height (15px/20px), with no letter-spacing and no uppercase, so tag and wordmark share one line. Only family, weight, colour and text are pinned by a criterion; the implementer may adjust sizes within the tokens. Reversible.
- ASSUMPTION-6 (confirmed by Rodrigo on 2026-12-20; post-list titles): post-list title links keep inheriting the reading family, which is now IBM Plex Sans. F-002 DECISION-5 kept them in "the reading face", and the v2 README reserves Chakra Petch for titles, the wordmark and the unit tag. Their colour (`--ink`), underline and hover stay as DECISION-5 set them. Reversible.
- ASSUMPTION-7 (confirmed by Rodrigo on 2026-12-20, not sticky; caution stripe geometry): the README says the band is "`stripe-pitch` wide" without naming a height or a repeat. Reading: the band is `--stripe-pitch` (14px) tall. The SVG pattern repeats every `--stripe-pitch` along it, one `caution` and one `#14171c` 45° stripe per 14px tile. It spans the full viewport width as page chrome, below `main`, with no margin under it. The SVG holds the two literal colours (an SVG used as a CSS background cannot read custom properties), and `#14171c` is the README's stated exception. The README places it "at the very bottom of a page", so it is not sticky or fixed. Reversible.
- ASSUMPTION-8 (fonts on disk): new WOFF2 files and OFL licence texts in `public/fonts/`, taken once from pinned Fontsource packages unpacked in a scratch directory, not added as dependencies (F-002 plan precedent). Static files with stable names, Latin subset, `font-display: swap`. The source package, version and original file name of each go in the header comment of `src/styles/fonts.css`. The Newsreader files, their `@font-face` rules and `OFL-Newsreader.txt` are deleted. Reversible.
- ASSUMPTION-9 (restated values): rules that copy type values because Markdown output cannot take classes keep doing so, with tokens only and their sync comment. These are the post title below 640px (F-002 ASSUMPTION-18), `.prose h2` (DECISION-14) and inline code (DECISION-16). They are updated to v2, `font-family: var(--font-display)` and weight 600 for the titles. `var(--font-serif)`, `var(--signature-rule)` and `var(--radius-sm)` no longer exist in v2 `tokens.css`, so every use in `src/` is removed or replaced.

## Open questions

None. Rodrigo confirmed ASSUMPTION-2, -5, -6 and -7 on 2026-12-20 (see the Log).

## Tasks

Gate: Rodrigo confirms ASSUMPTION-2 (and, if he wants, ASSUMPTION-5 and ASSUMPTION-7) and moves the doc to `phase: tests`. Test-author tasks run in phase `tests`, implementer tasks in phase `implementing`. Every task leaves `pnpm verify:quick` green.

Test-author:

- [x] TA1: DSL and driver support. Change `palette.ts` (navy, on-navy, on-signal, caution with the `:root` fallback), `FontSystem`, the kicker-tag reader in place of `signatureRules`/`headerStack`, and `designViolations` (no code-block radius exception, Orbitron banned, background-image census). Add new readers for the header home link, unit tag, wordmark, chamfer pixel sampling, focus-outline corner pixels, caution stripe and preload links. No raw selectors in specs (supports AC-008-1 to AC-008-13)
- [x] TA2: rewrite the v1 assertions in the F-002, F-003, F-005 and F-007 specs as listed in "Existing criteria re-expressed", and rename the test titles that name the signature rule or code-block corners (covers the re-expression of AC-002-1, -3, -12, -14, -15, -16, -17, -18, -20, AC-003-4, AC-005-7, AC-007-3)
- [x] TA3: new `tests/acceptance/F-008-spec-sheet-look.spec.ts`, one test per criterion (covers AC-008-1 to AC-008-13)
- [x] TA4: red first. Against `main` (v1) every new F-008 test must fail on an assertion, not on setup. AC-008-13 is red there through the pinned navy values. Then regenerate `behavior-index.md` and run `pnpm features:check` and `pnpm trace`. Record the results in the Log

Prerequisite at the start of `implementing` (Rodrigo, protected):

- [x] P1 (done by Rodrigo, 2026-12-20): Rodrigo applies brief Part H.2 to `harness/scripts/design-lint.mjs`: `SELF_HOSTED_FAMILIES`, the `font-family` allowlist (`--font-display|--font-sans|--font-mono|inherit`), the radius rule (`0|var(--radius-0)|var(--radius-full)`), and optionally Orbitron in `BANNED_FONTS` and a `clip-path` check for `var(--chamfer-*)`. See the Log for why this comes at this point.

Implementer:

- [x] TI1: fonts. Add the new WOFF2 files and OFL texts in `public/fonts/` (ASSUMPTION-8), write the `@font-face` rules in `src/styles/fonts.css`, preload IBM Plex Sans 400 normal in `Base.astro`, and delete the Newsreader files, rules and licence (covers AC-008-1, AC-008-2)
- [x] TI2: type and tokens. Replace every `var(--font-serif)` with `--font-display` or `--font-sans`, restate the v2 values in `base.css` (post title below 640px, `.prose h2`; inline code unchanged), and remove `border-radius: var(--radius-sm)` from `code.css`. In `table.css`, body cells inherit `body`, and `th` stays `label` (covers AC-008-3, AC-008-4, AC-008-5, AC-008-12)
- [x] TI3: shell. In `Base.astro`, `header.css` and `layout.css`: the header home link with the unit tag and wordmark before the nav, the chamfer on an inner box (ASSUMPTION-3, ASSUMPTION-4, ASSUMPTION-5), and the nav and theme toggle unchanged (covers AC-008-6, AC-008-7, AC-008-8, AC-008-13)
- [x] TI4: caution stripe. Add `public/caution-stripe.svg` and one decorative, `aria-hidden` element at the foot of `Base.astro` (ASSUMPTION-7) (covers AC-008-11, AC-008-12)
- [x] TI5: page header. In `PageHeader.astro` and `header.css`, the kicker tag replaces the signature rule (`kicker-tag` around `kicker`, `signal` with `on-signal`, `chamfer-sm`), the kicker text is unchanged (ASSUMPTION-2), and the `display` title is Chakra Petch 600 (covers AC-008-7, AC-008-9, AC-008-10)
- [x] TI6: done check. `grep -ri newsreader src tests public` returns nothing. Take the `verify` skill screenshots (home, about, blog index, one post, both themes, 1280px and 390px) for the PR. `pnpm verify` is green (covers AC-008-1 to AC-008-13 as a whole)

## Plan

Not needed (T1).

## Log

- 2026-12-20: analysis.
  - **Read:** AGENTS.md, `intent/product.md`, `design-system/README.md` v2, `tokens.css` v2, `design-system/site-redesign-v2-brief.md`, F-002, F-005, F-007, `behavior-index.md`, ADR 0002 and 0003, the acceptance specs, DSL and driver (for the v1 assertions), `harness/scripts/design-lint.mjs`, `validate-features.mjs`, `paths.mjs` and `check-tier.mjs`, and the shell components (`Base.astro`, `PageHeader.astro`, `header.css`).
  - **Tier:** T1. No T2 trigger is touched.
- 2026-12-20: **phase deviation, recorded explicitly.** `harness/roles/analyst.md` rule 7 leaves a T1 doc at `status: in-progress`, `phase: tests`. The coordinator asked for `phase: spec` instead, so that Rodrigo reviews ASSUMPTION-2 (and the sizing assumptions) before any test is written. This doc follows the coordinator. It is the more conservative option: `spec` lets no test or source change happen. Moving to `phase: tests` is Rodrigo's step.
- 2026-12-20: **process note, design lint (brief Part H.2).** The brief asks Rodrigo to change `harness/scripts/design-lint.mjs` before the test-author starts. Proposed instead: he changes it at the **start of the implementing phase** (P1 in Tasks).
  - Once that change lands, `pnpm design:check` fails on the current `src/`, which still uses `var(--font-serif)`, `var(--radius-sm)` and the Newsreader `@font-face` family.
  - The stop hook requires `pnpm verify:quick`, which includes `design:check`, so the analyst and test-author sessions would be blocked.
  - Acceptance tests are not in `verify:quick`, so red-first still holds without the lint change.
- 2026-12-20: **branch state.** Rodrigo already committed v2 `tokens.css` (brief Part H.1). It no longer defines `--font-serif`, `--signature-rule` or `--radius-sm`, which v1 `src/` still uses.
  - On this branch the built site already renders body text in fallback fonts, a zero-height signature rule and square code blocks.
  - Several F-002 acceptance tests are therefore expected to fail here before TA2, and the site is visually broken on this branch until the implementer finishes. `main` is unaffected.
  - This is why the work should merge as one PR, as the brief says.
- 2026-12-20: **contrast notes, accepted.** Values were computed from `tokens.css`. Every pair below is a README choice, not a defect.
  - **Unit tag in the ink theme:** `--navy` #3b5594 on the ground #141d33 is about 2.3:1, so the tag's shape is faint on the navy ground. Its text, `--on-navy` #e6e9ee on #3b5594, is about 5.9:1 and passes. The tag is a brand mark next to a wordmark that carries the name, so no meaning is lost.
  - **Caution stripe in the ink theme:** the `#14171c` band against the ground #141d33 is about 1.07:1, nearly invisible, so only the yellow stripes show. Accepted, because the README says the stripe "looks the same in both themes" and the stripe is decorative.
  - **Kicker tag:** `--on-signal` on `--signal` is about 5.4:1 in `paper` and 6.0:1 in `ink`, which passes for 12px `label` text.
- 2026-12-20: **observation for Rodrigo, not in scope.** The home page `<h1>` is "Rodrigo Adones", so the home page now shows the name twice at the top: the wordmark, then the title. Changing the home title is a content and design decision outside F-008.
- 2026-12-20: notes for a person (protected files, not blockers):
  - (a) The brief lives in `design-system/`, a protected folder. Once F-008 and F-009 are specified, its F-008 section is captured in this doc, and Rodrigo may move or delete the brief file.
  - (b) `design-system/README.md`: state the caution stripe's height and repeat (ASSUMPTION-7), the tag padding and wordmark size (ASSUMPTION-5), the kicker text on non-post pages (ASSUMPTION-2), and whether the post-list titles use Plex Sans (ASSUMPTION-6).
  - (c) `AGENTS.md`, Visual design: optionally add "the caution stripe appears once per page, at the foot" (brief Part H.3).
  - (d) The caution colour is written twice: in `tokens.css` and as a literal in `public/caution-stripe.svg`. The design lint does not scan `public/`. If `--caution` changes, the SVG must change with it.
  - (e) `harness/scripts/check-tier.mjs` finds the feature from a branch named `fNNN/…` or from a feature doc the PR touches. This branch (`design/system-v2`) carries this doc, so the tier is found. A branch named `f008/…` would match the convention used for earlier features.
- 2026-12-20: **owner review.** Rodrigo answered the open points and moved the doc to `phase: tests`:
  - ASSUMPTION-2: keep the site kicker ("RODRIGOADONES.COM") on non-post pages, as the analyst proposed.
  - ASSUMPTION-5: keep the tag padding and wordmark size as defined.
  - ASSUMPTION-6: post-list titles in IBM Plex Sans.
  - ASSUMPTION-7: the caution stripe is not sticky.
  - The home title "Rodrigo Adones" sitting under the new wordmark stays out of scope; Rodrigo will review it once the migration is done.
- 2026-12-20: **test-author (TA1-TA4).**
  - **Written:** `tests/acceptance/F-008-spec-sheet-look.spec.ts` with one or more tests per AC-008-1 to AC-008-13 (AC-008-6 has a second test for the built English not-found page, because the preview server cannot serve `en/404.html`: it is read structurally through `BuiltSite`). DSL and driver: `palette.ts` (navy, onNavy, onSignal, caution with the `:root` fallback, `toRgb`, `pixelToken`), `FontSystem`, `kickerTags`/`headerStack` in place of `signatureRules`/`headerStack`, `siteHeader`, pixel sampling of tags, Tab to the home link, clip-path walk, outline corner pixels, caution stripe box/image/crop, preload links, declared font families, background-image census. `designViolations` no longer allows a code-block radius and bans Orbitron.
  - **Rewritten v1 assertions:** F-002 (AC-002-1, -3, -12, -14, -15, -16, -17, -18, -20), F-003 (AC-003-4), F-005 (AC-005-7), F-007 (AC-007-3), as listed in "Existing criteria re-expressed". Renamed titles: AC-002-12, AC-002-17 and AC-002-18.
  - **Adaptation not in the list:** `metadataColours()` now leaves out kickers inside the kicker tag (their text is `on-signal`, AC-008-5). Pages other than blog indexes then have no metadata, so AC-002-2 and AC-002-3 require metadata on at least one view instead of on every view, and each metadata colour found must be `ink-muted`.
  - **Red first:** `node harness/scripts/red-first.mjs main` printed "Red first OK: every new criterion fails on an assertion against the base". On this branch (v1 `src/` with v2 `tokens.css`) the acceptance run is 53 passed, 19 failed. All F-008 tests fail except AC-008-5 and AC-008-13, which pass here because `src/` reads the already-v2 `tokens.css`; they are red against `main`.
  - **Not testable as written:** "absent from the accessibility tree" for the stripe is checked as `aria-hidden="true"`, no text and no focusable content, not through the accessibility tree itself.
  - **Prerequisite at the start of implementing:** P1 (design lint, protected, Rodrigo).
- 2026-12-20: **implementer (TI1-TI5 done, TI6 open, phase stays `implementing`).**
  - **Changed:** `public/fonts/` (Chakra Petch 600/700, IBM Plex Sans 400/500/400 italic and the OFL texts added, Newsreader files and licence removed), `src/styles/fonts.css`, preload in `Base.astro` (IBM Plex Sans 400), `base.css` and `code.css` (v2 restated values, square code blocks), `layout.css` (header home link, unit tag, wordmark, caution stripe, `--page-margin`, body as a column of at least viewport height), `header.css` and `PageHeader.astro` (kicker tag replaces the signature rule), `public/caution-stripe.svg`, `src/lib/i18n.ts` (`brand.unit` "RA-01", `brand.name` "Rodrigo Adones", both locales).
  - **Font packages (npm pack, not dependencies):** `@fontsource/chakra-petch` 5.3.1, `@fontsource/ibm-plex-sans` 5.3.1; IBM Plex Mono files kept (5.3.2). Licences copied from each package's `LICENSE`.
  - **Results:** `pnpm verify:quick` green (106 unit tests, design check OK). Acceptance with the Playwright browser: 68 passed, 4 failed. With the installed Chrome: 67 passed, 5 failed (AC-002-5 also fails there, because that Chrome does not honour `no-preference` emulation on a dark-mode Mac; it passes with the bundled browser, so it is environmental). `pnpm verify` stops at the acceptance step for the same reasons.
  - **Failures I believe are test faults (not edited, task blocked on them):**
    - AC-002-2, AC-002-3 and AC-008-5: `metadataColours()` (driver) counts every `<time>`, including the post date inside the kicker tag. That date is kicker text and must be `on-signal` (AC-008-9; `ink-muted` on `signal` has no contrast). The reader should skip `time` elements inside `kicker-tag`, as it already does for `kicker`.
    - AC-008-3: the code token `const` is checked as weight 400 (`code`). A keyword token is weight 500 by ADR 0002 (`.code-keyword`), unchanged from v1; the check should use plain text tokens or allow 500 for keywords.
  - **Decisions not in the doc:** (1) the body is a flex column with `min-block-size: 100vh` and the stripe has `margin-block-start: auto`, so the stripe is at the document bottom on short pages (AC-008-11), still not sticky. (2) The stripe's negative inline margin cancels `--page-margin`, a new custom property local to `body` in `layout.css`, not a token. (3) The SVG tile is 14 x 14, a 45 degree yellow band and a `#14171c` band per tile.
  - **TI6:** `grep -ri newsreader src public` returns nothing; `tests/` still names it in F-008 negative assertions (that is the test-author's code). Screenshots in the scratchpad `f008-screens/` (and `reports/verify/`). `pnpm verify` is not green until the test faults above are fixed.
- 2026-12-20: **back to `phase: tests` for two test faults** found by the implementer and confirmed by the coordinator: `metadataColours()` counts the `<time>` inside the kicker tag (it must be `on-signal`, AC-008-9), and AC-008-3 checks the keyword token `const`, which is weight 500 under ADR 0002. Returns to `phase: implementing` once fixed.
- 2026-12-20: **test-author (fixes).** `metadataColours()` now also leaves out `<time>` elements inside the kicker tag (their text is `on-signal`, AC-008-9). AC-008-3 checks the `code` type on the plain identifier `leadTime` from the rendering fixture instead of the keyword `const` (weight 500 under ADR 0002). Back to `phase: implementing`.
- 2026-12-20: **TI6 done (coordinator).** `pnpm verify` exits 0: 106 unit tests, feature docs, contracts, traceability, 72/72 acceptance, mutation and the high-level audit. `grep -ri newsreader src public` returns nothing; in `tests/` the only matches are the F-008 negative assertions that Newsreader is absent, which is intended. Screenshots: `reports/verify/` (16 PNGs: home, sobre-mi, blog, one post; paper and ink; 1280px and 390px). Phase moved to `review`.
- 2026-12-20: **Codex review** (`reports/review/F-008.md`): approve with changes; no high, three medium, one low. Owner decision (Rodrigo): fix findings 1, 3 and 4 now; record finding 2 as a follow-up. Back to `phase: tests`.
  - Finding 1 (medium): at 390px a long first tag makes the kicker tag wrap and fill the text column (AC-008-9). Test-author adds a fixture post with a long first tag; implementer caps the tag width.
  - Finding 3 (medium): AC-008-11 passes with a solid `#14171c` rectangle. Test-author samples both bands and the 45° repeat.
  - Finding 4 (low): the colour reader skips running-text links for every colour, though the exemption is only for `signal`. Test-author limits it to the signal check.
  - Finding 2 (medium), **follow-up, not fixed in F-008**: the English 404 (`en/404.html`) is checked structurally only, because the preview server cannot serve it; a missing stylesheet there would pass. Follow-up: serve the built `en/404.html` at a same-origin test URL and add it to the shared view checks.
- 2026-12-20: **test-author (review findings 1, 3, 4).** Back to `phase: implementing`.
  - **Finding 1:** new fixture pair `fixture-long-tag` (es) and `fixture-long-tag-en` (en), translation key `fixture-long-tag`, dated 2026-12-02 (older than the rendering fixtures, so no index order changes), with a long first tag. AC-008-9 now also checks that the tag wraps (two lines or more) on these posts at 390px in each theme and language, and that this happened four times. The existing "tag narrower than the text column" check runs against them. Red: `es:fixture-long-tag in paper at 390px: column`, expected the column (358) to be greater than the tag width, received 358. The tag fills the column when it wraps.
  - **Finding 3:** AC-008-11 reads the stripe's pixels at two interior rows (3 and 9) over three pitches and requires both `--caution` and `#14171c` in each row, the pattern repeating after `--stripe-pitch` (14px), the lower row equal to the upper row slid by 6px in exactly one direction (45 degrees), and rows that differ (not vertical). New DSL `cautionStripeRows` and driver method. Passes against the current stripe.
  - **Finding 4:** `elementsUsingColour` exempts running-text links only when asked; the signal check asks, the caution check does not.
  - **Results:** `pnpm verify:quick` green, `pnpm build` ok, `pnpm acceptance` 71 passed, 1 failed (AC-008-9, as above).
- 2026-12-20: **implementer (review finding 1).** `.kicker-tag` in `src/styles/header.css` now has `box-sizing: border-box` and `max-inline-size: calc(100% - var(--space-8))`, so a long tag wraps inside a box 32px narrower than the column (326px of 358 at 390px) and keeps the chamfer. `pnpm verify:quick` green, `pnpm build` ok, `pnpm acceptance` 72/72 (run outside the sandbox for port 4321). No screenshot taken. Phase moved to `review`.
- 2026-12-20: **second Codex review** (`reports/review/F-008.md`): approve with changes; no high, two medium, one low, all about test strength, none visible on the site. Owner decision (Rodrigo): record them for later, do not fix in F-008. Rodrigo also removed `design-system/site-redesign-v2-brief.md` (commit `c5b4071`); its F-008 scope is captured in this doc.
  - Follow-up A (medium): AC-008-9 checks the kicker paragraph's colour, not the post date's `<time>` child. Today the date is `on-signal` (`.kicker time { color: inherit }`), but removing that rule would leave the date `ink-muted` on the red tag unnoticed. Check the rendered date's computed colour too.
  - Follow-up B (medium): the English 404 structural-only check, as recorded after the first review.
  - Follow-up C (low): the long-tag fixtures are selected by a slug substring with an exact count of four. Match the two fixture paths exactly, so a real post with a similar slug cannot be caught by it.
- 2026-12-20: owner set F-008 to done after PR #24 (merge 6681de8) was merged. Still open, none blocking: the three test-strength follow-ups from the two Codex reviews (the post date's colour inside the kicker tag, the English 404 checked only structurally, the long-tag fixtures matched by slug substring); the favicon redraw as the v2 mark (T0, drawn files from the owner); and F-009, the post spec sheet.
