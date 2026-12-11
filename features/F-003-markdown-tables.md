---
id: F-003
tier: T1
status: in-progress
phase: implementing
triggers: []
flag: null
links:
  product_intent: ../intent/product.md
  adr: []
---

## Intent

> "Style Markdown tables in blog posts as the design system defines them: they share the 680px text column with their edges lined up with the paragraphs, every number in a table uses the code type style so digits align, and rows are separated with hairline rules rather than boxes or shading. It must work in both themes and on narrow screens without breaking the page layout. Also extend the visited-link check to the not-found page, so its links are verified in both themes like the ones on posts."

Desired outcome: tables in blog posts read like tables in a technical book (full text-column width, hairline row rules, `label` header, numbers in `code` type) in both themes and at any screen width, and the not-found page's links are covered by the same visited-link check as posts.

Tier: T1. It changes styles, two placeholder posts and acceptance tests only. It adds no Markdown plugin and does not touch `astro.config.mjs` (see ASSUMPTION-1 and ASSUMPTION-2), so no T2 trigger applies. It still needs more than one session (test-author, implementer, reviewer). One condition could escalate it: if the current Markdown processor does not render GFM tables, enabling them means editing `astro.config.mjs`, a T2 trigger (see the Log, 2026-12-11 revision).

Out of scope:

- Automatic detection of numbers in table cells (needs a Markdown plugin registered in `astro.config.mjs`, a T2 trigger; see ASSUMPTION-1).
- A horizontal-scroll container or a break-out wider than the column for wide tables (needs a wrapper element, so a Markdown plugin; see ASSUMPTION-2).
- Table captions, sortable or interactive tables, MDX.
- Changing the look of the not-found page or of the visited/unvisited link style itself. This includes the signal-budget question about the not-found links (Log, 2026-12-11 revision): it is recorded, not fixed here.
- Any change to `design-system/`, contracts, the content schema, or F-002's feature doc. The one exception on F-002's side is the owner-approved extension of the AC-002-15 test in `tests/acceptance/F-002-design-system.spec.ts` (DECISION-1); nothing else in F-002's test file changes.

## Behavior (EARS)

REQ-003-1: Where a blog post contains a Markdown table, the system shall render the table across the full text column, with its left and right edges aligned to the edges of the post's paragraphs (design-system/README.md, Layout: "Figures, diagrams, code blocks and tables share the text column (680px on the blog)").

REQ-003-2: Where a blog post contains a Markdown table, the system shall separate its rows with `hairline` rules in `rule` and shall not draw boxes, vertical rules, shading, shadows or rounded corners (README, Principles "hairline rules, square corners"; Layout "Separate content with `hairline` rules in `rule`, not boxes and not shadows"; "Corners are square").

REQ-003-3: Where a table cell contains a number marked as inline code by the author, the system shall set that number in the `code` type style without an inline-code box, so digits align (README, Typography: "`code` for code blocks, inline code and every number in a table, so digits align").

REQ-003-4: Where a table body cell contains text that is not marked as code, the system shall set that text in the body (serif) type style (README, Typography: Newsreader for all reading).

REQ-003-5: The system shall render every digit inside a table on every published post in the `code` type family (README, Typography: "every number in a table").

REQ-003-6: Where a Markdown table has a header row, the system shall set the header cells in the `label` type style, uppercase (README, Typography: "`label` is always uppercase"; "IBM Plex Mono (labels, code, numbers in tables)").

REQ-003-7: Where the author sets a column alignment in the Markdown table, the system shall keep that alignment for the column's header and body cells.

REQ-003-8: While the viewport is narrower than the table's natural width, the system shall wrap cell content inside the text column and shall not cause page-level horizontal overflow (intent: "on narrow screens without breaking the page layout").

REQ-003-9: Where a blog post contains a Markdown table, the system shall not use `signal` for any part of the table's text, rules or backgrounds (README, Color: `signal` is a budget, one red element per view).

REQ-003-10: When a visitor returns to the not-found page after following its links, the system shall render each of those links exactly as it renders them unvisited, in both the `paper` and `ink` themes (README, Links and focus: "visited links look the same as unvisited"; same check as AC-002-15 on posts). Verified by AC-002-15, whose test F-003 extends (DECISION-1); F-003 has no AC of its own for this requirement.

## Acceptance criteria

All table criteria use the fixture in ASSUMPTION-6 (Spanish post `/blog/hola-mundo/` and English post `/en/blog/hello-world/`). Theme-dependent criteria are checked in both `paper` and `ink`, set the way the F-002 tests set them: no stored choice, with the system colour scheme emulated as light for `paper` and dark for `ink`. "Resolved token" means the computed value of that custom property in the active theme (`design-system/tokens.css`). "Rendered in IBM Plex Mono" (or Newsreader) means the computed `font-family` names that family first, which is how F-002's tests check type.

AC-003-1 (REQ-003-1)
Given the Spanish and the English fixture posts at a 1280px-wide viewport
When the visitor opens each post
Then the table's left edge equals the left edge of the post's paragraphs and its right edge equals their right edge (within 1px)
And the text of the first column starts at the paragraphs' left edge and the text of the last column ends no further right than the paragraphs' right edge (within 1px)

AC-003-2 (REQ-003-2)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then every header cell and every body cell has a solid bottom border `--hairline` (1px) wide in the resolved `--rule` colour, so the header row and every body row, including the last, end in a hairline rule
And no cell has a left, right or top border of its own, and the table has no outer border
And the table, its rows and its cells have a transparent background, no box shadow and a 0 border radius

AC-003-3 (REQ-003-3)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then every number in the table body (`9`, `4`, `3`, `12` and `2026`, in both posts) is an inline code element rendered in the `code` style: IBM Plex Mono, 15px, line height 24px, weight 400
And those inline code elements have a transparent background, no border, no padding and a 0 border radius

AC-003-4 (REQ-003-4)
Given each fixture post
When the visitor opens it
Then the non-code text in table body cells ("Tiempo de entrega en días", "Despliegues por semana", "Registro de despliegues de", "Lead time in days", "Deploys per week", "Deploy log for") is rendered in Newsreader at the same font size, line height and weight as the post's paragraphs (19px, 30px, 400)

AC-003-5 (REQ-003-5)
Given every published post listed on the Spanish and the English blog indexes
When the visitor opens each post that contains a table
Then every text node inside a table cell (header or body) that contains a digit sits in an element rendered in IBM Plex Mono
And at least one post with a table was checked (the fixture), so the check cannot pass vacuously

AC-003-6 (REQ-003-6)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then every header cell is rendered in the `label` style: IBM Plex Mono, 12px, line height 16px, weight 500, letter-spacing 0.96px (0.08em), with uppercase text transform
And its text colour is the resolved `--ink`

AC-003-7 (REQ-003-7)
Given each fixture post, whose Markdown marks the first and last columns left-aligned and the two middle (numeric) columns right-aligned
When the visitor opens it
Then the header and body cells of the two middle columns are right-aligned, and those of the first and last columns are left-aligned

AC-003-8 (REQ-003-8)
Given each fixture post at a 320px-wide and at a 375px-wide viewport
When the visitor opens it
Then the document is not horizontally scrollable (the root element's scroll width does not exceed its client width)
And the table's right edge does not pass the paragraphs' right edge
And every cell's full text is visible (no cell clips or hides its content)

AC-003-9 (REQ-003-9)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then no text colour, border colour or background colour of the table or of any element inside it equals the resolved `--signal`

REQ-003-10 has no criterion in this section: it is verified by an existing F-002 criterion whose test F-003 extends. The retired criterion ID, the trace and the full specification of the test extension are in DECISION-1 (Assumptions) and task T6.

## Assumptions

- ASSUMPTION-1 (what is a "number", and how it gets the `code` style): a number is any run of digits in a table cell, whether the cell is fully numeric or the digits sit inside text ("Registro de despliegues de 2026"). The author marks each number as inline code in Markdown (`` `2026` ``). F-002 already styles every inline code element in post bodies (`.prose :not(pre) > code`, which matches `td > code`) in the `code` type with no background, border, padding or radius (F-002 DECISION-16), so the table keeps "no boxes or shading" and T4 may need no new CSS. AC-003-5 makes the build fail if any digit in any published table escapes this, so "every number" is enforced without a plugin. Rejected: CSS-only `font-variant-numeric: tabular-nums` (keeps the serif, not the `code` style the design system names); setting whole body cells in mono (puts text in `code` style, against Newsreader for reading); automatic detection with a Markdown plugin (the plugin list lives in `astro.config.mjs`, a T2 trigger). Also rejected: making F-002's existing fence plugin (`unlabelledFencePlugin` in `src/lib/code.ts`, already registered in `astro.config.mjs`) rewrite tables too. That would change the Markdown pipeline while avoiding the trigger file, which goes against the trigger's purpose. Reversible: a later T2 feature can add automatic detection, and the author-marked spans keep working.
- ASSUMPTION-2 (wide tables on narrow screens): cell content wraps inside the column (long tokens may break) instead of scrolling horizontally or breaking out. F-002 already sets `overflow-wrap: anywhere` on `main`, so long tokens can break and cells can shrink; the table needs full column width and must not stop wrapping (no `white-space: nowrap`, no fixed minimum widths). A scroll container needs a wrapper element around the table (a Markdown plugin, so `astro.config.mjs`, T2) and a keyboard-focusable region. Restyling the `table` itself as a scroll box drops table semantics in some browsers. The design system allows breaking out only "on purpose", and it does not help below the column width. Reversible: a later feature can add a scroll wrapper.
- ASSUMPTION-3 (header row): header cells use the `label` type values from `design-system/tokens.css` (`.label`: mono 12px/16px, 500, 0.08em), uppercase as in F-002's `base.css`, in `ink` rather than `ink-muted`, because headers carry meaning and are not metadata (F-002's code-block captions use `ink-muted`, but they are labels for a block, not data). A Markdown `th` cannot take the `.label` class, so the implementer restates the `.label` values for table header cells with a "keep in sync with `.label`" comment. This follows F-002's precedent for `##` headings and inline code (ASSUMPTION-26/DECISION-14, ASSUMPTION-27/DECISION-16). The rule under the header is the same `hairline` in `rule` as between body rows: the design system calls `rule` decorative, and the header's meaning is carried by the `label` type, not by the line.
- ASSUMPTION-4 (rules): every row, including the header and the last body row, has a bottom `hairline` rule in `rule`. There is no top rule above the header, no vertical rules and no outer frame. The closing rule under the last row separates the table from what follows, as in technical-book tables. This matches F-002's post lists (`border-bottom: var(--hairline) solid var(--rule)` per item).
- ASSUMPTION-5 (cell spacing and alignment): cells are padded only with spacing tokens (implementer's choice among `space-1`..`space-4`). The first column has no left padding and the last column no right padding, so the text lines up with the paragraphs' edges (AC-003-1). The table's bottom margin is `space-4`, as F-002 gives paragraphs and figures. Column alignment follows the GFM alignment the author writes (`:--`, `--:`); numeric columns are right-aligned in the fixture so digits align by place value. Columns with no author alignment start-align. Note for the implementer: a blanket `text-align` on cells can override the alignment the Markdown output carries, which would break AC-003-7.
- ASSUMPTION-6 (fixture): the table is added to the existing translated pair `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md`, not to new posts, so AC-001-3's exact post lists stay valid. It is appended at the end of each file, after the third (no-language) code block, so nothing F-002's tests locate moves: the first paragraph with its `astro.config.mjs` inline code (AC-002-21), the first running-text link (AC-002-15), the three code blocks in order (AC-002-14, AC-002-20) and the section heading (AC-002-1). This adds to the fixtures without replacing their copy, so F-002 DECISION-13's "coordinated test edits" do not apply. One language per piece, so each post gets its own-language table. The appended Markdown is exactly:

  Spanish (`hola-mundo.md`):

  ```markdown
  | Métrica                   | Antes | Después | Fuente                            |
  | :------------------------ | ----: | ------: | :-------------------------------- |
  | Tiempo de entrega en días |   `9` |     `4` | Registro de despliegues de `2026` |
  | Despliegues por semana    |   `3` |    `12` | Registro de despliegues de `2026` |
  ```

  English (`hello-world.md`):

  ```markdown
  | Metric            | Before | After | Source                |
  | :---------------- | -----: | ----: | :-------------------- |
  | Lead time in days |    `9` |   `4` | Deploy log for `2026` |
  | Deploys per week  |    `3` |  `12` | Deploy log for `2026` |
  ```

- ASSUMPTION-7 (404 visited links, which links and how): "its links" means the links AC-002-15 runs its visited check on for posts, which are running-text links, applied to the not-found page. Those are the two links in its paragraph (`data-testid="running-text"`): "Inicio" to `/` and "Home" to `/en/`. The header navigation links are not included, because AC-002-15 does not run the visited check on navigation links on posts either ("like the ones on posts"). The method is AC-002-15's: a persistent-profile browser that records history (`Site.freshVisitorWithHistory`), a pixel capture before and after a real click, and a reopen of the page. The only differences are that both links are checked, not just the first, and that each theme and link gets its own fresh profile, so every "before" capture is of an unvisited link. Reopening the missing route returns the not-found page again (status 404), which the existing driver method accepts. Per DECISION-1 this check lives in the AC-002-15 test, not in a new F-003 criterion.
- ASSUMPTION-8 (body cell type size): non-code body cell text keeps the post's `body` type (19px/30px, 400), which it inherits from `<body class="body">`. The design system names no smaller type for tables (`small` is for captions and footnotes). Reversible if the owner prefers `small` in tables.
- ASSUMPTION-9 (not-found links stay running text): F-002 classified the not-found paragraph links as running text (`.prose`, `data-testid="running-text"`), and AC-002-15 and AC-002-17 encode that. F-003 keeps that classification and does not change their look (Out of scope). See the Log for the signal-budget finding.
- DECISION-1 (was the open question on AC-003-10 and red-first; owner, 2026-12-11): option A. The not-found visited check is added to the existing AC-002-15 test (both links, both themes, same method, exactly two links), AC-003-10 is dropped, and REQ-003-10 traces to AC-002-15. F-002's feature doc is not edited; the AC-002-15 test extension is the one sanctioned edit to `tests/acceptance/F-002-design-system.spec.ts`. Rejected alternatives:
  - (B) Keep AC-003-10 and accept a red-first failure via an owner override or a change to the protected harness.
  - (C) Restyle the not-found links within F-003 to fix the signal-budget finding, which expands scope and needs AC-002-15 and AC-002-17 changed.

  AC-003-10 is retired: the ID is not reused, and AC-003-1 to AC-003-9 keep their numbers. It is not listed under "Acceptance criteria" because the harness treats every ID in that section as a declared criterion that needs a test.

  Trace: REQ-003-10 → AC-002-15 (extension of the existing test). F-002's feature doc is not edited, because AC-002-15's text already names the links in the not-found page's paragraph. This is the one sanctioned edit to F-002's test file, approved by the owner on 2026-12-11. The test-author adds to the AC-002-15 test in `tests/acceptance/F-002-design-system.spec.ts`, without changing its existing post checks:

  - Page: the not-found page, reached through a missing route (`/esta-pagina-no-existe/`).
  - Links: both links in its running-text paragraph (`data-testid="running-text"`), "Inicio" to `/` and "Home" to `/en/`. The test first asserts that the paragraph holds exactly two links and fails on any other count, so it cannot pass vacuously.
  - Themes: both `paper` and `ink`, set as the F-002 tests set them (no stored choice; system colour scheme emulated light for `paper`, dark for `ink`).
  - Method: the same as AC-002-15 uses for posts. For each theme and each link, a fresh browser profile that records history (`Site.freshVisitorWithHistory`); open the page with fonts loaded and the pointer away from every element, capture that link's pixels, follow it with a real click, wait for the destination, reopen the not-found page and capture the same link's pixels again. The two captures must be identical.
  - Through the DSL only: generalise the first-link visited verb to take a link index (the driver's `visitedLinkLooksUnvisited` already does) rather than adding a raw selector.

## Open questions

None. The question below was resolved by DECISION-1 and is kept for the record.

- [x] AC-003-10 cannot pass `red-first` (resolved 2026-12-11: option A, DECISION-1). On the current `main` (74d8f24) the not-found page already renders its links the same visited and unvisited: there is no `:visited` rule (`src/styles/links.css`), the page already carries `data-testid="running-text"`, and the driver's visited check already takes a link index. So a new AC-003-10 test passes on the base, and `harness/scripts/red-first.mjs` (a PR check in CI) fails the PR with "PASS without the implementation". F-002's AC-002-15 wording already names "the links in the not-found page's paragraph" for the visited claim; only its test leaves them out. Option A (chosen) extends that test: red-first treats AC-002-15 as an existing criterion (a control), so it passes. Options B and C are recorded as rejected in DECISION-1. Also rejected earlier: making a new test depend on a test hook the base lacks so that it times out on the base (red only on paper, verifies nothing).

## Tasks

- [x] T1 (test-author): acceptance tests and DSL verbs for AC-003-1 to AC-003-9 (tables: edges, rules, cell styles, alignment, narrow viewports, signal check, all-posts digit check). Regenerate the behavior index (covers AC-003-1 to AC-003-9)
- [x] T2: add the ASSUMPTION-6 table fixture at the end of `hola-mundo.md` and `hello-world.md`, and confirm that the build renders it as an HTML `table` with the author's column alignment. If it does not, stop: see the Log (covers AC-003-1 to AC-003-9 as their fixture)
- [x] T3: table layout and rules: full column width, cell padding with first/last column insets, `space-4` bottom margin, hairline bottom rules in `rule`, no frame, shading, shadow or radius, column alignment kept, `label` header in `ink` restated from `.label` with a sync comment (covers AC-003-1, AC-003-2, AC-003-6, AC-003-7, AC-003-9)
- [x] T4: numbers in table cells: confirm that F-002's inline-code rule gives cell code the `code` style with no chip, and that non-code cell text keeps the `body` type. Add CSS only if a check fails (covers AC-003-3, AC-003-4, AC-003-5)
- [x] T5: narrow screens: cells wrap (including long tokens) inside the column with no page-level horizontal overflow at 320px and 375px (covers AC-003-8)
- [x] T6 (test-author): extend the AC-002-15 test in `tests/acceptance/F-002-design-system.spec.ts` with the not-found visited check exactly as specified in DECISION-1 (REQ-003-10 → AC-002-15): not-found page, both links, both themes, same method, failing unless the paragraph holds exactly two links. Generalise the DSL's first-link visited verb to take a link index instead of adding a raw selector. No `src/` change is expected: the behaviour already holds on `main` (DECISION-1). This is the only edit to F-002's test file (covers AC-002-15 for REQ-003-10)

## Plan

Not required (T1).

## Log

- 2026-12-11: scope comes from findings 1 and 2 of F-002's final Codex review, deferred to this feature.
- 2026-12-11: precondition. F-003 builds on F-002 (tokens wired into the site, the 680px column, the inline-code style, theme switching, and AC-002-15). At analysis time the local `main` (and the last-fetched `origin/main`, b51ffce) did not contain F-002: it exists only on `f002/design-system`. The tests phase must start from a `main` that includes F-002; otherwise AC-002-15 and the theme setup the criteria rely on do not exist yet.
- 2026-12-11: red-first risk for AC-003-10. If the not-found page's links already render the same visited and unvisited on the base (F-002 may style visited links globally), the new test will pass without an implementation and `red-first` will flag it. It would then go red only if it relies on a test hook the base lacks. If that happens, the owner decides whether to accept the exception or fold the check into AC-002-15 (which would mean editing F-002's test and doc).
- 2026-12-11: observation for review, not in scope. On `main` the not-found page shows two links alone in a paragraph (Spanish home · English home). If they are `signal` and count as standalone links, that would be two red elements in one view (README, Links and focus). Worth checking against the F-002 version of the page.
- 2026-12-11: **revision with F-002 on `main` (merge 74d8f24).** Read on the current tree: F-002's doc and tests, the acceptance DSL and driver, `behavior-index.md`, `design-system/README.md` and `tokens.css`, `src/pages/404.astro`, `src/styles/*.css`, `BlogPostPage.astro`, `Base.astro`, the fixture posts, `astro.config.mjs` and `harness/scripts/red-first.mjs`. The intent quote and the AC IDs are unchanged.
  - **Precondition: resolved.** F-002 is on `main`, so AC-002-15, `Site.freshVisitorWithHistory`, the theme setup and the inline-code style all exist.
  - **Red-first for AC-003-10: confirmed, it would pass on the base.** AC-002-15's visited check (`firstRunningTextLinkLooksTheSameOnceVisited` → driver `visitedLinkLooksUnvisited(0)`) runs only on the two fixture posts. The driver method already takes an index, the not-found paragraph already carries `data-testid="running-text"`, and `links.css` has no `:visited` rule. A new test checking the two not-found links therefore passes on `origin/main`, and red-first (a CI PR check) fails the PR. This replaces the earlier risk entry. The decision is the open question, and the status is back to `draft` until the owner answers it. F-002's doc and tests were not edited.
  - **Signal budget on the not-found page: likely breach, recorded, out of scope.** The not-found view shows the `signal` signature rule plus a paragraph that holds nothing but two `signal` links ("Inicio · Home"), styled by `.prose a`. The README says "a link counts toward the one-red-thing budget only when it stands alone (a call to action)". Links with no surrounding prose are standalone by that wording. F-002's own `links.css` comment also groups "standalone links" with navigation (label, `ink-muted`), as F-002 DECISION-5 did for the home page's `blog-link`. Read that way, the view has two red things (the rule and the link block), against "at most one red element per view". F-002 chose to classify the paragraph as running text (its doc, `running-text` hook list), and its tests encode that: AC-002-15 requires running-text links on the not-found page, and AC-002-17 exempts them from the count, so the tests pass. Proposal for the owner, not part of F-003 unless picked as option C: either restyle the two links as standalone navigation-style links (`label`, `ink-muted`), or put them inside a real sentence (new UI strings in `src/lib/i18n.ts`) so they are genuinely running text. Either change needs AC-002-15 and AC-002-17 adjusted for the not-found page. A wording proposal for `design-system/README.md` (owner-only): state whether a paragraph made only of links counts as standalone.
  - **Table ACs re-checked against F-002:**
    - AC-003-2 is now stated on cells rather than rows, the observable form under the collapsed table border model. Same meaning.
    - AC-003-3 now names the full `code` values (15px/24px), as AC-002-21 does. Tightened, same meaning.
    - AC-003-4 now pins the `body` size (ASSUMPTION-8, new).
    - AC-003-5 now states the method (each digit-bearing text node's element).
    - AC-003-6 adds the 16px line height and the computed 0.96px letter-spacing that F-002's tests use.
    - AC-003-10 is now concrete (ASSUMPTION-7, rewritten).
    - No AC was added or removed.
  - **Overlaps:** F-002's suite already guards parts of this once the fixture exists. AC-002-17 counts any `signal` element inside the table (only running-text links are exempt), AC-002-18 flags shadows and radii, and AC-002-4 checks for horizontal scroll at 375px on the fixture posts. The F-003 ACs stay, because they are scoped to the table, they fail on the base (no table yet), and they trace to their REQs.
  - **What F-002 already provides:** `--hairline`, `--rule`, `.label` (plus uppercase in `base.css`), `.prose :not(pre) > code` in `code` type with no chip (DECISION-16), `main { max-width: 680px; overflow-wrap: anywhere }`, and inherited `body` type. Likely new CSS is limited to table width, rules, padding insets and the header type (T3), plus any narrow-screen fix T5 finds.
  - **Escalation risk:** F-002 switched Markdown to the Sätteri processor (`@astrojs/markdown-satteri` 0.4.10, `satteri` 0.11.7). Static reading did not confirm that it renders GFM tables with column alignment (`satteri` lists `remark-gfm` only as a dependency in its package.json). T2 checks this first. If tables do not render, enabling them means editing `astro.config.mjs`, a T2 trigger: stop, record it here, and leave the task blocked.
  - **Proposal (carried from F-002, owner-only):** type styles usable outside classes (F-002's proposal (c)) would remove the restated `.label` values for table headers, as well as F-002's copies for `##` headings and inline code.
  - **Tier re-confirmed: T1.** No trigger is touched, subject to the escalation risk above.
- 2026-12-11: **owner decision: option A (DECISION-1).** AC-003-10 removed (ID retired, others not renumbered); REQ-003-10 now traces to AC-002-15, whose test the test-author extends (T6). F-002's feature doc is not edited; the AC-002-15 test extension is the one sanctioned edit to F-002's test file, approved by the owner on 2026-12-11. The signal-budget breach on the not-found page stays out of scope: proposed as a follow-up feature (restyle the two links as standalone navigation-style links, or set them in a real sentence, with AC-002-15 and AC-002-17 adjusted), plus the README wording proposal above. No open questions remain, so per `harness/roles/analyst.md` rule 7 the doc moves to `status: in-progress`, `phase: tests`. The GFM-table escalation risk still applies to task T2 (fixture build check).
- 2026-12-11: implementer. T2: fixtures appended exactly as in ASSUMPTION-6. Sätteri renders GFM tables: real `table` with `thead`/`tbody`, and alignment as an inline `style="text-align: left|right"` on every `th`/`td`. No change to `astro.config.mjs` and no plugin, so no T2 trigger. T3/T5: new `src/styles/table.css` (imported in `global.css`): width 100%, collapsed borders, `space-2`/`space-4` cell padding with no inset on the first column's left and the last column's right, bottom hairline in `rule` on every cell, `space-4` bottom margin, `th` restating `.label` in `ink` with a keep-in-sync comment. Cells only get `text-align: start` as a default; the inline alignment wins, so AC-003-7 holds. Wrapping relies on `main { overflow-wrap: anywhere }` (no nowrap, no min widths). T4: no new CSS needed; F-002's `.prose :not(pre) > code` gives the numbers the `code` style, and non-code cells inherit `body`. `pnpm verify:quick` green; `pnpm acceptance` 35 pass, 1 fail: AC-002-5 ("home (es) with no-preference": expected paper, received ink). That failure is pre-existing: it fails identically on a stash of my changes, and looks tied to the local machine being in dark mode (the test emulates `no-preference`). Not touched. Visual check was by the acceptance tests in both themes (no manual screenshot).
