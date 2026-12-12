---
id: F-005
tier: T1
status: done
phase: closed
triggers: []
flag: null
links:
  product_intent: ../intent/product.md
  adr: []
---

## Intent

> "On the site, the dark/light mode switch is currently a plain text link. Replace it with a button that clearly reads as a toggle between dark mode and light mode (for example with sun and moon icons). Keep the current theme-switching behavior working."

Desired outcome: the theme toggle in the header reads at a glance as a two-way switch between light and dark. It shows the two words with a small square switch track between them, and its state matches the theme shown. It uses no icons (DECISION-1), and everything it does stays the same.

Tier: **T1**. It changes F-002's accepted toggle design (F-002 ASSUMPTION-5: a text button styled as a nav item) and needs new acceptance tests. It touches no T2 trigger: no `contracts/`, no `src/content.config.ts`, no `astro.config.mjs`, no `wrangler.jsonc`, no personal data and nothing sent from the site. The theme choice stays in `localStorage` exactly as F-002 stores it (ADR 0003, unchanged).

Out of scope:

- Icons of any kind: sun, moon, SVG, icon fonts, emoji or pictographic glyphs (DECISION-1; `design-system/README.md`, Imagery and iconography: "No icon set").
- A third "follow the system" state (F-002 DECISION-2 still holds).
- Motion: no transition or animation on the knob or the words (ASSUMPTION-4). If one is ever added, it is a separate change and must be turned off under `prefers-reduced-motion: reduce`.
- Any change to the toggle's behaviour: theme resolution, storage key and values, following the system, the no-JS hiding, the head script, the accessible name and the pressed state (F-002 REQ-002-3 to REQ-002-9, ADR 0003).
- Changing the accessible name to match the new visible words (see the Log: label-in-name note for the owner).
- Any change to `design-system/`, `contracts/`, F-002's feature doc, or F-002's acceptance tests.
- The other navigation items (home, blog, about, the language switch).

## Behavior (EARS)

REQ-005-1: The theme toggle shall show, in this order from left to right on one line, the word for light, a switch track, and the word for dark. Both words are set in `label` type and come from `src/lib/i18n.ts` in the page's language ("Claro" / "Oscuro" in Spanish, "Light" / "Dark" in English).

REQ-005-2: While the `paper` theme is shown, the theme toggle shall set the word for light in `--ink`, the word for dark in `--ink-muted`, and the knob at the start (light side) of the track. While the `ink` theme is shown, it shall set the word for dark in `--ink`, the word for light in `--ink-muted`, and the knob at the end (dark side) of the track.

REQ-005-3: The switch track shall be a rectangle with square corners, a `hairline` border in `--ink` and no fill. Inside it there shall be a square knob filled with `--ink` and with square corners.

REQ-005-4: When the theme shown changes, through the toggle or through a live change of the system preference while no choice is stored, the theme toggle shall show the new theme's state without a reload.

REQ-005-5: When a page loads, the theme toggle shall show the state of the resolved theme (stored choice, or the system when none is stored) from the first frame in which it is rendered. Its look shall not depend on a script having run first.

REQ-005-6: The theme toggle shall stay a single keyboard-operable `<button type="button">` at the end of the header navigation. It keeps `data-testid="theme-toggle"`, `aria-pressed` (`true` while `ink` is shown), the accessible name from the `theme.toggle` string ("Tema oscuro" / "Dark theme") set with `aria-label`, and the 2px `--ink` focus outline around the whole control. All F-002 toggle behaviour stays as it is (REQ-002-3 to REQ-002-9).

REQ-005-7: The theme toggle shall use no `signal` colour, icon, image, emoji, shadow, gradient or rounded corner, in either theme and in any state (focused, hovered, activated).

REQ-005-8: While the viewport is 375px wide or narrower, the theme toggle shall stay on one line and inside the viewport, and the page shall not scroll horizontally.

REQ-005-9: While forced colours are active, the theme toggle shall keep its knob visible, by a fill or a border that differs from what is inside the track, and on the side of the theme shown, in both states.

## Acceptance criteria

Common ground for every AC below, unless an AC says otherwise:

- **Toggle views:** `/`, `/blog/hola-mundo/`, the not-found page (Spanish), `/en/` and `/en/blog/hello-world/` (English), each in both themes.
- **Setting the theme:** as in F-002's tests. No stored choice, with the system emulated as light for `paper` and dark for `ink`. A page "is in" a theme by its computed background and text colours (F-002 ASSUMPTION-1 and AC-002 preamble).
- **Expected colours:** the values in `design-system/tokens.css` for the active theme. Tests read them from there, never from `src/`.
- **Parts:** the words, track and knob are found through the test hooks in ASSUMPTION-1.
- **Edges:** "start" and "end" mean left and right: both languages are left-to-right.

AC-005-1 (REQ-005-1)
Given each toggle view in both themes, at a 1280px-wide viewport
When a visitor opens it
Then the theme toggle's rendered text (`innerText`, so CSS uppercase applies) is exactly the word for light followed by the word for dark, separated only by whitespace: "CLARO" and "OSCURO" on Spanish pages, "LIGHT" and "DARK" on English pages
And the word for light ends left of the track's left edge, and the track ends left of the word for dark's left edge, and the three boxes overlap vertically (one line)
And both words use the `label` type style: IBM Plex Mono first in the computed family, 12px/16px, weight 500, uppercase, letter-spacing 0.08em
(Source: README, Typography: "`label` is always uppercase"; Imagery and iconography: "Use words in `label` … instead of icons". Strings: AGENTS.md, Conventions, "UI strings in `src/lib/i18n.ts`".)

AC-005-2 (REQ-005-2)
Given each toggle view
When a visitor opens it in the `paper` theme
Then the word for light is `--ink` (#151413) and the word for dark is `--ink-muted` (#57534d)
And when a visitor opens it in the `ink` theme, the word for dark is `--ink` (#ece7dd) and the word for light is `--ink-muted` (#a39d92)
And in both themes, with the pointer over the toggle, the two word colours stay the same (ASSUMPTION-3)
(Source: README, Links and focus: navigation is "`label` in `ink-muted` … the current page is `ink`", here applied to the current theme; Color: "Both themes … are first-class".)

AC-005-3 (REQ-005-3)
Also covers REQ-005-2.
Given each toggle view in both themes
When a visitor opens it
Then the track has a solid border `--hairline` (1px) wide on all four sides in the active `--ink` (not `--rule`), a transparent background, no background image and a 0 border radius
And the knob is square (width equals height within 0.5px), has a background colour of the active `--ink`, a 0 border radius, and lies entirely inside the track's inner box (inside its border)
And in `paper` the knob's centre is left of the track's centre, and in `ink` it is right of it
And in `paper` the knob's left edge is at the left edge of the track's content box (inside the border and the padding), and in `ink` the knob's right edge is at the right edge of the content box, each within 1px, so the knob touches the start of the track for light and the end of it for dark. The same side check applies wherever another criterion says the knob is at the start or the end
(Source: README, Color: "`rule` is decorative. If a line carries meaning … draw it in `ink`"; Layout, rules and shape: "Corners are square (`radius-0`)"; Diagrams: "Boxes are square with an `ink` `hairline` stroke and no fill".)

AC-005-4 (REQ-005-4)
Also covers REQ-005-6.
Given `/` and `/en/` with the system set to light and no stored choice, showing the light state
When the visitor activates the theme toggle by click
Then, without a reload, the page is in `ink`, the word for dark is `--ink`, the word for light is `--ink-muted`, the knob is at the end of the track, and the toggle reports `aria-pressed="true"`
And when the visitor activates it again with Enter, the page returns to `paper` with the light state (word for light `--ink`, knob at the start) and `aria-pressed="false"`
And activating it with Space switches it once more, to the dark state
(Source: README, Links and focus, "every link and control"; behaviour kept from F-002 (toggle switches and is a keyboard-operable button).)

AC-005-5 (REQ-005-5)
Also covers REQ-005-4.
Given a stored `ink` with the system set to light, and a stored `paper` with the system set to dark
When a visitor opens `/blog/hola-mundo/` and `/en/blog/hello-world/`
Then in the first animation frame in which the toggle is rendered, its look already matches the stored theme (word colours as in AC-005-2 and knob side as in AC-005-3 for the stored theme: dark state for stored `ink`, light state for stored `paper`). The look is read in a frame callback registered by an init script before any page script runs, whatever `aria-pressed` says at that moment
And once the page has loaded, the look and `aria-pressed` still match the stored theme
And given no stored choice and a page open in `paper` with the system set to light, when the system preference changes to dark, the toggle shows the dark state without a reload, and returns to the light state when the system changes back to light
And given a stored `paper`, when the system preference changes to dark, the toggle keeps the light state
(Source: README, Color: "the site follows the system setting through `prefers-color-scheme` … A `data-theme` attribute on `<html>` overrides it"; behaviour kept from F-002 (live system changes, stored choice before first paint).)

AC-005-6 (REQ-005-6)
Given each toggle view in both themes
When a visitor opens it
Then the header navigation contains exactly one element with `data-testid="theme-toggle"`. It is a `<button>` with `type="button"`, it is the last item of the navigation (after the language switch), its role is button, and it reports `aria-pressed="true"` in `ink` and `"false"` in `paper`
And its accessible name is exactly "Tema oscuro" on Spanish pages and "Dark theme" on English pages, in both states. The visible words do not change it
And when it is focused with the keyboard, it shows a solid 2px `--ink` outline offset 2px, and the outlined box (the button's border box) contains both words and the track
(Source: README, Links and focus: "Focus is a solid 2px outline in `ink`, offset 2px, on every link and control, in both themes". Behaviour kept from F-002 (named, keyboard-operable button).)

AC-005-7 (REQ-005-7)
Given each toggle view in both themes, with the toggle in its loaded state, then focused with the keyboard, then hovered, then after one activation
When a visitor looks at it
Then no element inside the toggle, the button included, uses the active `--signal` in any colour property (text, background, border, outline or text-decoration)
And the signature rule is still the only element in the view that counts toward the red budget (as F-002's red-budget criterion checks it)
And the toggle and every element inside it have no box shadow and no text shadow, no gradient or other background image, and a 0 border radius
And the toggle contains no `img`, `svg`, `picture`, `canvas` or `object` element, and its rendered text has no characters other than the letters of the two words and whitespace (so no emoji or symbol glyphs)
(Source: README, Color: "at most one red element per view"; Principles: "No gradients, glows, pastels or shadows"; Layout: "Corners are square"; Content fundamentals: "No emoji anywhere"; Imagery and iconography: "No icon set"; DECISION-1.)

AC-005-8 (REQ-005-8)
Given `/`, `/blog/hola-mundo/`, `/en/` and `/en/blog/hello-world/` at a 375px-wide viewport and at a 320px-wide one, in both themes
When a visitor opens them
Then the toggle's two words and its track overlap vertically (they do not wrap onto separate lines), the toggle's box lies entirely within the viewport, and the page does not scroll horizontally
(Source: README, Layout, rules and shape: "Page margins narrow with the screen"; same no-scroll condition as F-002's narrow-screen criterion.)

AC-005-9 (REQ-005-9)
Given `/` and `/en/` with forced colours emulated as active (`forcedColors: 'active'`), in both the light and the dark state
When a visitor opens them
Then the knob is visible: it has a background of nonzero alpha that differs from the track's interior background, or a border (style other than none, width above 0) whose colour has nonzero alpha and differs from the track's interior background
And the knob sits on the correct side: touching the start edge of the track's content box in the light state and the end edge in the dark state, within 1px
(Source: README, Color: "Both themes … are first-class", and the accessibility of controls: the selected state must not rely on a fill that the browser can replace. The interior background is the track's own fill, or else the nearest ancestor's.)

## Assumptions

- ASSUMPTION-1 (test hooks; the test-author does not read `src/`): besides the existing `data-testid="theme-toggle"` on the button, the parts carry `data-testid="theme-toggle-light"` (word for light), `theme-toggle-track` (the track) and `theme-toggle-dark` (word for dark), and `theme-toggle-knob` (the knob, a child of the track). They are real elements, not pseudo-elements, so their boxes and computed colours can be read. Reversible: test hooks only.
- ASSUMPTION-2 (sizes; the README sets none): everything is sized with spacing tokens only, and no new token is added. Suggested: the knob is a `--space-2` (8px) square, the track has `--space-1` (4px) padding, room for two knob widths plus a `--space-2` gap between them, and a `--hairline` `--ink` border. The words sit `--space-2` from the track, everything vertically centred on the nav row. The implementer may adjust these within the spacing tokens. The ACs pin only shape, colour, order and side, not pixel sizes. Reversible.
- ASSUMPTION-3 (hover): hovering the toggle changes no colour. The emphasised word always names the theme shown, so a hover that turned the muted word `--ink` would briefly show both words as current. The pointer cursor is kept. This replaces F-002's "`--ink` on hover" look for the toggle only (see the Log); the hover of navigation links does not change. Reversible.
- ASSUMPTION-4 (motion): no transition or animation. The knob and the word colours change at once, which also keeps computed values final as soon as the theme changes (as F-002's plan does for colours). Motion is out of scope.
- ASSUMPTION-5 (i18n keys): two new keys in `src/lib/i18n.ts`, proposed as `theme.light` (es "Claro", en "Light") and `theme.dark` (es "Oscuro", en "Dark"). The strings are written in sentence case, and CSS uppercases them through the `label` style, as with every other label. `theme.toggle` is unchanged. Both locales keep the same key set (the existing unit test checks this).
- ASSUMPTION-6 (where the state comes from): the toggle's look is driven by CSS from the theme shown: the `data-theme` attribute on `<html>` and, when it is absent, `prefers-color-scheme`, the same way `tokens.css` picks the theme. It does not come only from `aria-pressed`, which a deferred script sets after first paint. `aria-pressed` keeps being set by the existing script and agrees with the look once that script has run. This is what makes AC-005-5 hold on first paint and after live system changes.
- ASSUMPTION-7 (what assistive technology gets): the accessible name is the `aria-label` (DECISION-1), so the visible words are not part of it. The implementer may mark the visual parts `aria-hidden="true"`. What is announced is the button, its name and its pressed state, as before.
- ASSUMPTION-8 (button reset): the button keeps the `label` type style on itself, so F-002 AC-002-1 ("navigation item", which covers every `a` and `button` in the navigation) still holds. It keeps no background or border of its own, and square corners.

## Decisions

- DECISION-1 (owner, 2026-12-12, in the session, relayed by the coordinator): **no sun or moon icons.** Icons break `design-system/README.md`, Imagery and iconography: "No icon set. Use words in `label` … instead of icons". The owner chose a typographic switch instead, with this design:
  - It stays one `<button type="button">` at the end of the header nav, with `data-testid="theme-toggle"` and `aria-pressed` (true while `ink` is shown). Its accessible name stays the `theme.toggle` string ("Tema oscuro" / "Dark theme"), set with `aria-label`. All current behaviour stays: F-002 AC-002-6, 7, 8, 10, 11 and 19, the stored choice, following the system, the no-JS hiding and the focus outline.
  - Visible content, in order: the word for light, a switch track, the word for dark. The words are in `label` type, from `src/lib/i18n.ts`: ES "Claro" / "Oscuro", EN "Light" / "Dark".
  - The word for the theme shown is `--ink`; the other is `--ink-muted`.
  - The track is a small rectangle with square corners (`--radius-0`), an `--ink` hairline border (not `--rule`, because this line carries meaning) and no fill. Inside it is a square knob filled with `--ink`, at the start (light side) while `paper` is shown and at the end (dark side) while `ink` is shown. No `signal`, shadow, gradient, emoji or icon glyphs.
  - The state follows `aria-pressed` and the theme shown, so it is right on first paint for a stored choice and after live system changes.

## Open questions

None.

## Tasks

Every task must leave `pnpm verify:quick` green, including `pnpm design:check`. F-002's acceptance tests must keep passing **without edits**, in particular AC-002-1, AC-002-6, AC-002-7, AC-002-8, AC-002-10, AC-002-11, AC-002-15, AC-002-17, AC-002-18 and AC-002-19.

- [x] T1: i18n strings: add `theme.light` and `theme.dark` in both locales (ASSUMPTION-5), with unit tests for their values (covers AC-005-1)
- [x] T2: toggle markup and styles: in the existing toggle component, render the word for light, the track with its knob, and the word for dark, with the hooks from ASSUMPTION-1 and `aria-label` from `theme.toggle`. Style them with tokens only, keyed on the theme shown (ASSUMPTION-6), with no hover colour change and no transition. Keep the script, the `<noscript>` rule and the focus outline as they are. Check both themes, both languages and 375px (covers AC-005-1, AC-005-2, AC-005-3, AC-005-4, AC-005-5, AC-005-6, AC-005-7, AC-005-8)
- [x] T3: forced colours: give the knob a border (or another mark that survives forced colours) so it stays visible, and keep the side check strict (covers AC-005-9)

## Plan

Not needed (T1).

## Log

- 2026-12-12: analysis. Proposed T1: the work changes F-002's accepted toggle design and needs new acceptance tests, so it fails the T0 test. Checked every T2 trigger: none applies. No contract, content config, `astro.config.mjs` or `wrangler.jsonc` change. The theme preference stays on the device with the same key and values (ADR 0003 unchanged), and nothing is sent from the site or irreversible.
- 2026-12-12: the request suggests sun and moon icons. The owner rejected icons in the session because they break the README's "No icon set" rule, and specified a typographic switch instead (DECISION-1). The ACs encode that design, not the icons in the request.
- 2026-12-12: **F-002 ASSUMPTION-5 is superseded by F-005 for its look only, not its behaviour.** Superseded: the constant visible text "Tema oscuro" / "Dark theme" and the nav-item look (`--ink-muted`, `--ink` on hover). Kept: the button at the end of the nav, the `theme.toggle` string as the accessible name (now through `aria-label`), `aria-pressed`, and "with no stored choice, activating it switches to the opposite of the theme shown". F-002's doc is closed and is not edited; this entry is the record.
- 2026-12-12: F-002's plan names the toggle among the elements that use `nav-link` styles (`--ink` on hover). ASSUMPTION-3 drops the hover colour for the toggle only. F-002's AC-002-15 lists only navigation links (home, blog, about, the language switch), not the toggle, so no F-002 test should depend on the toggle's hover colour. If one does, the test-author must report it rather than edit F-002's tests.
- 2026-12-12: note for the owner, not a blocker (WCAG 2.2, 2.5.3 Label in Name). The visible text "CLARO OSCURO" / "LIGHT DARK" is not contained in the accessible name "Tema oscuro" / "Dark theme". A speech-input user who says "click Light" may not reach the button. The owner decided to keep the name (DECISION-1), so it is kept and out of scope. A later option would be a name such as "Tema: claro / oscuro", which would need F-002's AC-002-10 tests to change.
- 2026-12-12: AC-005-5's first-frame check is meant to catch a look driven only by `aria-pressed`, which a deferred script sets after the first paint. The test-author picks the mechanism (for example, an init script that waits for the toggle to exist and reads it in a `requestAnimationFrame` callback). The test-author should prove the check is sharp: for example, temporarily make the built CSS key the knob only on `aria-pressed` and see the test fail for stored `ink`. If it cannot be made reliable, record the limit here instead of weakening it silently.
- 2026-12-12: proposals for a person (protected `design-system/README.md`, not blockers):
  - (a) Imagery and iconography: write down the typographic switch as the pattern for binary controls: two `label` words, the current one in `ink`, and a square `ink` track and knob between them. Later controls then follow it instead of rediscovering it.
  - (b) Say whether controls (as opposed to navigation links) change colour on hover (ASSUMPTION-3).
  - (c) If motion is ever wanted, a rule for it (for example: none, or only under `prefers-reduced-motion: no-preference`).
- 2026-12-12: tests written (`tests/acceptance/F-005-theme-switch.spec.ts`, AC-005-1 to AC-005-8, one test each), with new DSL and driver methods for the toggle parts (`themeToggleLook`, `watchThemeToggleFirstFrame`, `themeToggleLookInFirstFrame`, `themeTogglePlacement`, `themeToggleAudit`, `pointerOverThemeToggle`). They use the ASSUMPTION-1 hooks. Red first: against the current build all eight fail because the toggle has no `theme-toggle-light`, `-track`, `-knob` or `-dark` parts (AC-005-7 fails on the same missing parts). F-002's tests are untouched.
- 2026-12-12: AC-005-5 first-frame check. An init script registers a `requestAnimationFrame` callback when the toggle first exists and reads its look there. It also holds back script writes of `aria-pressed` on the toggle (`setAttribute` and the `ariaPressed` property) until that frame has been read, then applies them. Without the hold, the page's inline module script runs before the first frame on this small site and would hide a look that only follows `aria-pressed`. Proven sharp on throwaway copies of the built site (outside the repo): a toggle styled from `data-theme` and `prefers-color-scheme` passes the check, and the same toggle styled only from `aria-pressed` fails it for stored `ink` ("word for light" shows `--ink`, not `--ink-muted`). Limit: a hold on `setAttribute` and `ariaPressed` does not cover a script that writes the attribute through `attributes`/`setAttributeNode`; the implementation is not expected to.
- 2026-12-12: AC-005-7 also fails any CSS-generated content (`::before`/`::after` with content) inside the toggle, as a guard for glyphs and emoji; ASSUMPTION-1 says the parts are real elements.
- 2026-12-12: implemented T1 (`theme.light`, `theme.dark` and unit tests) and T2 (toggle markup in `src/components/ThemeToggle.astro`, styles at the end of `src/styles/links.css`). The look is keyed in CSS on `:root[data-theme='ink']` and, when `data-theme` is absent, on `prefers-color-scheme: dark`, so it is right on the first frame. The button keeps `nav-link` and `label`; the face is an inner `span` with `display: inline-flex`, so the head's no-JS `display: none` on `.theme-toggle` still wins. Parts are `aria-hidden`; the name stays the `aria-label`. At 375px the toggle wraps to a second nav row as a whole (words and track stay on one line). Screenshots checked in both themes and languages, desktop and 375px.
- 2026-12-12: **BLOCKED on two acceptance tests, not on the implementation.** AC-005-4 and AC-005-6 fail because of storage leaking inside one test, not because of the toggle. AC-005-4 clicks the toggle on `home (es)`, which stores `ink`; the `home (en)` iteration then calls `openIn(... 'paper')` (system light) with `ink` still stored, and the stored choice correctly wins (expected paper-ink, got muted light word). AC-005-6's first loop clicks the toggle in every view, storing the opposite theme, and the keyboard loop then opens "paper"/"ink" with that choice still stored (outline colour expected `#ece7dd`, got `#151413`). The tests need the stored choice cleared between visits (or fresh contexts), as AC-005-5 does with `freshVisitor`. The implementer cannot edit acceptance tests; the test-author must fix them. Everything else (47 of 49 acceptance tests, including all F-002 tests) passes.
- 2026-12-12: `pnpm features:check` fails on this doc, in the Acceptance criteria section owned by the analyst: its validator accepts only a single-REQ heading `AC-005-n (REQ-005-n)`, so AC-005-3, AC-005-4 and AC-005-5 (headings with two REQs, or a REQ list) are read as loose, and AC ids cited in the "Source" lines (AC-002-4, -6 to -10, -17) count as loose criteria. Left unedited: it needs the analyst to restate those headings and sources (for example, one REQ per heading and "F-002 behaviour" instead of AC ids).
- 2026-12-12: coordinator. Restated the Acceptance criteria headings to one REQ each (the extra REQ moved to an "Also covers" line) and replaced F-002 AC ids in Source lines with plain descriptions, so `pnpm features:check` passes. No criterion's meaning changed.
- 2026-12-12: test-author. Checked the BLOCKED diagnosis: correct. AC-005-4 and AC-005-6 click the toggle, which stores a choice, and later iterations opened with it still stored, so the stored choice rightly won over the emulated system. Fix: new DSL step `forgetTheme()` (driver `eraseStorage`) and the spec's `openIn` now starts every visit as a visitor with no stored choice. No assertion changed; the stored-choice cases in AC-005-5 still set their choice explicitly. Result: 51 of 51 acceptance tests pass (all F-002 and F-005). Red first re-checked on a throwaway worktree at ced90b5 with the new tests and DSL copied in: all 8 F-005 tests fail, the 43 others pass. Phase back to `implementing`.
- 2026-12-12: coordinator. Full `pnpm verify` green (51 acceptance tests, mutation above threshold, audit at high level clean). Phase set to review.
- 2026-12-12: test-author, after the Codex review (`reports/review/F-005.md`). (1) Knob side is now strict: new helper `expectKnobAtSide` (used by AC-005-3 and `expectState`, so AC-005-4 and AC-005-5 too) requires the knob's outer edge at the track's content box edge, within 1px (left for light, right for dark). The DSL reads the track's padding for this; the old centre check and symmetric-gap check are gone, as the strict one covers them. (2) AC-005-5 now marks the document before the live system changes (and before the stored-paper change) and asserts the mark survives (`markDocument`, `documentIsMarked`; AC-005-4 uses the same). (3) New REQ-005-9 and AC-005-9 (forced colours), and task T3. One tightening against the requested wording: the knob counts as visible with a non-transparent background only if it also differs from the track's interior background (the track's own fill, else the nearest ancestor's); otherwise a Canvas fill on Canvas would pass while invisible. New DSL step `forcedColours(true)` (`emulateMedia({ forcedColors: 'active' })`). Verification below.
- 2026-12-12: test-author, verification. Against the current build, the tightened tests (AC-005-3 to AC-005-6 with the strict side check and the no-reload marks) pass: 51 of 52 acceptance tests pass, so a correct implementation is not broken. AC-005-9 fails as wanted: in forced colours the knob in the dark state has fill `rgb(0, 0, 0)` on a track interior of `rgb(0, 0, 0)` and no border. `pnpm behavior:index` and `pnpm features:check` pass; phase set to `implementing`.
- 2026-12-12: implementer, T3. In `@media (forced-colors: active)` the knob gets `forced-color-adjust: none` and `background-color: CanvasText` (end of `src/styles/links.css`). Forced colours had replaced the knob's `--ink` fill with Canvas, the same as the track interior. System colour keywords are not design tokens, but `pnpm design:check` accepts them, so no token-only workaround was needed; the opt-out is limited to the knob and CanvasText plays the role of `--ink`. Border and track are untouched (forced colours already keeps them visible). Result: `pnpm verify:quick` green, 52 of 52 acceptance tests pass (AC-005-9 included), full `pnpm verify` green (mutation 96.23%, audit at high level clean; 9 moderate advisories are below the gate). Phase set to review.
- 2026-12-12: test-author, second Codex review (`reports/review/F-005.md`), three gaps closed in `tests/acceptance/F-005-theme-switch.spec.ts`, no `src/` change. (1) Knob side: `expectKnobAtSide` keeps the strict edge checks and adds the centre check (knob centre left of the track centre in `paper`, right of it in `ink`), so AC-005-3 to AC-005-5 use it. A knob filling the whole track touches both edges, but its centre equals the track's, so the strict inequality fails it. (2) AC-005-9: a qualifying knob fill or border colour must have nonzero alpha (new helper `alphaOf`, which reads `rgba(...)`, `/ alpha` forms and `transparent`). A transparent border that merely differs from the interior string no longer passes, and neither does a transparent fill. The AC text now says "nonzero alpha". (3) AC-005-8: REQ-005-8 says "375px wide or narrower", so the same one-line, in-viewport and no-overflow checks now also run at 320px; the AC text names both widths. Result against the current build: 52 of 52 acceptance tests pass, `pnpm verify:quick` green, `pnpm behavior:index` and `pnpm features:check` pass. Phase set to review; the implementation needs no change.
- 2026-12-12: owner asked to set F-005 to done. The three findings of the second Codex review are closed (entry above); PR #8 passed its checks (`verify`, `preview`) and was merged (merge 58ca6eb). The owner confirmed ASSUMPTION-7: the accessible names stay "Dark theme" / "Tema oscuro", even though they do not contain the visible words "Light" / "Claro". F-005 is set to done.
