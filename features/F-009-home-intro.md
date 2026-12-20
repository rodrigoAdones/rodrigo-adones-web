---
id: F-009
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

> "Now I see on the home that the name is repeated to many times. I think that is good make some adjust on home page."

The request Rodrigo pasted in the same message:

> On the home page the name "Rodrigo Adones" appears three times in a row (header wordmark, the kicker.site tag "rodrigoadones.com", and the home.title h1). Change it so the name appears only in the header:
>
> Kicker tag: new i18n key home.kicker = "Engineering · Plataforma · Delivery" (es) / "Engineering · Platform · Delivery" (en). It stays the one signal element.
>
> H1: new i18n key home.headline = "Convierto la velocidad de la IA en delivery de equipo" (es) / "I turn AI speed into team delivery" (en).
>
> Add a lede paragraph under the h1, key home.lede: (es) "Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código." / (en) "I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code."
>
> Keep home.title ("Rodrigo Adones") as the document <title> only; Base.astro's pageTitle logic must keep working.
>
> The standalone "Blog" link under the post list becomes "Ver todos los artículos →" / "See all articles →" (new key), same label nav-link style.
>
> Treat it as part of F-008 if it is still open, otherwise as T0. Update the acceptance tests that check the home title and kicker.

His answer when the coordinator proposed a new feature instead of T0:

> "yes, create the new feature"

Desired outcome: on the Spanish and English home pages the name "Rodrigo Adones" appears only in the header wordmark. The page header becomes a kicker tag with the three pillars, a headline `<h1>` and a `lede` paragraph, and the link to the blog reads "see all articles". The document `<title>` of home stays "Rodrigo Adones".

Tier: **T1**. It changes acceptance tests, which the harness only allows in a feature's `tests` phase, so it cannot be T0, and F-008 is closed. It touches no T2 trigger: no route, content schema, routing or hosting change, no personal data, nothing sent from the site, and it can be reverted.

Out of scope:

- Every page other than home: about, blog index, posts and the not-found pages keep their header ("RODRIGOADONES.COM" kicker, title, no lede).
- The site header (unit tag, wordmark, navigation, theme toggle) and the caution stripe.
- The post spec sheet, essay numbers and the `lede` under post titles (the brief's "F-009, post spec sheet"; it needs a new number, see the Log).
- The home page `description` meta, OG images and the about page copy.
- The three open test-strength follow-ups from F-008.

## Behavior (EARS)

REQ-009-1: When a visitor opens the home page, the site shall show a kicker tag whose kicker is the home kicker of the page's language ("Engineering · Plataforma · Delivery" in Spanish, "Engineering · Platform · Delivery" in English), and it shall stay the only element in the view that uses `signal`, leaving out running-text links.

REQ-009-2: When a visitor opens the home page, the site shall show as its `<h1>` the headline of the page's language ("Convierto la velocidad de la IA en delivery de equipo" in Spanish, "I turn AI speed into team delivery" in English).

REQ-009-3: When a visitor opens the home page, the site shall show directly under the `<h1>` a lede paragraph with the lede of the page's language, in `lede` type and `ink-muted`.

REQ-009-4: When a visitor opens the home page, the site shall label the standalone link to the blog index "Ver todos los artículos →" in Spanish and "See all articles →" in English, with the same style and the same target as before.

REQ-009-5: The home page shall show the name "Rodrigo Adones" only in the header wordmark (neither the name nor the domain shall appear in its main content), and the site shall title the home page document exactly "Rodrigo Adones".

REQ-009-6: When a visitor opens any page other than home, the site shall keep the site kicker "rodrigoadones.com" (rendered "RODRIGOADONES.COM") on pages and the date and first tag on posts, as before.

## Acceptance criteria

Common ground for every criterion below, unless it says otherwise:

- **Home views:** `/` (Spanish) and `/en/` (English).
- **Other views:** `/sobre-mi/`, `/blog/`, `/en/about/`, `/en/blog/`, every published post linked from the Spanish and English blog indexes (fixtures included), and the Spanish not-found page. The English not-found page is read from the built file where the preview server cannot serve it, as F-008 already does.
- **Themes:** each view in both themes, set as F-002 and F-007 do (no stored choice, system emulated light for `paper` and dark for `ink`).
- **Widths:** 1280px, and 390px where a criterion says so.
- **Expected values:** colours and type come from `design-system/tokens.css`, never from `src/`. Expected strings are the literals written below.
- **Hooks:** elements are found through the hooks in ASSUMPTION-2, through the DSL.

AC-009-1 (REQ-009-1)
Given each home view, in both themes
When a visitor opens it
Then exactly one kicker tag (`kicker-tag`) appears, and the rendered text of its kicker (`kicker`) is exactly "ENGINEERING · PLATAFORMA · DELIVERY" on `/` and "ENGINEERING · PLATFORM · DELIVERY" on `/en/` (uppercase through the `label` style)
And the kicker tag keeps the F-008 look: active `--signal` background, `on-signal` text in `label` type, the `<h1>` directly after it with 4px between them
And, leaving out running-text links, the kicker tag is the only rendered element that uses the active `--signal` in any colour property
(Source: the request, "Kicker tag … It stays the one signal element"; README, Shape, Kicker tag; Color: "`signal` red is a budget"; Typography: "`label` is always uppercase, with `·` as separator".)

AC-009-2 (REQ-009-2)
Given each home view, in both themes
When a visitor opens it
Then the page has exactly one `<h1>`, and its text is exactly "Convierto la velocidad de la IA en delivery de equipo" on `/` and "I turn AI speed into team delivery" on `/en/`
And it is set in `h1` type (Chakra Petch 40px/46px, weight 600) at 1280px, in sentence case with no text transform
And at 390px the page does not scroll horizontally
(Source: the request, "H1: new i18n key home.headline"; README, Typography: "`h1` for page and slide titles"; Content fundamentals: "Sentence case for every heading and title".)

AC-009-3 (REQ-009-3)
Given each home view, in both themes
When a visitor opens it
Then exactly one lede (`lede`) appears. It is a paragraph, the element directly after the `<h1>`, and below it
And its text is exactly "Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código." on `/` and "I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code." on `/en/`
And at 1280px it is set in `lede` type: IBM Plex Sans 20px/31px, weight 400, normal style, no text transform
And its colour is the active `--ink-muted`
And its left edge lines up with the `<h1>`'s left edge, and it is no wider than the text column (680px)
(Source: the request, "Add a lede paragraph under the h1"; README, Typography: "`lede` under a post title in `ink-muted`" (ASSUMPTION-3); `tokens.css` `.lede`.)

AC-009-4 (REQ-009-4)
Given each home view, in both themes
When a visitor opens it
Then exactly one link to the blog (`blog-link`) appears after the post list, its target is `/blog/` on `/` and `/en/blog/` on `/en/`, and its rendered text is exactly "VER TODOS LOS ARTÍCULOS →" on `/` and "SEE ALL ARTICLES →" on `/en/` (uppercase through the `label` style; the arrow is a character, not an icon)
And it keeps the standalone navigation-link style: `label` type (IBM Plex Mono 12px/16px, weight 500, uppercase, letter-spacing 0.08em), active `--ink-muted`, no underline, and not `--signal`
(Source: the request, "same label nav-link style"; README, Links and focus: "Navigation and footer links are `label` in `ink-muted`, without underline"; Imagery and iconography: "typographic arrows (→, ↗)".)

AC-009-5 (REQ-009-5)
Given each home view
When a visitor opens it
Then the rendered text of the `main` landmark, leaving out the post list (`post-list`), contains neither "rodrigo adones" nor "rodrigoadones", compared case-insensitively (ASSUMPTION-4)
And the header wordmark (`wordmark`) still reads exactly "Rodrigo Adones"
And the document title of each home view is exactly "Rodrigo Adones"
(Source: the request, "Change it so the name appears only in the header" and "Keep home.title ("Rodrigo Adones") as the document <title> only". It stays red on `main`, where the `<h1>` holds the name. The title format of the other pages is covered by the existing F-001 criteria and is not repeated.)

## Existing criteria re-expressed

The closed feature docs (F-001, F-002, F-007, F-008) are not edited (F-007 ASSUMPTION-10 and F-008 precedent). This section lists which existing assertions encode the old home and how the test-author changes them. Criterion IDs stay; a test title changes only where noted, and `pnpm behavior:index` regenerates the line.

- **AC-002-13** (`F-002-design-system.spec.ts`, around line 419): the page loop expects "RODRIGOADONES.COM" on every page view, home included. Home becomes the exception: `/` and `/en/` read the home kicker of AC-009-1, every other page keeps "RODRIGOADONES.COM" (REQ-009-6), and no page other than home shows a lede (`lede`), including the English not-found page read from the built file. The title "kickers read the site name on pages and the date and pillar on posts" becomes, for example, "kickers read the site name on pages other than home and the date and pillar on posts".
- **AC-008-9** (`F-008-spec-sheet-look.spec.ts`, around line 490): `expectedText` is "RODRIGOADONES.COM" for every page. On the home views it becomes the home kicker; everything else in the criterion (one kicker tag, `signal`, `on-signal`, `label`, the `<h1>` directly after the tag with 4px between) is unchanged.
- **AC-002-1 and AC-008-3** (F-002 around line 47, F-008 around lines 169 and 246): the `body paragraph` reader (`main p:not([data-testid="kicker"])`) would now also pick up the home lede, which is `lede` type (20/31), not `body` (18/29). The reader leaves out the lede (`lede`) as it already leaves out the kicker. The lede's own type is checked by AC-009-3. The same applies to any colour check that treats every `main p` as body text.
- **AC-001-1, AC-001-2, AC-002-15 and AC-007-3:** unaffected. They check the blog link's target and style and the latest-posts paragraph, which do not change. The test-author confirms they still pass.

## Assumptions

- ASSUMPTION-1 (kicker language; Rodrigo to confirm): the Spanish kicker "Engineering · Plataforma · Delivery" mixes an English word with Spanish ones, which the README's "one language per piece. Never mix both" discourages. Rodrigo wrote it, so it is kept as given, and the tests pin it. Alternative: "Ingeniería · Plataforma · Delivery". The Spanish headline and lede also use "delivery", an accepted term in Spanish-speaking engineering teams; it is kept as given too. Changing either is one string in `src/lib/i18n.ts` and one literal in the tests. Reversible.
- ASSUMPTION-2 (test hooks; the test-author does not read `src/`): the lede is a `<p>` with `data-testid="lede"`. Existing hooks stay: `kicker-tag`, `kicker`, `blog-link`, `post-list`, `post-link`, `wordmark`, `site-home`. The `main` landmark is read through the DSL. Reversible.
- ASSUMPTION-3 (lede under a page title): the README names `lede` only "under a post title". Rodrigo asked for one under the home `<h1>`, so it uses the same `lede` style and `ink-muted` colour with no new token, the most restrained reading. The lede is metadata-coloured introductory text, not body copy, so "`ink-muted` … never for body copy" holds. Spacing between title and lede uses spacing tokens only and is not pinned by a criterion. Proposed README addition (protected, Rodrigo): "`lede` also sits under the home page title".
- ASSUMPTION-4 (content-agnostic name check): AC-009-5 leaves out the post list, because its titles come from real posts' front matter, and acceptance tests must not depend on real content (ADR 0005, F-007). The check also covers the domain form ("rodrigoadones"), since the old domain kicker was one of the three repetitions Rodrigo named. Reversible.
- ASSUMPTION-5 (title rule): "<page title> · Rodrigo Adones" means the page's `<h1>` text on every non-home view. A post whose front-matter title is exactly "Rodrigo Adones" would get the bare title. That is an edge case of the existing logic and is out of scope.

## Open questions

None blocking. ASSUMPTION-1 is for Rodrigo to confirm or change. Any answer changes one string and one test literal.

## Tasks

Test-author tasks run in phase `tests`, implementer tasks in phase `implementing`. Every task leaves `pnpm verify:quick` green.

Test-author:

- [x] TA1: DSL and driver. Fix `tests/acceptance/dsl/site.ts:227` (`this.driver.countOf` does not exist; the driver method is `elementCount`). Keep, fix or replace the readers the coordinator added outside the tests phase (`blogLinkText`, `ledeText`, `documentTitle`, `mainContentText` in `site.ts`; `documentTitle`, `mainText` in `driver/browser.ts`; see the Log). Add what is missing: lede type, colour and position, main-content text without the post list, the wordmark text, and leaving the lede out of the `body paragraph` reader. No raw selectors in specs (supports AC-009-1 to AC-009-7)
- [x] TA2: re-express AC-002-13 and AC-008-9 for the home kicker, and the `body paragraph` reader for AC-002-1 and AC-008-3, as "Existing criteria re-expressed" says. Rename the AC-002-13 title (covers the re-expression of AC-002-13, AC-008-9, AC-002-1, AC-008-3)
- [x] TA3: new `tests/acceptance/F-009-home-intro.spec.ts`, one test per criterion (covers AC-009-1 to AC-009-5)
- [x] TA4: red first. Against `main`, every new F-009 test that describes a change (AC-009-1 to AC-009-5) fails on an assertion, not on setup; AC-009-6 and AC-009-7 protect current behaviour and may pass there. Regenerate `behavior-index.md`, run `pnpm features:check` and `pnpm trace`, and record the results in the Log

Implementer:

- [x] TI1: check the source already on the branch (see the Log) against the tests and adjust it if needed: `src/lib/i18n.ts` (`home.kicker`, `home.headline`, `home.lede`, `home.allPosts`, both locales), `PageHeader.astro` (optional `lede`), `HomePage.astro`, `header.css` (`.page-lede`). `home.title` stays the document title only (covers AC-009-1 to AC-009-5)
- [x] TI2: done check. `pnpm verify` is green. Take the `verify` skill screenshots of `/` and `/en/` in both themes at 1280px and 390px for the PR (covers AC-009-1 to AC-009-7 as a whole)

## Plan

Not needed (T1).

## Log

- 2026-12-20: analysis.
  - **Read:** AGENTS.md, `harness/roles/analyst.md`, `intent/product.md`, `design-system/README.md`, `tokens.css` (`.lede`), F-001 (AC-001-1, AC-001-2), F-002 (AC-002-13), F-008 (header, kicker tag, ASSUMPTION-2 and its home-title observation), `behavior-index.md`, and the acceptance specs, DSL and driver where they touch the home kicker, the blog link and body paragraphs.
  - **Tier:** T1, as in the Intent. Rodrigo's request said "part of F-008 if it is still open, otherwise as T0". F-008 is closed (PR #24, done in PR #25), and T0 cannot change acceptance tests, so the coordinator proposed a new feature and Rodrigo answered "yes, create the new feature".
  - **Phase:** left at `status: in-progress`, `phase: tests` (analyst rule 7). Rodrigo has approved the copy and asked to proceed.
- 2026-12-20: **branch state, recorded before any test work.** The branch is `t0/home-intro`; the name is historical, the tier is T1. `harness/scripts/check-tier.mjs` finds the feature from a branch named `fNNN/…` or from a feature doc the PR touches, so this doc in the PR is enough.
  - **Source written before this doc existed (uncommitted):** `src/lib/i18n.ts` has the new keys `home.kicker`, `home.headline`, `home.lede` and `home.allPosts` in both locales. `src/components/PageHeader.astro` has an optional `lede` prop that renders `<p class="lede page-lede" data-testid="lede">` after the `<h1>`. `src/components/pages/HomePage.astro` uses the new keys and keeps `home.title` as the `Base` title. `src/styles/header.css` has `.page-lede` (`ink-muted`, `space-4` top margin). Per the harness this is implementer work; it waits for TI1 to check it against the tests.
  - **Error, recorded:** the coordinator also edited `tests/acceptance/dsl/site.ts` (`blogLinkText`, `ledeText`, `documentTitle`, `mainContentText`) and `tests/acceptance/driver/browser.ts` (`documentTitle`, `mainText`) through a shell script the path guard did not detect, outside any `tests` phase. That breaks the rule that only the test-author edits `tests/acceptance/`, during `tests`. Those edits are not accepted as they stand: the test-author keeps, fixes or replaces them in TA1.
  - **Blocked until this doc existed:** `pnpm verify:quick` fails on `tests/acceptance/dsl/site.ts:227` (`this.driver.countOf` does not exist; it should be `this.driver.elementCount`). The task was blocked for that reason; TA1 fixes it.
- 2026-12-20: **found during analysis, for the test-author.** The `body paragraph` reader in the driver (`main p:not([data-testid="kicker"])`) would pick up the new home lede, so AC-002-1 and AC-008-3 would fail on the home views on `lede` type (20/31 against `body` 18/29). It is listed under "Existing criteria re-expressed".
- 2026-12-20: **numbering note for Rodrigo.** F-008 (and the removed v2 brief) referred to the post spec sheet as "F-009". This doc takes F-009, because it is the next free number in `features/`. The post spec sheet will get the next free number when it is specified. The F-008 doc mentions "F-009" by name, and it is closed and not edited.
- 2026-12-20: **proposals for a person (protected files, not blockers):**
  - (a) `design-system/README.md`, Typography: extend "`lede` under a post title" to cover the home page title (ASSUMPTION-3).
  - (b) `design-system/README.md`: F-008's open note to state the kicker text on non-post pages now also needs the home exception (the three pillars).
- 2026-12-20: **tests phase (test-author).** TA1-TA4 done.
  - **DSL and driver:** the coordinator's `blogLinkText`, `ledeText` and `documentTitle` are kept. `mainContentText`/`mainText` is replaced by `mainContentTextWithoutPostList` (the main text with the `post-list` element removed). Added `ledeLook` (count, tag, text, follows the h1, below it, left edge, width, type, colour), `blogLinkPlacement` (count and after the post list), and `HOME_KICKERS` and `isHomeView` exports. The driver's `body paragraph` reader now also leaves out `lede`.
  - **Re-expressed:** AC-002-13 (renamed "kickers read the site name on pages other than home and the date and pillar on posts") and AC-008-9 expect the home kicker on `/` and `/en/`. AC-002-1, AC-008-3, AC-001-1/2, AC-002-15 and AC-007-3 are unaffected and pass.
  - **New spec:** `tests/acceptance/F-009-home-intro.spec.ts`, AC-009-1 to AC-009-7, both languages, both themes, through the DSL; AC-009-6 and AC-009-7 also read the English not-found built file.
  - **Results:** `pnpm verify:quick` green; `pnpm build` and `pnpm acceptance` 79 passed (with the source on the branch); `pnpm features:check` and `pnpm trace` OK (78 criteria with tests); `behavior-index.md` regenerated (79 criteria).
  - **Red first against `main`:** AC-009-1 to AC-009-5 fail on assertions. AC-009-6 and AC-009-7 pass against main, as the doc allows (they protect current behavior), so `red-first.mjs` exits 1 listing only those two.
  - **Ambiguity:** in AC-009-7 the English not-found kicker is read from the unstyled built file, so it is compared uppercased.
- 2026-12-20 (coordinator): back to `phase: tests`. CI runs `red-first.mjs` on every PR (`.github/workflows/ci.yml`), and it exits 1 when a new criterion passes on the base. AC-009-6 and AC-009-7 protect existing behaviour, so they pass on `main`. Fold AC-009-6 (home document title) into AC-009-5, and re-express AC-009-7 (other pages keep the domain kicker and no lede) under the existing AC-002-13, so every new criterion fails against `main`.
- 2026-12-20: **tests phase, second pass (test-author).** AC-009-6 folded into AC-009-5 (home document title, REQ-009-5 now also says it); the other-pages title format is not repeated (already covered by F-001). AC-009-7 removed as a criterion: its checks (domain kicker on non-home pages, no lede on them, English not-found built file included) moved into the re-expressed AC-002-13, which is REQ-009-6. REQ-009-7 renumbered to REQ-009-6; no other renumbering.
- 2026-12-20: **implementing phase (implementer).** TI1 and TI2 done; no source change.
  - **TI1:** reviewed the branch source against the doc and AGENTS.md. Strings are in `src/lib/i18n.ts` (both locales, literals match the doc); `PageHeader.astro` and `HomePage.astro` only present; `home.title` stays the `Base` title; `.page-lede` uses `--space-4` and `--ink-muted` tokens only, and the `lede` class comes from `tokens.css`; no new JS. Nothing to fix. `pnpm verify` (77/77 acceptance) and `red-first.mjs main` were confirmed by the coordinator.
  - **TI2:** `pnpm build` and `node .claude/skills/verify/screenshots.mjs / /en/` (outside the sandbox, which blocks port binding): "All 8 views loaded cleanly". Opened `/` and `/en/` in paper and ink at 1280px and 390px: one red element (the kicker tag), h1 in Chakra Petch, lede in muted IBM Plex Sans and aligned with the h1, the name only in the header wordmark, "Ver todos los artículos →" / "See all articles →" in label style, nothing overlapping or overflowing at 390px. The other language and the theme change served as the "should look wrong if broken" check.
- 2026-12-20: owner set F-009 to done after PR #26 (merge cd76f4d) was merged. Still open, none blocking: ASSUMPTION-1 (the Spanish kicker mixes languages; the alternative is "Ingeniería · Plataforma · Delivery"), and the other pages' "<title> · Rodrigo Adones" document title format has no test.
