# Brief: migrate rodrigoadones-web to design system v2 ("spec sheet")

This brief replaces the earlier generic version. It is based on a read of the repository at `main` (`c4ebaa4`) and follows `AGENTS.md`: tiers, roles, protected paths and the red-first flow.

## What changes

Design system v2 replaces v1's warm paper + Newsreader serif + red signature rule with a **technical spec-sheet** look: cool white paper, navy dark theme, Chakra Petch / IBM Plex Sans / IBM Plex Mono, chamfered corners, the `RA-01` unit tag, a red chamfered kicker tag as the one red element, and a caution stripe at the page foot. The rules are in `design-system/README.md` v2.

What does **not** change: routes, content, the theme mechanism (ADR 0003: the `theme` storage key and the `paper`/`ink` values stay, and so do the theme ids in `tokens.css`), the monochrome code highlighting (ADR 0002), the 680px text column, page margins, links and focus rules.

## Part H — Rodrigo only (protected paths)

These files are protected (`AGENTS.md`, Protected files). Commit them yourself, on the feature branch, **before** the test-author starts, so the tests are written against v2 and fail first.

1. **`design-system/`**: replace `README.md`, `tokens.json` and `tokens.css` with the v2 files from the Brand folder. The `tokens.css` selectors `:root, [data-theme="paper"]` and `[data-theme="ink"]` are unchanged, so `tests/acceptance/dsl/palette.ts` keeps parsing it.
2. **`harness/scripts/design-lint.mjs`**:
   - `SELF_HOSTED_FAMILIES` → `['Chakra Petch', 'IBM Plex Sans', 'IBM Plex Mono']`.
   - Allowed `font-family` values → `var(--font-display)`, `var(--font-sans)`, `var(--font-mono)` or `inherit` (today: `--font-serif|--font-mono`), and the error message to match.
   - Radius rule → `0`, `var(--radius-0)` or `var(--radius-full)`. v2 has no `radius-sm`: code blocks become square.
   - Optional: add `Orbitron` (and any other franchise-associated face) to `BANNED_FONTS`; add a check that `clip-path` values only use `var(--chamfer-*)`.
   - No gradient exception is needed: the caution stripe is a static SVG file, not a CSS gradient.
3. **`AGENTS.md`**, Visual design: no rule there names the signature rule, so it stays valid. Optionally add "the caution stripe appears once per page, at the foot".

Until the implementer finishes, `pnpm verify:quick` fails on this branch (lint and acceptance). That is expected under red-first; `main` stays green because everything merges in one PR.

## F-008 — Spec-sheet look (T1)

Tier: **T1**. It needs more than one session and a feature doc, but it touches no T2 trigger (`contracts/`, `content.config.ts`, `astro.config.mjs`, `wrangler.jsonc` stay as they are). Flow: analyst → test-author → implementer → reviewer.

### Scope

1. **Fonts** (`public/fonts/`, `src/styles/fonts.css`, `src/layouts/Base.astro`):
   - Add self-hosted Latin woff2 from Fontsource, with OFL licence files next to them: Chakra Petch 600 and 700; IBM Plex Sans 400, 500 and 400 italic. Keep IBM Plex Mono 400, 500 and 400 italic.
   - Remove the Newsreader files, their `@font-face` rules and `OFL-Newsreader.txt`.
   - Change the `<link rel="preload">` in `Base.astro` from Newsreader to IBM Plex Sans 400 (the body face).
2. **Restated token values.** Several rules copy type values because Markdown elements cannot take classes. Update each to v2 and keep the comment that says so:
   - `base.css`: `.post-title` below 640px (ASSUMPTION-18) → `.h1` v2, Chakra Petch 600; `.prose h2` (ASSUMPTION-26) → `.h2` v2 with `var(--font-display)`; inline code (ASSUMPTION-27) unchanged.
   - `table.css`: `th` (ASSUMPTION-3) is still `label`, so no change; body cells inherit `body` (now IBM Plex Sans 18/29).
   - `code.css`: remove `border-radius: var(--radius-sm)`, so blocks are square.
3. **Shell** (`Base.astro`, `header.css`, `layout.css`): the header gets the unit tag (`RA-01` on a `navy` tag with a `chamfer-sm` cut, `unit` type, `on-navy` text) followed by the wordmark "Rodrigo Adones" in Chakra Petch 600, linking home. The `label` navigation and the theme toggle stay as they are. The caution stripe goes at the foot of every page (`public/caution-stripe.svg`, `stripe-pitch` 14px, decorative, `aria-hidden`).
4. **Page header** (`PageHeader.astro`, `header.css`): the signature rule is replaced by the **kicker tag**. Its text is today's kicker (date · pillar for posts, the site kicker for pages), set in `label` on a `signal` chamfered tag in `on-signal`. It becomes the one element using `signal`, so `data-testid` moves from `signature-rule` to `kicker-tag`. The `display` title becomes Chakra Petch 600.
5. **Favicon**: redraw the five icon files (`public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) as the v2 mark: a navy chamfered square with "RA" and a red chamfer triangle (README, Name and logo). Rodrigo provides the drawn files; the implementer only swaps them.

### Acceptance tests that encode v1 and must be rewritten (test-author)

The test-author changes these without reading `src/`, against the v2 README:

- `F-002-design-system.spec.ts`: the family helper (`'serif' → 'Newsreader'`), the expected sizes (body 19/30 → 18/29, titles weight 500 → 600), the font list (Newsreader 400–600 normal and italic → the three v2 families and their weights), and the red-budget assertions (`['signature-rule']` → `['kicker-tag']`).
- `F-003-markdown-tables.spec.ts`: `isSerif`/Newsreader for cell text → IBM Plex Sans 18/29.
- `F-005-theme-switch.spec.ts`: the red budget on line ~421.
- `F-007-content-agnostic-tests.spec.ts`: the paragraph family (`/^Newsreader/`) and the red budget.
- `dsl/site.ts`: `FontSystem` → `'Chakra Petch' | 'IBM Plex Sans' | 'IBM Plex Mono'`. `driver/browser.ts` methods that look for `signature-rule` → `kicker-tag`.
- New ACs: the unit tag and wordmark in the header, the kicker tag's chamfer and colours in both themes, the caution stripe present once per page and hidden from assistive technology, the dark theme ground being navy (`#141d33`), not black.

### Definition of done

- `pnpm verify` passes. `grep -ri newsreader src tests public` returns nothing.
- The `verify` skill screenshots (home, about, blog index, one post, in both themes, at 1280px and 390px) are attached to the PR.
- Codex review report attached (`harness/scripts/review-with-codex.sh F-008`).

## F-009 — Post spec sheet (T1 if derived, T2 if new front matter)

Do this after F-008 merges. The spec sheet (README, Shape) can be built **entirely from data the posts already have**, which keeps it T1:

| Field     | Source                                                                                         |
| --------- | ---------------------------------------------------------------------------------------------- |
| `ENSAYO`  | essay number: the post's position by first `pubDate` among published posts, shared by both translations through `translationKey` |
| `PILAR`   | first tag, as the kicker already does (DECISION-3)                                             |
| `LECTURA` | reading time computed at build time from the body                                              |
| `ESTADO`  | `Publicado`, or `Revisado` with its date when `updatedDate` is set (no revision number: the front matter cannot count revisions) |

The derived logic goes in `src/lib/` (pure, unit- and mutation-tested); UI strings in `src/lib/i18n.ts`.

Numbered parts (①②③) need new data per post. Adding a `parts` field to `contracts/content.ts` is a **T2 trigger**: the architect writes a plan and contract change, and work stops until Rodrigo approves. Recommendation: ship F-009 without parts first, and add them later only if the posts use them.

## Out of scope for this migration

- **OG images**: the site has no OG images or `og:` meta today. That is a new feature (F-010), not part of the migration.
- **Diagram and chart components**: none exist yet. Build them when a post needs one, following the README.
- **Footer**: the site has none. The caution stripe alone marks the page foot. A footer with links is a separate decision.

## Suggested order and size

1. Rodrigo: Part H on a branch `feat/F-008-spec-sheet` (≈ 30 min).
2. F-008: analyst + test-author (one session; most of the work is rewriting the v1 assertions), implementer (one session), review.
3. Favicon files (Rodrigo, with help from Claude in the Brand project).
4. F-009 without parts (one session).
