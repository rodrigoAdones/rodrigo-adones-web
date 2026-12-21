---
id: F-012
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

> "If I wanna change "Ensayo" and use instead "Article", is it necessary change some definitions?"

> "yes, change, and also consider the other proposals"

(Rodrigo, 2026-12-21.)

Background: PR #33 (merge 4f72bf3, owner-applied) changed `design-system/README.md`. The voice rule is now _Number articles: "ARTÍCULO · 014" (English: "ARTICLE · 014")_. The spec-sheet section names "the articles table (an `ink` header row `Nº · ARTÍCULO · FECHA` ...)". A new `h3` type style (Chakra Petch 600, 20px/26px; `.h3` in `design-system/tokens.css`) is "for a title inside a box or a list row (a service piece, an article in a table)". "The other proposals" are read as this `h3` style, which F-010 ASSUMPTION-16 asked for.

Desired outcome: the home pages say "artículos" / "articles" where they said "ensayos" / "essays", and the home article titles and service titles take their type from the design system's `h3` style instead of values hard-coded in `home.css`.

Tier: **T1**. It changes the literals of existing acceptance tests, so it is not T0. It touches no T2 trigger: no route, content schema, dependency, hosting change or form.

Out of scope:

- Internal identifiers: `src/lib/essays.ts`, `EssayTable.astro`, the `essay-*` hooks, the `.essay-*` CSS classes, the `home.table.essay` i18n key, DSL names (ASSUMPTION-1).
- Fixture posts whose titles say "ensayo" / "Essay" (ASSUMPTION-2).
- Article numbers anywhere other than the home table (post kicker, post spec sheet): still a later feature (F-008, Out of scope).
- Any visual change.

## Behavior (EARS)

REQ-012-1: When a visitor opens the home page, the site shall title the latest-posts list "Últimos artículos" in Spanish and "Latest articles" in English.

REQ-012-2: When a visitor opens the home page and the language has published posts, the site shall head the title column of the posts table "Artículo" in Spanish and "Article" in English.

REQ-012-3: The site shall set the home article title links and the service titles in the design system's `h3` type style.

## Acceptance criteria

Home views, themes and widths as F-010 defines them. Expected strings are the literals below; expected type comes from `design-system/tokens.css`.

AC-012-1 (REQ-012-1)
Given each home view, in both themes
When a visitor opens it
Then the `<h2>` of the latest-posts column reads exactly "Últimos artículos" on `/` and "Latest articles" on `/en/`
And no heading on the page reads "Últimos ensayos" or "Latest essays"
(Source: the request; README, Content fundamentals: "Number articles".)

AC-012-2 (REQ-012-2)
Given each home view, in both themes
When a visitor opens it
Then the posts table's header row reads, in order, "Nº", "ARTÍCULO", "FECHA" on `/` and "NO.", "ARTICLE", "DATE" on `/en/` (uppercase through `label`)
(Source: the request; README, Shape, Spec sheet: "the articles table (an `ink` header row `Nº · ARTÍCULO · FECHA` ...)".)

## Covered by existing criteria (no new criterion)

REQ-012-3 already holds on `main` (the hard-coded values equal the `h3` token), so a new criterion would not fail first (red-first). It is guarded by re-expressing AC-010-6 and AC-010-9 below, and the implementer's TI2 is a refactor under those tests.

## Existing criteria re-expressed

F-010 and F-007 are closed; their docs are not edited (F-007 ASSUMPTION-10 precedent). The test-author changes these assertions; the IDs stay.

- **AC-010-3** (`tests/acceptance/F-010-home-redesign.spec.ts`, `ESSAYS_HEADING` and `TABLE_HEADERS`, lines 27–31): the heading and the header literals become those of AC-012-1 and AC-012-2. Test title: "latest essays" → "latest articles".
- **AC-007-3** (`tests/acceptance/F-007-content-agnostic-tests.spec.ts`, `LATEST_HEADING`, line 11): the heading the empty-state paragraph follows becomes "Últimos artículos" / "Latest articles".
- **AC-010-6** (title links) and **AC-010-9** (service titles): today they pin only Chakra Petch and weight 600. They are tightened to the full `h3` style from `tokens.css` (Chakra Petch, 20px, 26px line height, 600), through a `TYPE.h3` entry and `expectType`. They pass on `main` and must keep passing after TI2.
- Test titles of AC-010-4, AC-010-5, AC-010-6 and AC-010-8 that say "essay(s)" say "article(s)", so `behavior-index.md` uses one word. No assertion changes beyond the above.

## Assumptions

- ASSUMPTION-1 (internal names unchanged): only visitor-visible wording changes. File names, component names, `data-testid` hooks (`essay-number`, `essay-tags`, `essay-date`, `home-essays`), CSS classes, the `home.table.essay` key and DSL/driver names keep "essay". Renaming them would churn tests and code with no visible effect, and can be done later as a T0. A search of `src/` found no other visible "ensayo" / "essay" string; "Ver todos los artículos →" / "See all articles →" and "Todavía no hay artículos." already use the new word.
- ASSUMPTION-2 (fixtures unchanged): the fixture posts `fixture-essay-*` have titles and descriptions with "ensayo" / "Essay". They are test content that never reaches production (ADR 0005), and renaming them changes slugs and `translationKey`s. Left as they are.
- ASSUMPTION-3 (how `h3` is applied): the `.h3` class from `tokens.css` goes on the title link (`post-link essay-link`) and on the service `<h3>`. The `font-family`, `font-size`, `line-height` and `font-weight` declarations are removed from `.essay-link` and `.service-title` in `home.css`. Layout declarations (44px box, margins) stay. No new token.

## Open questions

None.

## Tasks

Test-author (phase `tests`; every task leaves `pnpm verify:quick` green):

- [x] TT1: new `tests/acceptance/F-012-article-wording.spec.ts` with AC-012-1 and AC-012-2, through the existing home DSL (covers AC-012-1, AC-012-2)
- [x] TT2: re-express AC-010-3, AC-007-3, AC-010-6 and AC-010-9 and rename the test titles, as "Existing criteria re-expressed" says
- [x] TT3: red-first against `main`: AC-012-1 and AC-012-2 fail on assertions; the re-expressed AC-010-3 and AC-007-3 fail on the literals; AC-010-6 and AC-010-9 pass. Then `pnpm behavior:index`, `pnpm features:check`, `pnpm trace`; results in the Log

Implementer (phase `implementing`):

- [x] TI1: `src/lib/i18n.ts`: `home.latest` → "Últimos artículos" / "Latest articles"; `home.table.essay` → "Artículo" / "Article" (covers AC-012-1, AC-012-2)
- [x] TI2: `h3` class on the home title links (`EssayTable.astro`) and the service titles (`ServicesSection.astro`); remove the hard-coded type from `.essay-link` and `.service-title` in `home.css` and update their comments (ASSUMPTION-3) (covers AC-010-6, AC-010-9 re-expressed)
- [x] TI3: done check: `pnpm verify` green; following the `verify` skill, screenshots of the home in paper and ink at 1280px and 390px, compared with `main` (no visual change besides the wording). Open the PR. No merge, no deploy

## Plan

Not needed (T1).

## Log

- 2026-12-21: analysis.
  - **Read:** AGENTS.md, `harness/roles/analyst.md`, `harness/templates/feature.md`, `intent/product.md`, `design-system/README.md` (voice, typography, spec sheet, links), `design-system/tokens.css` and `tokens.json` (`h3`), `features/F-010-home-redesign.md` (AC-010-3, AC-010-6, ASSUMPTION-16), `features/F-011-rss-feed.md` (format), `src/lib/i18n.ts`, `src/styles/home.css`, `src/styles/links.css`, and a search of `src/` and `tests/` for "ensayo" / "essay".
  - **Tier:** T1. Branch `f012/article-wording`, from `main` after PR #33.
  - **Findings:** visible "essay" wording is only the two i18n keys. Acceptance literals live in the F-010 spec (heading, headers) and the F-007 spec (`LATEST_HEADING`). Comments in the F-002 and F-008 specs say "home essays table"; they are not assertions and are left alone. No unit test pins the strings. `.essay-link` and `.service-title` hard-code exactly the `h3` values, so the switch is a pure refactor.
- 2026-12-21: tests (test-author).
  - **TT1:** `tests/acceptance/F-012-article-wording.spec.ts` (AC-012-1, AC-012-2). The DSL gained `pageHeadings()` (driver `headingTexts()`) so "no heading reads the old wording" is checked over every heading on the page.
  - **TT2:** AC-010-3 and AC-007-3 literals re-expressed; AC-010-6 and AC-010-9 tightened through `TYPE.h3` and `expectType`; test titles of AC-010-3, -4, -5, -6, -8 say "article(s)".
  - **TT3 (red-first, unsandboxed `pnpm build` + `pnpm acceptance` on the current build):** 4 failed, 100 passed. Failing: AC-012-1, AC-012-2, AC-010-3, AC-007-3, all on the wording ("Últimos ensayos" received for "Últimos artículos", and so on). AC-010-6 and AC-010-9 (tightened to the `h3` style) pass.
- 2026-12-21: implementation (implementer).
  - **TI1:** `home.latest` and `home.table.essay` changed in both languages; key names kept (ASSUMPTION-1).
  - **TI2:** `h3` class added to the title link (`EssayTable.astro`) and the service `<h3>` (`ServicesSection.astro`); the four font declarations removed from `.essay-link` and `.service-title`, comment updated. Cascade: no other rule sets font on these elements (`links.css` has no font rules), so `.h3` from `tokens.css` applies without a specificity fight.
  - **Checks:** `pnpm verify:quick` green (134 unit tests, design lint OK); `pnpm build`; unsandboxed `pnpm acceptance` 104/104. Screenshots (`home-paper-desktop.png`, `en-ink-mobile.png`): titles look unchanged, new wording shows. TI3 left for the PR.
- 2026-12-21: review follow-up (test-author, Codex finding on the F-012 spec). AC-012-1 and AC-012-2 now run at 1280px and 390px, each language and theme, so a width-specific wording or casing difference fails. Phase went to `tests` for the edit and back to `implementing`. The implementation (be8d669) already satisfies them.
- 2026-12-21: Codex review (`reports/review/F-012.md`, base origin/main 4f72bf3): **approve with changes**. (1) Wording criteria ran only at 1280px: fixed in bc7ad34 (1280px and 390px, both languages and themes). (2) Visual check incomplete: the coordinator opened `home-paper-desktop.png`, `home-ink-desktop.png` and `en-paper-mobile.png`; new wording shows in both languages and themes, and article and service titles have the same size and position as the F-010 screenshots on main. (3) ASSUMPTION-3 question ("the other proposals"): Rodrigo's "other proposals" were the protected-file proposals, applied by him in PR #33; this feature only adopts the resulting `h3` token on home, as proposed to him before he asked.
- 2026-12-21: TI3. `pnpm verify` green (unit 134/134, acceptance 104/104, contracts and traceability OK, mutation 97.14, audit 9 moderate as on main). Phase set to `review`; PR opened from `f012/article-wording`.
- 2026-12-21: owner set F-012 to done after PR #34 (merge 2ca30fc) was merged. Nothing left open.
