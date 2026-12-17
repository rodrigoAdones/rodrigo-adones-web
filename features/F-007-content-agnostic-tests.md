---
id: F-007
tier: T2
status: done
phase: closed
triggers: [content-config, astro-config]
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0005-site-build-variants.md]
---

## Intent

> "I think that tests are being a mess, because I don't need it right now and are blocking the delivery. A test should be agnostic to the content."

Goal agreed with the owner, as the coordinator relayed it (not a quote):

1. Rule checks that can run on any published post become content-agnostic. They find posts through the Spanish and English blog indexes and check each one against its own front matter. They must never pass vacuously.
2. Rendering checks that need specific Markdown use fixture posts. The fixtures live with the tests and are never part of the published site's real content.
3. The last task deletes the four placeholder posts from `src/content/blog/`. After that the production build contains only real posts.
4. Every behaviour the current criteria cover stays covered.

Context: the first real post (`src/content/blog/es/la-ia-no-acelera-tu-delivery.md`) was in PR #13, which has since merged on `main`. At analysis time it was not on this branch, so it was not read. Before F-007 the placeholder posts could not be removed. The acceptance tests of F-001, F-002, F-003 and F-005 name them by slug, date, tag and body text, and F-002 ASSUMPTION-12 / DECISION-13 says they must stay until real posts take over. Adding any Spanish post also breaks the exact title list F-001 checks, which is what blocks PR #13.

Desired outcome: the acceptance suite checks site rules on whatever posts are published, and Markdown rendering on fixture posts kept with the tests. The owner can then publish real posts and delete the placeholders without editing a test. The deployed site carries no fixture.

Tier: **T2**. Justification: fixtures only reach the build under test if the content collection's sources change (`src/content.config.ts`, a listed trigger), and the production build must keep them out.

Trigger check:

- `src/content.config.ts`: **yes, probably.** The `blog` collection loads `./src/content/blog` only. The architect decides how fixtures are added for the build under test and left out of the production build. That may also touch `astro.config.mjs`, another trigger.
- `contracts/`: **no change expected.** Fixture posts use the existing post routes (`/blog/{slug}/`, `/en/blog/{slug}/`) and the existing front-matter schema. An empty English index keeps `/en/blog/` as a route, so `pnpm contracts` still finds it.
- `wrangler.jsonc`: **no.**
- Personal data, forms, data sent from the site: **no.**
- Irreversible: **no.** The placeholder posts are in git history. A fixture that leaked into production would go away with a redeploy, and AC-007-2 guards against it.
- Protected files: **likely needed, by a person.** See the Log (notes for the architect): `playwright.config.ts`, `.github/workflows/ci.yml` and `harness/scripts/red-first.mjs` build and serve the site that is tested and deployed.

Out of scope:

- Changing any site rule: post ordering, drafts, the language switch, kickers, design rules, table rules.
- Visual or style changes. New UI strings. The empty-state text and layout stay as they are today (ASSUMPTION-9).
- Writing real posts (PR #13) or adding an English post.
- Editing the closed feature docs F-001 to F-006 (ASSUMPTION-10).
- Changes to `contracts/`, `design-system/` or the unit tests (ASSUMPTION-11).
- Removing the design-rule guards that also apply to real posts (ASSUMPTION-8).

## Behavior (EARS)

REQ-007-1: Where the acceptance suite runs, the site under test shall publish the fixture posts kept with the tests alongside the real posts of `src/content/blog/`. It shall use the same collection, front-matter schema, routes and rendering as for real posts.

REQ-007-2: The production build (the build output CI deploys) shall contain only posts whose sources are in `src/content/blog/`. It shall have no fixture post page, and no fixture post in any blog index, home list, language switch or alternate link.

REQ-007-3: While a language has no published post, its blog index shall show that language's `blog.empty` string in place of a post list. Its home page shall show the `home.latest` heading, followed by the same string and the link to that language's blog. No new UI string is added.

## Acceptance criteria

Common ground for the criteria below:

- **Build under test:** the build the acceptance suite runs against. It holds the real posts and the fixture posts (ASSUMPTION-1).
- **Production build:** the build output CI deploys. It holds no fixture (ASSUMPTION-1).
- **Fixture posts:** the posts listed in ASSUMPTION-3. They sit in the fixture directory of ASSUMPTION-2, and their slugs and translation keys start with the reserved prefix `fixture-` (ASSUMPTION-4).
- **Content catalogue:** the front matter of every Markdown source in `src/content/blog/<lang>/` and in the fixture directory, each with its language and slug. The tests read it as data (ASSUMPTION-5).

AC-007-1 (REQ-007-1)
Given the build under test
When a visitor opens the Spanish and the English blog indexes
Then each index lists, by title, every published fixture post of its language, each linking to `/blog/<slug>/` (Spanish) or `/en/blog/<slug>/` (English)
And opening each of those paths shows the fixture's title as the post title, with a kicker that matches the fixture's front matter
And the draft fixture is listed on no index, and its path answers with the not-found page and status 404
And each index also lists the published real posts of its language, if any exist, so the fixtures are added to the real content and do not replace it

AC-007-2 (REQ-007-2)
Given the production build output
And every published fixture answers with status 200 in the build under test, so the check is not vacuous
When its files are inspected
Then for each language, its post pages are exactly the pages for the published sources in `src/content/blog/<lang>/`, one page per source at the contract path
And no page exists at any fixture's path, and no path under `blog/` or `en/blog/` contains a slug that starts with `fixture-`
And no built HTML file contains a link to a fixture path, and every post-list entry shows the title of the real post at its link's destination (a real post may share a title with a fixture)
And each language with no published source shows `blog.empty` on its blog index and home page with no post list, and each language with published sources shows its post list instead

AC-007-3 (REQ-007-3)
Given a build in which neither language has a published post (a draft source may exist)
When a visitor opens `/blog/` and `/en/blog/`
Then each page shows its header as on any page: one signature rule, the kicker "RODRIGOADONES.COM" and the title "Blog"
And it shows a paragraph that reads exactly "Todavía no hay artículos." on `/blog/` and "No posts yet." on `/en/blog/`, with no post list and no post link
And the language switch leads to the other language's blog index
And when the visitor opens `/` and `/en/`, the heading "Últimos artículos" / "Latest posts" is followed by the same paragraph in that language, with no post link, and the link to the blog (`/blog/` / `/en/blog/`) is present
And in both themes the paragraph uses the `body` type style (Newsreader 19px/30px, weight 400), and the signature rule is the only element that counts toward the `signal` budget
(Source: `src/lib/i18n.ts` keys `blog.empty` and `home.latest`, which already exist; design-system/README.md, Typography and Color, "at most one red element per view". The README does not define empty states, see ASSUMPTION-9.)

## Existing criteria re-expressed

This section is the record of how each existing criterion that depends on placeholder content is re-expressed. Its IDs and test titles stay the same, and only the test changes. The closed feature docs are not edited (ASSUMPTION-10). The rules below apply to every rewritten check.

**Rules for the rewritten checks**

- **R1, discovery:** "every published post" means every post linked from the Spanish and English blog indexes of the build under test, which includes the real posts and the published fixtures. Each post is checked against its own entry in the content catalogue. No test names a real post.
- **R2, published and expected path:** a source is published when its front matter has no `draft: true`. Its expected path is `/blog/<slug>/` or `/en/blog/<slug>/` (`contracts/routes.json`), where the slug is the source file path under its language directory, without `.md` (ASSUMPTION-6).
- **R3, translation:** two published posts in different languages that share a `translationKey` translate each other. A post with no such partner has no published translation. A draft never counts as a translation.
- **R4, never vacuous:** each rule check states the minimum it needs. When the build under test falls short of that minimum, the check **fails** and the message names the missing kind (for example, "no published post with a published translation was found"). It never skips. The fixture set (ASSUMPTION-3) is designed so that every minimum holds whatever the real content is, including when there is no real post at all. The minimums are:
  - (m1) each index lists at least one post;
  - (m2) at least one index lists two or more posts with different `pubDate`s;
  - (m3) at least one draft source exists in the catalogue;
  - (m4) at least one published post in each language has a published translation;
  - (m5) at least one published post has no published translation;
  - (m6) at least one published post has a non-blank first tag;
  - (m7) at least one published post has no tags.
- **R5, rendering fixtures:** a check that needs specific Markdown (code fences, inline code, running-text links, `##` headings, tables) runs on the rendering fixtures of ASSUMPTION-3. It keeps its current expected values, because the fixture bodies are the current placeholder bodies (F-002 ASSUMPTION-12, F-003 ASSUMPTION-6, -11, -14 and -16). It requires the elements it measures to exist, as it does today.
- **R6, "every view":** wherever a check runs on "every view" or on posts, its post views are every published post (R1), plus the fixed pages and the not-found page it uses today (ASSUMPTION-7). Where a check opens one particular post only to have _a_ post page, it opens the first post listed on that language's index.

**F-001**

- AC-001-1, AC-001-2, AC-001-6: content-agnostic already, so they stay as they are.
- AC-001-3 (index lists only published posts of its language, newest first). Before, it compared exact titles (`Segundo artículo`, `Hola, mundo`; `Hello, world`). Now, for each language, the set of index link targets equals the set of expected paths (R2) of that language's published catalogue sources. No draft path and no other-language path appears. Dates are not increasing down the list, read from each listed post's `pubDate` in the catalogue, and posts with equal dates may come in any order. Minimums: m1, m2, m3.
- AC-001-4 (switch on a translated post leads to its translation). Before, it opened `hola-mundo` and expected `/en/blog/hello-world/`. Now, for every published post with a published translation (R3), in both directions, switching language lands on the partner's expected path, and the title there is the partner's catalogue title. Minimum: m4.
- AC-001-5 (switch on an untranslated post leads to the other home). Before, it opened `segundo-articulo`. Now, for every published post without a published translation, switching language lands on the other language's home (`/en/` or `/`). Minimum: m5.

**F-002**

- AC-002-1: type checks run on every view (R6), with the post-title checks at 640px or more and below 640px on every post view. The "body paragraphs exist" check moves from `hola-mundo` to the Spanish rendering fixture and stays on the not-found page. The "at least one `##` heading" check runs on both rendering fixtures, in both themes.
- AC-002-2, AC-002-3, AC-002-4, AC-002-5, AC-002-10, AC-002-12, AC-002-16, AC-002-17, AC-002-18: unchanged checks over every view (R6). Real posts are now included, so these design rules also guard real content (ASSUMPTION-8).
- AC-002-6, AC-002-8, AC-002-11: home page only, so they are unchanged.
- AC-002-7: "`/en/blog/hello-world/` also opens in ink" becomes "the first post listed on the English index also opens in ink".
- AC-002-9: `/blog/hola-mundo/` becomes the first post listed on the Spanish index.
- AC-002-13: page kickers are unchanged. Post kickers become a rule: for every published post, the kicker's rendered text is the post's `pubDate`, formatted in UTC in the page language and uppercased. Spanish reads as "8 DE DICIEMBRE DE 2026" (day, "de", month name, "de", year) and English as "DECEMBER 8, 2026". When the first tag is not blank, it is followed by " · " and that tag, trimmed and uppercased. Otherwise the kicker is the date only. Minimums: m6, m7. On the Spanish and English rendering fixtures the exact strings stay pinned: "8 DE DICIEMBRE DE 2026 · DELIVERY" and "DECEMBER 8, 2026 · DELIVERY".
- AC-002-14, AC-002-20, AC-002-21: move from `hola-mundo` / `hello-world` to the Spanish / English rendering fixtures. Each has the same three code blocks, labels, tokens and inline code span (R5).
- AC-002-15: the "running-text links must exist" requirement moves to the rendering fixtures and stays on the not-found page. The style checks apply to every running-text link found on every view. The `aria-current` rule for posts applies to every post view. The visited-link check moves to the rendering fixtures, and the not-found part is unchanged.
- AC-002-19: `/en/blog/hello-world/` becomes the first post listed on the English index.

**F-003**

- AC-003-1, AC-003-2, AC-003-3, AC-003-4, AC-003-6, AC-003-7, AC-003-9, AC-003-11, AC-003-12, AC-003-13, AC-003-14: move from `hola-mundo` / `hello-world` to the Spanish / English rendering fixtures. They keep the same three tables, values, texts and counts (R5).
- AC-003-5 and AC-003-8: already scan every published post. Their minimum of at least one table and one digit across the scan stays. For AC-003-8, the clause "both fixture posts were scanned with three tables each" now names the two rendering fixtures. As before, they also guard real posts (ASSUMPTION-8).

**F-005**

- AC-005-1, AC-005-2, AC-005-3, AC-005-6, AC-005-7 (toggle views) and AC-005-8 (narrow views): `hola-mundo` / `hello-world` become the first post listed on the Spanish / English index. The home, not-found and English home views stay.
- AC-005-5: `/blog/hola-mundo/` and `/en/blog/hello-world/` become the first post listed on the Spanish and English indexes.
- AC-005-4, AC-005-9: home pages only, so they are unchanged.

**F-004, F-006:** they do not depend on post content, so they are unchanged.

## Assumptions

- ASSUMPTION-1 (two builds): the production build, the one CI deploys, is built from `src/content/blog/` only. The acceptance suite runs against a build under test that also holds the fixtures. AC-007-2 reads the production build output, and AC-007-3 uses a build with no published post. The architect chooses the mechanism: build variants, directories and how the suite gets each one. Every variant must still run the existing post-build step (`scripts/move-en-404.mjs`). The architect may also run the rule checks that need no fixture against the production build. Reversible.
- ASSUMPTION-2 (fixture location): fixture posts live in `tests/acceptance/fixtures/blog/<lang>/<slug>.md`. This is the only path under `tests/` that the phase guard lets the test-author write during `tests` (`harness/scripts/paths.mjs`, `PHASE_WRITABLE`). A path such as `tests/fixtures/` would be writable in no phase. They are Markdown with the same front-matter schema as real posts (`contracts/content.ts`, unchanged). Reversible.
- ASSUMPTION-3 (fixture set; amended by owner decision D1, 2026-12-16): four fixture posts take over the roles of the four placeholders. Their front matter and bodies are copied verbatim from the placeholders, except for the slug (file name), `translationKey` and `title`, so every pinned expected value stays valid. The titles differ so that a fixture can never be mistaken for a placeholder while both exist (T6). The owner confirmed on 2026-12-16 (rework round 2) that real posts may share a display title with a fixture: only slugs and translation keys are reserved, and AC-007-2 checks list entries against the real source at their destination, not by title:
  - `es/fixture-rendering.md`: copy of `hola-mundo.md` (`pubDate` 2026-12-08, `tags: [delivery]`, the full F-002 and F-003 body), title "Fixture de renderizado", `translationKey: fixture-rendering`. This is the Spanish rendering fixture.
  - `en/fixture-rendering-en.md` (renamed in rework round 1, owner-approved 2026-12-16): copy of `hello-world.md` (same date and tag, full body), title "Rendering fixture", `translationKey: fixture-rendering` (shared with the Spanish one). This is the English rendering fixture. It forms a translated pair with the Spanish one (m4). The slugs differ (`fixture-rendering` and `fixture-rendering-en`) so that the language switch must resolve the translation by `translationKey`, as `hola-mundo` and `hello-world` did, and not by adding or removing `/en`.
  - `es/fixture-untranslated.md`: copy of `segundo-articulo.md` (`pubDate` 2026-12-09, no tags), title "Fixture sin traducción", `translationKey: fixture-untranslated`. It has no translation (m5) and no tags (m7), and its date differs from the Spanish rendering fixture (m2).
  - `es/fixture-draft.md`: copy of `borrador.md` (`draft: true`), title "Fixture en borrador", `translationKey: fixture-draft` (m3).

  The two rendering fixtures give m1 and m6. Body text such as "Se reemplazará por contenido real" is kept as is: the fixtures are never published, and changing it would move what the tests locate. Reversible.

- ASSUMPTION-4 (reserved prefix): fixture slugs and translation keys start with `fixture-`. Real posts must not use that prefix. A real post with the same slug as a fixture in the same language, or with a fixture's translation key, would collide in the build under test. The architect decides how such a collision makes the build under test fail loudly (proposal: a check when the build under test is assembled). No criterion is added for it. Reversible: renaming the fixtures is local to `tests/acceptance/`.
- ASSUMPTION-5 (tests read content as data): the DSL may read the front matter of Markdown sources in `src/content/blog/` and in the fixture directory, the same way `dsl/hosting.ts` reads `wrangler.jsonc` and `dsl/built-site.ts` reads `dist/`. It reads content, not implementation. The test-author still does not read code under `src/`, and the layout of the content directory comes from AGENTS.md (Conventions) and `contracts/routes.json`. A post's tags and draft flag are not shown on its page, so without this no kicker-pillar or draft rule could be content-agnostic. The architect confirms it.
- ASSUMPTION-6 (slug from file name): a post's slug is its file path under the language directory, without `.md`. Real posts and fixtures use lowercase kebab-case file names, as all current posts do. The architect checks this against how the collection loader generates entry ids, and adjusts R2 if they differ.
- ASSUMPTION-7 (all posts in "every view"): post-dependent checks run over every published post, so suite time grows with the number of posts, and the heaviest checks (keyboard, hover, both themes) grow fastest. This is the more complete option, because it guards every real post. If time becomes a problem, the architect may restrict the interaction-heavy checks to the rendering fixtures plus the first post of each index, and must record that in the plan. Reversible.
- ASSUMPTION-8 (rule guards stay on real posts): the design rules that F-002 and F-003 enforce on every view or every published post stay in force for real posts. These are the type, colour, layout, red budget, shadows and radii, every table number in `code` (F-003 DECISION-2) and tables that fit at 320px (F-003 ASSUMPTION-15). A real post that breaks one of them fails `pnpm verify`, as the owner already decided for tables. That is the content-agnostic kind of test the request asks for. Reversible: an owner decision could relax a guard.
- ASSUMPTION-9 (empty state): the current behaviour is kept and pinned. An index with no posts shows `blog.empty` in a `<p>` and no list. The home page keeps its `home.latest` heading above the same text, then the blog link. No string is added or changed. The design system does not cover empty states, so this is the most restrained option: no new element, no new token, no new copy. Hiding the "latest" heading on an empty home is the alternative, left for the owner (see Log).
- ASSUMPTION-10 (closed docs not edited): F-001, F-002, F-003 and F-005 are closed. Their criterion texts still name placeholder pages. The "Existing criteria re-expressed" section of this doc is the record that supersedes those page references. This follows F-005's precedent with F-002 ASSUMPTION-5. It supersedes:
  - F-002 ASSUMPTION-12 and DECISION-13 ("the placeholder posts are the acceptance fixtures; they must stay");
  - F-002's "every view" list;
  - F-003 ASSUMPTION-6, -11, -14 and -16 (where the fixture lives, not what it contains);
  - F-005's toggle and narrow view lists.

  IDs, test titles and behaviour-index lines stay. None of the current titles names a placeholder.

- ASSUMPTION-11 (unit tests unchanged): `tests/unit/posts.test.ts`, `tests/unit/i18n.test.ts` and `tests/unit/kicker.test.ts` use the strings `hola-mundo`, `hello-world` and `borrador` as synthetic ids, paths and dates. They build their own data and read no content file, so deleting the placeholders does not affect them. They are left as they are.
- ASSUMPTION-12 (when the placeholders go): the deletion task runs only when a real Spanish post is on `main`, so the production Spanish blog is never empty. This gate is met: PR #13 merged on `main` with `src/content/blog/es/la-ia-no-acelera-tu-delivery.md`, and AC-001-3's hardcoded list was updated to include its title. Per owner decision D3, T9 runs in its own PR-B after PR-A has merged. The English blog index and the English home's list will be empty in production until an English post exists. That is the REQ-007-3 behaviour, which the owner anticipated. Reversible: the placeholders are in git history.
- ASSUMPTION-14 (view lists from the catalogue; test-author, T3): the post views of F-002 are every published post of the content catalogue, read at collection time (`dsl/site.ts`, `PUBLISHED_POST_VIEWS`). AC-001-3 proves the indexes list exactly those paths, so the list is the posts a visitor can reach (Plan, "View lists"). Where a check needs only a post, the view "first listed post (lang)" opens the first link of that language's index at run time. Opening a post page asserts status 200, so a fixture the build does not serve fails on that assertion and not on a later one. Reversible.
- ASSUMPTION-15 (empty build and production build, test-author, T6): AC-007-3 reads `node_modules/.site-empty/dist` and AC-007-2 reads `dist/`, as the plan says. In AC-007-3 the visitor's home-page check finds the paragraph after the `home.latest` heading with the DSL (`paragraphAfterHeading`), and the post links as `post-link` items and as `main` links shaped like a post path. Reversible.
- ASSUMPTION-13 (translations both ways): the translation check runs in both directions (Spanish to English and English to Spanish). The old check covered Spanish to English only. REQ-001-3 already applies to any post, and the fixture pair satisfies both directions.

## Open questions

None blocking. Points for the owner, decided above as reversible assumptions:

- [x] Rule guards on real posts stay (ASSUMPTION-8). If a guard should not block publishing, name it.
- [x] Empty home keeps its "Latest posts" / "Últimos artículos" heading above "No posts yet." / "Todavía no hay artículos." (ASSUMPTION-9).
- [x] The placeholders are deleted only after a real post is on `main` (ASSUMPTION-12). PR #13 has landed, so the gate is met.

## Tasks

Every task leaves `pnpm verify:quick` green. Test-author tasks run in phase `tests`, implementer tasks in phase `implementing`.

- [x] T1 (test-author): fixture posts in `tests/acceptance/fixtures/blog/` exactly as in ASSUMPTION-3. DSL support for the content catalogue (ASSUMPTION-5), post discovery from both indexes, the expected path (R2) and translation pairs (R3). No raw selectors in specs (covers AC-007-1 as its fixture)
- [x] T2 (test-author): rewrite the F-001 tests as rules (R1 to R4) (covers the re-expression of AC-001-3, AC-001-4 and AC-001-5)
- [x] T3 (test-author): make F-002's view list dynamic (R6), make the post kicker a rule with the fixture strings pinned, and point the Markdown checks at the rendering fixtures (R5) (covers the re-expression of AC-002-1, AC-002-7, AC-002-9, AC-002-13, AC-002-14, AC-002-15, AC-002-19, AC-002-20 and AC-002-21, and the every-view criteria)
- [x] T4 (test-author): point the F-003 table tests at the rendering fixtures, and update AC-003-8's fixture clause (covers the re-expression of AC-003-1 to AC-003-14)
- [x] T5 (test-author): F-005 toggle, narrow and first-frame views (covers the re-expression of AC-005-1, AC-005-2, AC-005-3, AC-005-5, AC-005-6, AC-005-7 and AC-005-8)
- [x] T6 (test-author): tests for AC-007-1, AC-007-2 and AC-007-3. On a throwaway scratchpad copy, never on the real tree, prove R4 for each minimum m1 to m7: remove the fixture that provides it, with no real post that provides it either, and the check must fail with a message naming the missing kind. Also prove that no spec under `tests/acceptance/` names a placeholder slug or title. Record the results in the Log, and regenerate the behaviour index (covers AC-007-1, AC-007-2, AC-007-3)
- [x] T7 (implementer): per the plan, the build under test includes the fixtures and the production build leaves them out, including the collision guard of ASSUMPTION-4 (covers AC-007-1, AC-007-2)
- [x] T8 (implementer): per the plan, the build with no published post used by AC-007-3. The empty-state rendering itself is expected to need no change (covers AC-007-3)
- [x] T10 (test-author, rework finding 1, high): AC-007-2 resolves every link target against its page URL and fails on a fixture path; fixture titles are checked only in post-list entries, language switches and alternate links (no raw HTML scan) (covers AC-007-2)
- [x] T11 (test-author, rework finding 2): rename the English rendering fixture to `fixture-rendering-en.md`, update the catalogue, DSL and expectations, and prove AC-001-4 fails for a switch that only adds or removes `/en` (covers AC-001-4)
- [x] T12 (test-author, rework finding 3): AC-001-3 compares each listed link's visible title with the catalogue title of its path (covers AC-001-3)
- [x] T13 (test-author, rework finding 4): AC-007-3 measures the home pages' empty paragraph body style in both themes, and asserts the blog index has no post-list element (covers AC-007-3)
- [x] T14 (test-author, rework finding 5): the catalogue is read and parsed once per worker and indexed by path and by language plus translation key (covers AC-001-3, AC-001-4)
- [x] T15 (test-author, rework round 2, finding 1, high): front matter is parsed with Astro's fence rule (UTF-8 BOM and leading blank lines accepted) and its YAML options (covers AC-001-3, AC-001-4, AC-007-1)
- [x] T16 (test-author, rework round 2, finding 5): AC-007-2 checks the production blog index and home of every language by its real-source catalogue: the empty state when it has no published post, the list when it has some (covers AC-007-2, AC-007-3)
- [x] T17 (test-author, rework round 2, finding 2): draft exclusion is checked by path, and production list entries are compared with the real source at their destination, not rejected by fixture title (covers AC-007-1, AC-007-2)
- [x] T9 (implementer, last, gated by ASSUMPTION-12): delete `src/content/blog/es/hola-mundo.md`, `src/content/blog/en/hello-world.md`, `src/content/blog/es/segundo-articulo.md` and `src/content/blog/es/borrador.md`. Confirm that no file under `tests/` refers to them by path. `pnpm verify` must be green, and the production build must hold only the real posts (covers AC-007-2)

## Plan

Architect, 2026-12-16. The decision is recorded in ADR 0005 (`docs/adr/0005-site-build-variants.md`, written as proposed). **No protected file has to change for this feature.** The protected-file changes below are optional proposals.

### Design: three build variants, one switch

One environment variable, `SITE_BUILD`, selects the variant. It is read in `astro.config.mjs` and `src/content.config.ts` through one pure module in `src/lib/`. Unset or `production` gives the production build. Any value other than `production`, `under-test` or `empty` stops the build with an error. The variant picks both the sources and the output directory, so a build with fixtures can never be written to `dist/`.

| Variant      | Sources                                                               | Output (`outDir`)                     | Astro cache (`cacheDir`)               | Used by                                                                      |
| ------------ | --------------------------------------------------------------------- | ------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------- |
| `production` | `src/content/blog/**/*.md`, with today's loader unchanged             | `dist/` (default)                     | default                                | CI upload and deploy, `pnpm contracts`, F-006 built-file tests, AC-007-2     |
| `under-test` | `src/content/blog/**/*.md` + `tests/acceptance/fixtures/blog/**/*.md` | `node_modules/.site-under-test/dist/` | `node_modules/.site-under-test/cache/` | `astro preview` started by Playwright, so every browser test except AC-007-3 |
| `empty`      | none (a loader that stores no entry)                                  | `node_modules/.site-empty/dist/`      | `node_modules/.site-empty/cache/`      | AC-007-3                                                                     |

- **Production stays as it is today.** Same loader call (`glob({ pattern: '**/*.md', base: './src/content/blog' })`), no `outDir` or `cacheDir` set, same post-build step. `wrangler.jsonc`, `.github/workflows/ci.yml` and the PR preview keep using `dist/`, so the preview shows no fixture.
- **Under test.** One `glob` loader with `base: '.'`, the two patterns above and an explicit `generateId`. Astro's default id would carry the directory prefix, and composing two `glob` loaders does not work: each run deletes the entries it did not load (`node_modules/astro/dist/content/loaders/glob.js`, `untouchedEntries`). The id function is the reserved-prefix guard (next section). Collection, schema, routes and rendering are the same as for real posts (REQ-007-1).
- **Empty.** An inline loader that clears the store and adds nothing. The schema is unchanged. AC-007-3 says a draft "may" exist, so none is loaded. This needs no file-name convention and couples the config to no fixture name.
- **Separate caches.** Astro writes the build's content store to `cacheDir/data-store.json` (`node_modules/astro/dist/content/paths.js`). Separate caches mean no entry from one variant can be reused by another. `glob` already prunes missing entries, so this is a second safeguard and not the only one.
- **Why `node_modules/`.** Git, Prettier, ESLint (default and `eslint.config.js`) and `tsconfig.json` already ignore it, and the CI artifacts do not include it. Top-level `dist-test/` and `dist-empty/` would need new ignore entries in `eslint.config.js` and `tsconfig.json`, which are protected (owner decision D5). Astro already keeps its own cache in `node_modules/.astro`.

**Scripts (`package.json`).** Each script sets `SITE_BUILD` explicitly, so a value left in the environment cannot change what `dist/` holds. Each script also runs the post-build move with its own directory (`scripts/move-en-404.mjs` already takes it as `argv[2]`, so the script itself does not change):

```jsonc
"build": "pnpm build:production && pnpm build:under-test && pnpm build:empty",
"build:production": "SITE_BUILD=production astro build && node scripts/move-en-404.mjs dist",
"build:under-test": "SITE_BUILD=under-test astro build && node scripts/move-en-404.mjs node_modules/.site-under-test/dist",
"build:empty": "SITE_BUILD=empty astro build && node scripts/move-en-404.mjs node_modules/.site-empty/dist",
"acceptance": "SITE_BUILD=under-test playwright test",
```

The builds run one after another (`&&`) because they share `.astro/`. `pnpm verify` keeps its order. `pnpm build` now makes all three variants, so "run `pnpm build` first" in AGENTS.md stays true. Playwright's `webServer` inherits the environment by default, so the unchanged `astro preview` command in `playwright.config.ts` serves the build under test. `pnpm preview`, `pnpm dev`, `astro check` and red-first's `astro build` all run without the variable, so they use `production`. If `move-en-404.mjs` gets a wrong directory it fails loudly, so a path that drifts between `package.json` and `src/lib/` cannot go unnoticed.

### Source rules and the reserved prefix (ASSUMPTION-4, ASSUMPTION-6)

**ASSUMPTION-6, checked against Astro 7.4.14.** The default `glob` id (`generateIdDefault`, `glob.js`) is the front-matter `slug` when one is set. Otherwise it is the path under `base`, with each segment passed through `github-slugger` and a trailing `/index` removed (`getContentEntryIdAndSlug`, `content/utils.js`). The slug is the id without its first segment (`slugFromId`), and the language is front-matter `lang`, **not** the directory. So "slug = file name" holds only for conforming sources. **R2 is adjusted** as follows. A source conforms when:

1. its path is `<root>/<lang>/<name>.md`, where `<root>` is `src/content/blog` or `tests/acceptance/fixtures/blog`, with no nesting;
2. `<lang>` is `es` or `en` and equals front-matter `lang`;
3. `<name>` matches `^[a-z0-9]+(-[a-z0-9]+)*$` and is not `index`;
4. its front matter has no `slug` key.

For a conforming source, slug = `<name>` and expected path = `contracts/routes.json` pattern of `lang`.

**Guard (`generateId` of the `under-test` variant).** A pure function in `src/lib/` returns `<lang>/<name>` for a conforming source. That is identical to Astro's default id for that file, so ids and paths match production. It **throws**, naming the file and the rule, when:

- the source does not conform (rules 1 to 4);
- a real source's `<name>` or `translationKey` starts with `fixture-`;
- a fixture's `<name>` or `translationKey` does not start with `fixture-`.

A real post can therefore never share a slug or a translation key with a fixture, so a collision fails `pnpm build` and `pnpm verify` before any test runs. Same-language slug collisions inside one root are impossible, since two files cannot share a path. An error thrown from `generateId` aborts the content sync, and the implementer confirms on a throwaway copy that it fails `astro build`. Production keeps Astro's default id and has no guard (decision D6). A non-conforming real post still blocks the deploy, because `pnpm verify` builds the build under test.

### Tests: how they reach each build (for the test-author; no `src/` reading needed)

- **Content catalogue (ASSUMPTION-5, confirmed).** This follows the precedent of `dsl/hosting.ts` → `driver/wrangler.ts` (a repository file read through a driver, which honours `RED_FIRST_BASE_DIR`) and of `driver/built-files.ts`. It is a new driver that reads front matter:
  - real sources from `resolve(RED_FIRST_BASE_DIR ?? cwd, 'src/content/blog')`;
  - fixtures from the **current** checkout's `tests/acceptance/fixtures/blog`, because the fixtures belong to the specs. A missing fixture directory is an empty set.

  It parses front matter the way Astro does: `yaml` (already a devDependency), `parseDocument(src, { customTags: ['timestamp'], merge: true, schema: 'core' })` (`@astrojs/internal-helpers/dist/yaml.js`). It applies the schema defaults (`draft: false`, `tags: []`) and `new Date(...)` coercion, and it **fails loudly** on a non-conforming source (rules 1 to 4), so it never guesses a slug. It reads content and front matter, never code under `src/`.

- **Build under test:** the served site (`baseURL`), as today.
- **Production build:** `dist/`, through the existing `driver/built-files.ts` (`RED_FIRST_BASE_DIR`-aware).
- **Empty build (AC-007-3):** `resolve(RED_FIRST_BASE_DIR ?? cwd, 'node_modules/.site-empty/dist')`. It is rendered without a server: the driver routes a reserved origin (for example `http://empty-site.test/**`) to files in that directory. A path ending in `/` maps to `index.html`, and a missing file is answered with `404.html` and status 404. CSS, fonts and the theme script are all same-origin files (fonts are self-hosted under `/fonts/`), so type styles and both themes can be measured. The spec **first asserts with `expect` that the directory exists**, so a missing build is a red assertion and not a setup crash.
- **View lists (R6).** The test-author may derive the post views from the catalogue at collection time (sync file reads, one named test per post), because AC-001-3 proves that the index links equal the catalogue's expected paths. Discovering them inside a test from the indexes also meets R1. Either way, record the choice as an assumption.
- **Suite time (ASSUMPTION-7).** With fixtures, placeholders and one real post there are at most 8 post views, and 4 fixtures plus the real posts after T9. No restriction is needed now.

### Red-first gate (protected `harness/scripts/red-first.mjs`, unchanged)

The gate builds `main` with `astro build` (no fixtures, no variants) and serves it as `BASE_URL`. The specs run from this branch, with the catalogue's fixtures read from this checkout.

- **AC-007-1:** red. The fixture titles are not on the base indexes, and the fixture paths answer 404.
- **AC-007-2:** would pass on the base, because absence holds trivially there. Following the precedent of F-003 DECISION-1 (fold into a check that fails on the base), its test **first asserts that every published fixture answers 200 on the served build under test**, then inspects `dist/`. That turns "the production build has no fixture" into "fixtures exist in the build under test, and only there", which is also R4's never-vacuous rule. On the base the precondition fails on an `expect`, so it is red. The criterion text needs one clause (decision D2).
- **AC-007-3:** red. `node_modules/.site-empty/dist` does not exist in the base worktree, and the existence `expect` fails first.
- **Controls:** many re-expressed criteria fail on the base, because their catalogue includes fixtures that the base does not serve. That is allowed. F-004 (wrangler), F-006 (built files) and AC-001-1, -2 and -6 do not depend on posts, so they pass, which satisfies "one control passes".

### Contracts

**No change.** Fixtures use the existing schema (`contracts/content.ts`) and post patterns (`contracts/routes.json`). `pnpm contracts` reads `dist/`, the production build. An empty `en/blog/` still has `index.html`, and a posts directory with no slug subdirectory passes. No migration is needed.

### Files to change

| File                                                                                                  | Change                                                                                        | Who / phase                 | Protected or trigger |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | -------------------- |
| `tests/acceptance/fixtures/blog/{es,en}/fixture-*.md` (4 new files)                                   | Fixture posts (ASSUMPTION-3, with D1 titles)                                                  | test-author, `tests`        | no                   |
| `tests/acceptance/driver/` (new content-sources driver and empty-site driver)                         | Catalogue reader; file-routed empty build                                                     | test-author, `tests`        | no                   |
| `tests/acceptance/dsl/` (new content DSL; `site.ts` view list made dynamic)                           | Catalogue, discovery, R2, R3, minimums                                                        | test-author, `tests`        | no                   |
| `tests/acceptance/F-001`, `F-002`, `F-003`, `F-005` specs; new `F-007-*.spec.ts`                      | Re-expression and AC-007-1 to AC-007-3                                                        | test-author, `tests`        | no                   |
| `behavior-index.md`                                                                                   | Regenerated                                                                                   | test-author                 | no                   |
| `src/lib/site-build.ts` (new)                                                                         | Variant parsing, output and cache directories, source roots, the id and guard function (pure) | implementer, `implementing` | no                   |
| `tests/unit/site-build.test.ts` (new)                                                                 | Unit tests, enough to keep the Stryker break threshold (85)                                   | implementer                 | no                   |
| `src/content.config.ts`                                                                               | Loader chosen by variant (production call unchanged)                                          | implementer                 | **T2 trigger**       |
| `astro.config.mjs`                                                                                    | `outDir` and `cacheDir` for the non-production variants only                                  | implementer                 | **T2 trigger**       |
| `package.json`                                                                                        | Scripts above                                                                                 | implementer                 | no                   |
| `src/content/blog/es/{hola-mundo,segundo-articulo,borrador}.md`, `src/content/blog/en/hello-world.md` | Deleted (T9)                                                                                  | implementer, last PR        | no                   |
| `features/F-007-content-agnostic-tests.md`                                                            | Front matter `triggers` and `adr` (done in this plan); D1 and D2 text edits (done)            | analyst or owner            | no                   |

Not changed: `playwright.config.ts`, `.github/workflows/ci.yml`, `harness/**`, `eslint.config.js`, `tsconfig.json`, `.prettierignore`, `.gitignore`, `wrangler.jsonc`, `contracts/**`, `scripts/move-en-404.mjs` and `design-system/**`. Note that `pnpm design:check` scans `src/content/` only, so it does not lint fixtures. They are never published, and they start as copies of placeholders that already pass.

### Task notes (the Tasks list is unchanged; this is how the tasks map to PRs)

- **T7 evidence**, on a throwaway copy: (a) `dist/` from `build:production` is identical (`diff -r`) to a `main` build of the same content; (b) each guard rule makes `build:under-test` fail with its message (real `fixture-x.md`, real `translationKey: fixture-x`, fixture without prefix, `lang` not equal to the directory, a `slug:` key, a nested path, `index.md`); (c) an unknown `SITE_BUILD` fails.
- **T8 evidence:** `build:empty` succeeds, `/blog/` and `/en/blog/` hold the `blog.empty` paragraph, and no `blog/*/` post directory exists.

### Merge order (owner decision D3, 2026-12-16: simplified, no PR-A0)

PR #13 already merged on `main` with AC-001-3 passing (its hardcoded list was updated to include the real post's title), so PR-A0 is not needed.

1. The owner approved the plan and decisions on 2026-12-16. The analyst recorded D1 and D2 and set F-007 to `in-progress`, `phase: tests`.
2. **PR-A** (`f007/…`): T1 (fixtures), all test rewrites T2 to T6, then T7 and T8 (build variants). The placeholders stay. AC-007-1 to -3 are red on `main`. Merge. F-007 stays `in-progress`, `phase: implementing`.
3. **PR-B** (`f007/…`, so check-tier sees T2): T9 deletes the placeholders. No new criterion. Merge. After the review, F-007 is done. Production then holds only real posts, and `/en/blog/` and `/en/` show the empty state (REQ-007-3).

**T9 must not merge before PR-A** (ASSUMPTION-12; its real-post gate is already met).

### Decisions for the owner (all approved on 2026-12-16, see the Log)

- **D1 (fixture titles; required; approved, see the Log).** While the placeholders remain (steps 4 to 5), verbatim fixture titles ("Hola, mundo", "Hello, world", "Segundo artículo") would also appear in the production indexes, as placeholder titles. AC-007-2's title clause would then fail, and T6's "no spec names a placeholder title" check could not tell a fixture from a placeholder. Default: amend ASSUMPTION-3 so the fixtures keep everything verbatim **except** slug, `translationKey` and `title`. Titles: `es/fixture-rendering` "Fixture de renderizado", `en/fixture-rendering` "Rendering fixture", `es/fixture-untranslated` "Fixture sin traducción", `es/fixture-draft` "Fixture en borrador". The title is pinned by no check other than AC-001-3's old list.
- **D2 (AC-007-2 red-first fold; required); approved, see the Log.** Add to AC-007-2, before its "Then": "And every published fixture answers with status 200 in the build under test, so the check is not vacuous". Without it, the gate fails because AC-007-2 passes on `main`. The alternative is an owner override of the gate (rejected in F-003 DECISION-1).
- **D3 (merge order); approved, see the Log.** Default: the fast lane above. Alternative: two-step.
- **D4 (what the browser suite tests); approved, see the Log.** The browser suite tests the build under test, not the deployed `dist/`. `dist/` is covered by AC-007-2, `pnpm contracts`, F-006's built-file tests and the post-deploy smoke test. The variants differ only in sources, id function, output and cache. Default: accept. Alternative: a second Playwright project over `dist/` for the content-independent checks, which needs a change to `playwright.config.ts` (protected).
- **D5 (where the variant builds go); approved, see the Log.** Default: under `node_modules/`, with no protected change. Alternative: top-level `dist-test/` and `dist-empty/`, which need ignore entries in `eslint.config.js` and `tsconfig.json` (protected), `.prettierignore` and `.gitignore`.
- **D6 (source rules); approved, see the Log.** Default: the build under test enforces rules 1 to 4 and the prefix rule, and production keeps Astro's default id. This forbids front-matter `slug`, nested post paths and `index.md`, none of which a post uses today. Alternative: also apply the guard to the production loader.
- **D7 (PR #13 and the rule guards; awareness); approved, see the Log.** Once the view lists are dynamic (PR-A), every F-002 and F-003 rule runs on the real post (ASSUMPTION-8). If the post breaks one, PR-A fails until the post is fixed or the owner relaxes that guard.
- **D8 (build time); approved, see the Log.** `pnpm build` runs three Astro builds. Default: accept.

### Optional proposals for a person (protected files; not needed to deliver F-007)

- **P1, `harness/scripts/red-first.mjs` (recommended after PR-A, before the next feature with fixture-based criteria).** If the base's `package.json` has `build:under-test`, the gate should copy this checkout's `tests/acceptance/fixtures/` into the base worktree, run `pnpm run build` there instead of `astro build`, and start `astro preview` with `SITE_BUILD=under-test`. Otherwise a new fixture-based criterion would be "red" only because the base lacks the fixture. Bases from before F-007 are unaffected, because the variable is ignored there.
- **P2, `playwright.config.ts`.** Set `env: { ...process.env, SITE_BUILD: 'under-test' }` on `webServer`, so a direct `playwright test` cannot serve `dist/` by mistake. Without it such a run fails loudly anyway (fixtures missing), but it is clearer.
- **P3, `AGENTS.md`.** The analyst's proposal (b), plus: "`pnpm build` makes `dist/` (production, deployed) and two test builds under `node_modules/.site-*`; `pnpm acceptance` serves the build under test".

## Log

- 2026-12-16: analysis. Read AGENTS.md, `intent/product.md`, `behavior-index.md`, F-001 to F-006, every acceptance spec and the DSL, the unit tests, `contracts/`, `src/content.config.ts`, the placeholder posts, the blog and home page components, `src/lib/i18n.ts`, `package.json`, `playwright.config.ts`, `.github/workflows/ci.yml` and the harness scripts (`red-first`, `contracts`, `trace`, `validate-features`, `paths`). Proposed T2 because of `src/content.config.ts`.
- 2026-12-16: empty-list behaviour, checked in the code. `PostList.astro` renders `t(locale, 'blog.empty')` in a `<p>` when the list is empty ("Todavía no hay artículos." / "No posts yet."). Both the blog index and the home page use it. F-001 has no criterion for it. REQ-007-3 and AC-007-3 pin it without new strings (ASSUMPTION-9).
- 2026-12-16: the existing criteria keep their IDs, and their mapping lives in "Existing criteria re-expressed", outside "Acceptance criteria". `validate-features.mjs` counts any foreign AC id inside "Acceptance criteria" as a loose criterion.
- 2026-12-16: notes for the architect (risks, not decisions):
  - **Deploy artifact.** CI runs `pnpm verify`, which builds `dist/` and runs the acceptance suite on it, then deploys that same `dist/` artifact. If fixtures are added to the build under test, the deployed build must be a separate, fixture-free build. That probably changes `package.json` scripts, `playwright.config.ts` (protected: its `webServer` serves `dist/`) and `.github/workflows/ci.yml` (protected: it uploads and deploys `dist/`). Only the person changes protected files. Draft them for Rodrigo to apply.
  - **Red first.** `harness/scripts/red-first.mjs` (protected) builds the base with `astro build` and runs the new criteria against it. AC-007-1 fails on the base (no fixture page). AC-007-2 is about something that is absent, and the base has no fixtures, so it may pass on the base and fail the gate. F-003 DECISION-1 is a precedent: fold the check into a criterion that fails on the base, or have the owner accept an exception. AC-007-3 needs a build variant the base lacks, so check that it fails on an assertion and not on setup (red-first counts setup failures as undecidable). The re-expressed criteria are controls, so they may fail on the base as long as one control passes (for example the F-004 ones).
  - **Build variants.** Every variant must run `scripts/move-en-404.mjs`, or AC-006-1 and AC-006-2 break.
  - **Fixture directory and Prettier/ESLint:** fixtures under `tests/acceptance/` will be formatted by `pnpm format:check`, as the placeholders are today.
  - **Suite time:** see ASSUMPTION-7.
- 2026-12-16: proposals for a person (protected files, not blockers):
  - (a) `design-system/README.md`: a rule for empty states (an empty list, and an empty "latest posts" section on the home page), so ASSUMPTION-9 has a source.
  - (b) `AGENTS.md`, Conventions: say that fixture posts live in `tests/acceptance/fixtures/blog/`, that the `fixture-` prefix is reserved, and that tests must not name real posts.
- 2026-12-16: ~~BLOCKED: waiting for the architect's plan and the person's approval~~. The plan is written; the block that remains is the one below.
- 2026-12-16 (architect): Plan written, and ADR 0005 created (proposed). I read the doc, `contracts/`, `docs/adr/`, `intent/product.md`, `src/content.config.ts`, `astro.config.mjs`, `package.json`, `playwright.config.ts`, `.github/workflows/ci.yml`, `wrangler.jsonc`, `harness/scripts/{red-first,paths,contracts,check-tier}.mjs`, `scripts/move-en-404.mjs`, the ignore and quality configs, `dsl/hosting.ts`, `dsl/built-site.ts` and their drivers, `src/lib/posts.ts`, the post page route, and Astro 7.4.14's `glob` loader, id and front-matter code. I ran nothing. Findings:
  - **ASSUMPTION-6 needs an adjustment.** The default id prefers a front-matter `slug`, slugifies each segment and strips `/index`. A post's language comes from front-matter `lang`, not from its directory. R2 is narrowed to conforming sources, and the build under test enforces this (Plan, "Source rules").
  - **ASSUMPTION-5 is confirmed**, following the `hosting.ts` and `wrangler.ts` precedent. The parse options match Astro's (`yaml`, `core` schema, `timestamp` tag).
  - **ASSUMPTION-1:** three variants, selected by `SITE_BUILD`. `dist/` stays production, so CI, `wrangler.jsonc` and the preview are unchanged. No protected file change is required.
  - **ASSUMPTION-3 conflicts with AC-007-2** while the placeholders exist (titles shared with placeholders). Default fix: decision D1.
  - **Red-first:** AC-007-2 would pass on `main`. Fold: decision D2. AC-007-3 is red through an existence `expect`.
  - Front matter: `astro-config` added to `triggers`, ADR 0005 linked.
- 2026-12-16 (architect; proposals for a person, protected files): P1 (`red-first.mjs` builds the base's build under test with this checkout's fixtures), P2 (`webServer.env` in `playwright.config.ts`), P3 (`AGENTS.md` conventions). See the Plan. None blocks F-007.
- 2026-12-16: ~~BLOCKED: waiting for the person's approval of the plan~~ (T2 rule). Resolved by the approval below.
- 2026-12-16: **plan approved by the owner** (Rodrigo), relayed by the coordinator. The branch `f007/content-agnostic-tests` is rebased on `main`, which includes merged PR #13 (the real post `src/content/blog/es/la-ia-no-acelera-tu-delivery.md`, and AC-001-3's hardcoded list updated to include its title). Decisions as approved:
  - D1: yes. Fixtures get their own titles: "Fixture de renderizado" (es), "Rendering fixture" (en), "Fixture sin traducción", "Fixture en borrador". ASSUMPTION-3 amended.
  - D2: yes. AC-007-2 gains "And every published fixture answers with status 200 in the build under test, so the check is not vacuous".
  - D3: simplified merge order, because PR #13 already merged with AC-001-3 passing: (1) one PR-A with fixtures, all test rewrites (T1 to T6) and build variants (T7 and T8), placeholders kept; (2) PR-B deleting the placeholders (T9). No PR-A0. Plan "Merge order" and the ASSUMPTION-12 gate updated (a real Spanish post is now on `main`).
  - D4, D5, D6, D8: accepted as the architect proposed.
  - D7: keep the design-rule guards on real posts (ASSUMPTION-8 stands).
  - P1 to P3 (protected files): not decided; they stay as proposals for a person.
  - Status set to `in-progress`, phase `tests`.
- 2026-12-16 (test-author): T1 to T6 done, phase set to `implementing`. Files: 4 fixtures under `tests/acceptance/fixtures/blog/` (front matter and body verbatim from the placeholders except slug, `translationKey` and `title`, D1; body diffs are empty); new `driver/content-sources.ts` (front-matter reader, `yaml` with Astro's options, fails loudly on a non-conforming source), `driver/empty-site.ts` (routes `http://empty-site.test` to `node_modules/.site-empty/dist`), `dsl/content.ts` (catalogue, R2 paths, R3 translations, expected kicker, minimums m1 to m7); `dsl/site.ts` (dynamic view lists, `visitListedPost`, status 200 asserted for posts), `dsl/built-site.ts`, `driver/built-files.ts`, `driver/browser.ts` (small additions); rewritten F-001 (AC-001-3 to -5), F-002, F-003 and F-005 specs; new `F-007-content-agnostic-tests.spec.ts`; `behavior-index.md` regenerated (58 criteria).
  - Against the current build (`pnpm build`, no variants) 25 tests pass and 25 fail. Passing: AC-001-1, -2, -6, AC-002-6 to -9, -11, -19, AC-004-_, AC-005-_ (they open the first listed post, which exists today), AC-006-*. Failing, all on assertions for the planned reason (the fixtures are not served, so `/blog/fixture-rendering/ answers` gets 404, or the index lacks them; AC-007-3 has no `node_modules/.site-empty/dist`): AC-001-3, -4, -5; AC-002-1 to -5, -10, -12 to -18; AC-003-1 to -4, -6 to -9, -11 to -14; AC-007-1, -2, -3. AC-007-2 fails first on its D2 precondition (fixture answers 200 in the build under test).
  - R4 proof (throwaway copy in the scratchpad: the fixtures were copied in as the only real posts, since the variants do not exist yet, so the build served what the catalogue listed; the baseline passed AC-001-3 to -5 and AC-002-13): removing the provider of each minimum made the check fail with its own message. m1 (`en/fixture-rendering`): "minimum m1 not met: the en blog index lists no post". m2 (`es/fixture-untranslated`): "no index lists two posts with different dates". m3 (`es/fixture-draft`): "no draft source was found". m4 (`en/fixture-rendering`, AC-001-4): "no published post with a published translation was found". m5 (`es/fixture-untranslated`, AC-001-5): "no published post without a published translation was found". m6 (both rendering fixtures, AC-002-13): "no published post with a non-blank first tag was found". m7 (`es/fixture-untranslated`, AC-002-13): "no published post without tags was found".
  - No spec under `tests/acceptance/` names a placeholder slug or title (grep for the four slugs, the four titles and the real post's slug and title finds nothing in any `.ts`; the only hit is the word "borrador" inside the draft fixture's own title and body).
  - Satisfiability checks on throwaway copies: AC-007-3 passes against a real build of a site with no post placed at `node_modules/.site-empty/dist`; AC-007-1 passes when the fixtures are also served. AC-007-2's file checks could not be shown green before the variants exist.
  - For the implementer: the specs read the catalogue from the checkout (`process.cwd()` for fixtures, `RED_FIRST_BASE_DIR` for real posts). `build:under-test` must serve exactly real + fixture posts, `build:empty` must output to `node_modules/.site-empty/dist` with the post-build move applied, and `dist/` (production) must hold only the real posts (AC-007-2 compares its post pages with the published sources of `src/content/blog/`, so draft real sources must not be built). Specs expect the Spanish 404 message for the draft fixture on `/blog/fixture-draft/`. Post kickers are checked as a rule over every published post, including real ones (format in AC-002-13 above).
- 2026-12-16 (implementer): T7 and T8 done, phase set to `review`. T9 not done (placeholders stay, later PR). Changes: new `src/lib/site-build.ts` (variant parsing, output and cache directories, `postId` guard) with `tests/unit/site-build.test.ts`; `src/content.config.ts` (loader by variant; the production `glob` call is unchanged); `astro.config.mjs` (spreads `outDir` and `cacheDir`, empty for production); `package.json` (`build` runs the three variants, each followed by `move-en-404.mjs <dir>`; `acceptance` sets `SITE_BUILD=under-test`). No protected file, acceptance test or contract touched.
  - Results: `pnpm verify:quick` green (106 unit tests); `pnpm build` green; `pnpm acceptance` 58 passed; `pnpm features:check`, `pnpm contracts` and `pnpm trace` (58 criteria) OK; `pnpm mutation` 96.65% overall, `site-build.ts` 97.62% (break threshold 85).
  - Proof (a), on a throwaway copy: `build:production` output `diff -r` against a build of `origin/main` (739ffea, same content) is identical (22 files). No file in `dist/` mentions "fixture".
  - Proof (b), on a throwaway copy, each rule made `build:under-test` exit 1 with its own message: real `fixture-x.md` and real `translationKey: fixture-x` ("the prefix "fixture-" is reserved for test fixtures"); fixture slug without prefix and fixture translationKey without prefix ("a fixture slug and translationKey must start with "fixture-""); `lang` different from the directory; a `slug:` key; a nested path ("no nesting"); `index.md` and `Upper.md` ("lowercase kebab-case and not "index""). A valid real post in the same copy built and was served as `blog/valido`. So an error thrown from `generateId` does fail `astro build`.
  - Proof (c): `SITE_BUILD=bogus astro build` exits 1 with `SITE_BUILD="bogus" is not valid. Use one of: production, under-test, empty.`
  - Proof T8: `build:empty` works; `/blog/` and `/` hold "Todavía no hay artículos.", `/en/blog/` and `/en/` hold "No posts yet."; `node_modules/.site-empty/dist/blog` and `en/blog` hold only `index.html`; `en/404.html` was moved.
  - Notes: (1) the `empty` build prints Astro's warning `The collection "blog" does not exist or is empty` once per page; it is harmless and the build exits 0. (2) The throwaway proof copy needed a real `cp -R` of `node_modules`; an rsync copy broke its pnpm links. (3) D7: the F-002 and F-003 rule guards pass on the real post `la-ia-no-acelera-tu-delivery`. (4) Nothing committed.
- 2026-12-16: rework round 1. The Codex review (`reports/review/F-007.md`, verdict "approve with changes") found five issues, and the owner approved fixing all five, including renaming the English rendering fixture (ASSUMPTION-3 amended). Phase set back to `tests`. Findings: (1) [high] AC-007-2 scans raw HTML for fixture paths and titles; (2) [medium] both rendering fixtures share a slug, so a language switch that adds or removes `/en` passes AC-001-4; (3) [medium] AC-001-3 compares link targets and dates but not visible titles; (4) [medium] AC-007-3 does not measure the home paragraph's style and counts list items instead of looking for a list element; (5) [medium] the catalogue is reread and reparsed on every lookup. Tasks T10 to T14. Stale text fixed: Intent context (PR #13 merged), "Decisions for the owner" (approved), the "Files to change" row for the doc and the open question about PR #13.
- 2026-12-16 (test-author, rework round 1): T10 to T14 done, phase set to `review`. No `src/` change was needed. Changes, tests only: (1) AC-007-2 no longer scans raw HTML: `dsl/built-site.ts` loads each built page once, resolves every `a` and `link` target against the page's own address (only the page's origin and the origins its alternate links name count as the site's own) and fails on a fixture path written as a link; fixture titles are checked only in post-list entries, language switches and alternate links. (2) Fixture renamed to `en/fixture-rendering-en.md` (git mv; catalogue constant and F-003 spec updated; F-002 reads the constant). (3) AC-001-3 compares each listed link's visible title with the catalogue title of its path (`Site.listedPosts`, `postAtPath`). (4) AC-007-3 measures the home paragraph's family, size, line height and weight in both themes, and counts list elements (containers and items, `role` lists too) on the blog index instead of `li` only. (5) `dsl/content.ts` reads the sources once per worker and indexes them by path and by language plus translation key.
  - Results: `pnpm verify:quick` green (106 unit tests); `pnpm build` green; `pnpm acceptance` 58 passed; `pnpm features:check` and `pnpm trace` OK (see the final line below).
  - Proofs, on a throwaway copy of the built tree (built HTML edited, no source touched): AC-001-4 fails with a switch that only adds or removes `/en` ("from /en/blog/fixture-rendering-en/", expected `/blog/fixture-rendering/`, received `/blog/fixture-rendering-en/`). AC-007-2 passes when a real page only quotes `/blog/fixture-rendering/` in `<code>` and mentions both fixture titles in text; fails ("links that lead to a fixture path") on `<a href="../fixture-rendering/">`; fails ("fixture titles shown") on a post-list entry titled "Rendering fixture". AC-001-3 fails ("title shown for /blog/fixture-untranslated/", received "Otro titulo") when an index shows a wrong title. AC-007-3 fails on an empty `<ul>` in the blog index ("blog index list elements", expected 0, received 1) and on a restyled home paragraph ("home size", expected 19px, received 20px).
- 2026-12-16: rework round 2. The second Codex review (`reports/review/F-007.md`, verdict "approve with changes") found five issues. The owner approved on 2026-12-16: fix findings 1, 5 and 2; record 3 and 4 as known gaps (no fix); and real posts may share a display title with a fixture (ASSUMPTION-3 amended). Phase set back to `tests`. Findings: (1) [high] the catalogue rejects a conforming post saved with a BOM or a leading blank line; (2) [medium] a real post titled "Fixture en borrador" fails the draft check, and production lists reject any fixture title; (3) [medium] a protocol-relative link `//host/blog/fixture-...` escapes AC-007-2; (4) [medium] AC-001-3 reads `textContent`, so a visually hidden title can pass; (5) [medium] only the both-empty case is tested, so a "no post anywhere" shortcut would pass until the English placeholder goes. Tasks T15 to T17.
  - **Known gap (finding 3, accepted):** a protocol-relative link `//host/blog/fixture-...` is not caught by AC-007-2, which resolves links against a synthetic HTTP origin. Accepted because the deployed build has no fixture pages, so such a link could lead nowhere in production, and a fixture link written in any other form is caught.
  - **Known gap (finding 4, accepted):** AC-001-3 compares each listed link's `textContent` with the catalogue title, so a visually hidden title could pass. Accepted by the owner; no fix.
- 2026-12-16 (test-author, rework round 2): T15 to T17 done, phase set to `review`. No `src/` change was needed. Changes, tests only: (1) `driver/content-sources.ts` mirrors the front-matter fence of `@astrojs/internal-helpers` (`frontmatter.js`: a BOM at the very start, or leading whitespace, then a `---` fence) and its YAML options. That package is not a direct dependency and cannot be imported under pnpm, `@astrojs/markdown-remark` is not installed, and nothing was added to `package.json`, so the expression is copied. TOML (`+++`) front matter is refused with a clear message. (2) `driver/built-files.ts` and `dsl/built-site.ts`: the page snapshot now holds each list entry's link and title, the main paragraphs, the paragraph after each heading and the list-element count; `listEntriesNotMatching` and `listingOf` replace `pagesShowingTitles`. (3) The AC-007-2 test compares every production list entry with the real source at its destination and checks the empty or list state per language; the AC-007-1 draft check no longer compares titles.
  - Proofs, on a throwaway copy of the tree (never the real one). BOM and blank line: a conforming real Spanish post saved with a BOM and a conforming English post with two leading blank lines were both built (`dist/blog/prueba-bom`, `dist/en/blog/prueba-blank`, titles on the indexes), and the full suite passed (58). Mixed empty state: with `en/hello-world.md` removed from the copy's real sources, English had no real post and the full suite passed (58) with the check running on English (empty state) and Spanish (list). Edits to the built HTML then each failed AC-007-2: English blog index without the empty text ("en: blog index paragraphs", expected "No posts yet.", received "Nothing here"), English home without it ("en: home paragraph"), a list element in the English blog index ("en: blog index list elements", expected 0, received 2), and the empty text on the Spanish blog index although Spanish has posts ("es: blog index paragraphs", expected not "Todavía no hay artículos."); restored, it passed again. Shared titles: real posts titled "Fixture en borrador" (es) and "Rendering fixture" (en) passed the full suite (58). Editing the Spanish index entry of the first to another title failed ("/blog/titulo-compartido/ shows "Titulo ajeno", the post is titled "Fixture en borrador"").
- 2026-12-16 (implementer): PR-B started on branch `f007/delete-placeholders`, from `origin/main` with PR #14 merged (T1 to T8 and T10 to T17). The owner told the coordinator to move forward with T9 on 2026-12-16. Phase set to `implementing`, status `in-progress`. ASSUMPTION-12's gate holds: the real post `src/content/blog/es/la-ia-no-acelera-tu-delivery.md` is on `main`.
- 2026-12-16 (implementer): T9 done. Deleted `src/content/blog/es/hola-mundo.md`, `src/content/blog/es/segundo-articulo.md`, `src/content/blog/es/borrador.md` and `src/content/blog/en/hello-world.md`; `la-ia-no-acelera-tu-delivery.md` stays. No file under `src/`, `scripts/`, `tests/acceptance/` or the config refers to the deleted slugs (the only hits are the unit tests' made-up ids, `src/lib/posts.ts`'s comment, and the word "borrador" in the draft fixture, all left as they are). `pnpm verify` green: 106 unit tests, 58 acceptance tests passed, 58 criteria traced, contracts OK, mutation 96.65% (threshold 85), audit passes (9 moderate, below the high level). Production build: `dist/en/blog/index.html` shows "No posts yet.", `dist/en/blog/` holds only `index.html`, `dist/blog/` holds `index.html` and `la-ia-no-acelera-tu-delivery/`, and no file in `dist/` mentions "fixture". AC-007-2 now runs on English (empty state) and Spanish (list).
  - ASSUMPTION-16 (empty English folder): git does not track empty folders, so `src/content/blog/en/` no longer exists after the deletion. The build needs no `.gitkeep`: the `glob` loader's base is `src/content/blog`, which still exists, and `pnpm build` and the full suite passed. Reversible.
  - `done` is not a valid phase for `pnpm features:check`, so status and phase are set to `review`. The owner closes the feature after the review.
- 2026-12-17: owner set F-007 to done after PR #14 (T1 to T8, T10 to T17) and PR #15 (T9, merge 455b4bc) passed their checks (`verify`, `preview`) and were merged. Still open for the owner, none blocking: protected-file proposals P1 (`red-first.mjs` builds the base's build under test with this checkout's fixtures; drafted, not yet applied), P2 (`webServer.env` in `playwright.config.ts`) and P3 (`AGENTS.md` conventions); round-2 Codex findings 3 and 4 accepted as known gaps. F-007 is set to done.
