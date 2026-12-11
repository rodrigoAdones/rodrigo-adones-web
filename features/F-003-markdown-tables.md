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

REQ-003-9: Where a blog post contains a Markdown table, the system shall not use `signal` for any part of the table's text, rules or backgrounds, except the text and underline of running-text links inside cells, which REQ-003-11 governs (README, Color: `signal` is a budget, one red element per view; Links and focus: running-text links are exempt from the budget). Added in the 2026-12-11 rework (ASSUMPTION-10).
REQ-003-10: When a visitor returns to the not-found page after following its links, the system shall render each of those links exactly as it renders them unvisited, in both the `paper` and `ink` themes (README, Links and focus: "visited links look the same as unvisited"; same check as AC-002-15 on posts). Verified by AC-002-15, whose test F-003 extends (DECISION-1); F-003 has no AC of its own for this requirement.

REQ-003-11: Where a table cell contains a Markdown link set inside a phrase of the cell's own text (the cell holds text besides the link), the system shall render that link as a running-text link (`signal`, underlined 1px with a 3px offset, the same as links in the post's paragraphs) in both the `paper` and `ink` themes, and it shall not count toward the `signal` budget (README, Links and focus: "Links in running text are `signal`, always underlined (1px, offset 3px)"; "a link counts toward the one-red-thing budget only when it stands alone"). Added in the 2026-12-11 rework; narrowed in rework round 2 to links inside a phrase (ASSUMPTION-10, option (a), pending owner confirmation). A link that fills its cell alone is not governed by this requirement.

REQ-003-12: Where a table header cell contains a number marked as inline code, the system shall set that number with the same letter-spacing as inline code in body cells (`normal`: `.code` declares no letter-spacing), so the same value has the same width in the header and in the body of a table (README, Typography: "`code` for code blocks, inline code and every number in a table, so digits align"). Added in rework round 2 (ASSUMPTION-13).

## Acceptance criteria

All table criteria use the fixture in ASSUMPTION-6 and ASSUMPTION-11 (Spanish post `/blog/hola-mundo/` and English post `/en/blog/hello-world/`). Each post holds three tables, in this order: the **metrics table** (first, four columns, years `2025` and `2026` as the two middle headers, ASSUMPTION-6 as revised by ASSUMPTION-14), the **wide table** (second, ten columns, numbers in header and body) and the **links table** (third, two columns, text only, one cell holds a link inside a short phrase); the last two come from ASSUMPTION-11 (links table revised by ASSUMPTION-14). A criterion that says "the metrics table" checks only the first table; "every table" means all three in each post. Theme-dependent criteria are checked in both `paper` and `ink`, set the way the F-002 tests set them: no stored choice, with the system colour scheme emulated as light for `paper` and dark for `ink`. "Resolved token" means the computed value of that custom property in the active theme (`design-system/tokens.css`). "Rendered in IBM Plex Mono" (or Newsreader) means the computed `font-family` names that family first, which is how F-002's tests check type.

AC-003-1 (REQ-003-1)
Given the Spanish and the English fixture posts at a 1280px-wide viewport
When the visitor opens each post
Then every table's left edge equals the left edge of the post's paragraphs and its right edge equals their right edge (within 1px)
And in every table the text of the first column starts at the paragraphs' left edge and the text of the last column ends no further right than the paragraphs' right edge (within 1px)

AC-003-2 (REQ-003-2)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then in every table every header cell and every body cell has a solid bottom border `--hairline` (1px) wide in the resolved `--rule` colour, so the header row and every body row, including the last, end in a hairline rule
And no cell has a left, right or top border of its own, and no table has an outer border
And every table, its row groups (`thead` and `tbody`), its rows and its cells have a transparent background colour, no background image (`none`), no box shadow and a 0 border radius; the check fails if a table has no `thead` or no `tbody`, so a shaded row group cannot show through transparent rows and cells unnoticed

AC-003-3 (REQ-003-3)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then every number in the metrics table's body (`9`, `4`, `3`, `12` and `2026`, in both posts) is an inline code element rendered in the `code` style: IBM Plex Mono, 15px, line height 24px, weight 400
And those inline code elements have a transparent background, no border, no padding and a 0 border radius

AC-003-4 (REQ-003-4)
Given each fixture post
When the visitor opens it
Then the non-code text in the metrics table's body cells ("Tiempo de entrega en días", "Despliegues por semana", "Registro de despliegues de", "Lead time in days", "Deploys per week", "Deploy log for") is rendered in Newsreader at the same font size, line height and weight as the post's paragraphs (19px, 30px, 400)

AC-003-5 (REQ-003-5)
Given every published post listed on the Spanish and the English blog indexes
When the visitor opens each of them and looks at every table in it
Then every text node inside a table cell, header cells and body cells alike, that contains a digit sits in an element rendered in the full `code` type style: IBM Plex Mono, 15px, line height 24px, weight 400, with a computed letter-spacing of `normal` (font family alone is not enough: an unmarked digit in a header cell is already IBM Plex Mono through the `label` style, but at 12px/16px/500, and must fail; a marked digit in a header cell that inherits the header's 0.96px letter-spacing must fail too)
And a post with no table, or whose tables contain no digit, passes this check on its own; the check never requires a digit in any particular post or table
And across the whole scan at least one table and at least one digit-bearing text node were found, so the check cannot pass vacuously

AC-003-6 (REQ-003-6)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then in every table every header cell is rendered in the `label` style: IBM Plex Mono, 12px, line height 16px, weight 500, letter-spacing 0.96px (0.08em), with uppercase text transform
And its text colour is the resolved `--ink`

AC-003-7 (REQ-003-7)
Given each fixture post, whose metrics table's Markdown marks the first and last columns left-aligned and the two middle (numeric) columns right-aligned
When the visitor opens it
Then the header and body cells of the two middle columns are right-aligned, and those of the first and last columns are left-aligned

AC-003-8 (REQ-003-8)
Given each fixture post at a 320px-wide and at a 375px-wide viewport
When the visitor opens it
Then the document is not horizontally scrollable (the root element's scroll width does not exceed its client width)
And no table's right edge passes the paragraphs' right edge
And in every table every cell's full text is visible: no cell clips or hides its content, and the bounding box of each cell's text (a range over its contents) lies inside the cell's bounds horizontally (left and right) and vertically (top and bottom), within 1px

AC-003-9 (REQ-003-9)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then no text colour, border colour or background colour of any table or of any element inside it equals the resolved `--signal`, with one exception: the text colour and the underline (text-decoration) colour of a link (`a`) inside a cell, and of the elements inside that link, which follow the running-text link style
And no link inside a cell has a `signal` background or border

AC-003-11 (REQ-003-8)
Given each fixture post at a 320px-wide and at a 375px-wide viewport
When the visitor opens it
Then the post contains the wide table: one header row and one body row of ten columns each, with a number in `code` in every header and body cell except the first column (the check fails if no ten-column table is found)
And the document is not horizontally scrollable (the root element's scroll width does not exceed its client width)
And the wide table's right edge does not pass the paragraphs' right edge, and its own scroll width does not exceed its client width
And every cell of the wide table shows its full text, inside the cell's bounds horizontally and vertically (within 1px)

AC-003-12 (REQ-003-11)
Given each fixture post in the `paper` theme and in the `ink` theme
When the visitor opens it
Then the links table holds exactly one link inside a body cell ("el blog" to `/blog/` in Spanish, "the blog" to `/en/blog/` in English; the check fails if there is none)
And that cell's whole text, whitespace collapsed and trimmed, is "Más en el blog" in Spanish and "More on the blog" in English, so the cell holds text besides the link and the link does not fill the cell alone
And the post holds a reference link: the first link inside a paragraph (`p`) of the post body that has no table among its ancestors ("el blog" / "the blog" in "Lee el blog." / "Read the blog."); the check asserts that this reference link exists and is not the table link before comparing, and fails otherwise
And the table link's text colour is the resolved `--signal`, its text decoration is a solid underline 1px thick with a 3px underline offset, and its font family, size, line height and weight equal those of the reference link
And the table link has a transparent background and no border

AC-003-13 (REQ-003-12)
Given each fixture post at a 1280px-wide viewport in the `paper` theme
When the visitor opens it
Then the metrics table's header row holds an inline code element whose text is `2026`, and its body holds at least one inline code element whose text is `2026` (the check fails if either is missing)
And the rendered width (bounding box) of that header code element equals the rendered width of the first such body code element, within 0.5px (at the header's 0.08em label spacing the four digits would be about 3.84px wider)
And both code elements have a computed letter-spacing of `normal`
This criterion is checked in `paper` only: width does not depend on the theme, because the two themes differ only in colour custom properties (`design-system/tokens.css`: the `paper`, `ink` and dark-scheme blocks declare colours only), and the type values are the same in both.

REQ-003-10 has no criterion in this section: it is verified by an existing F-002 criterion whose test F-003 extends. The retired criterion ID, the trace and the full specification of the test extension are in DECISION-1 (Assumptions) and task T6.

## Assumptions

- ASSUMPTION-1 (what is a "number", and how it gets the `code` style): a number is any run of digits in a table cell, whether the cell is fully numeric or the digits sit inside text ("Registro de despliegues de 2026"). The author marks each number as inline code in Markdown (`` `2026` ``). F-002 already styles every inline code element in post bodies (`.prose :not(pre) > code`, which matches `td > code`) in the `code` type with no background, border, padding or radius (F-002 DECISION-16), so the table keeps "no boxes or shading" and T4 may need no new CSS. AC-003-5 makes the build fail if any digit in any published table escapes this, so "every number" is enforced without a plugin. Rejected: CSS-only `font-variant-numeric: tabular-nums` (keeps the serif, not the `code` style the design system names); setting whole body cells in mono (puts text in `code` style, against Newsreader for reading); automatic detection with a Markdown plugin (the plugin list lives in `astro.config.mjs`, a T2 trigger). Also rejected: making F-002's existing fence plugin (`unlabelledFencePlugin` in `src/lib/code.ts`, already registered in `astro.config.mjs`) rewrite tables too. That would change the Markdown pipeline while avoiding the trigger file, which goes against the trigger's purpose. Reversible: a later T2 feature can add automatic detection, and the author-marked spans keep working. Confirmed by the owner on 2026-12-11 (DECISION-2).
- ASSUMPTION-2 (wide tables on narrow screens): cell content wraps inside the column (long tokens may break) instead of scrolling horizontally or breaking out. F-002 already sets `overflow-wrap: anywhere` on `main`, so long tokens can break and cells can shrink; the table needs full column width and must not stop wrapping (no `white-space: nowrap`, no fixed minimum widths). A scroll container needs a wrapper element around the table (a Markdown plugin, so `astro.config.mjs`, T2) and a keyboard-focusable region. Restyling the `table` itself as a scroll box drops table semantics in some browsers. The design system allows breaking out only "on purpose", and it does not help below the column width. Reversible: a later feature can add a scroll wrapper. Confirmed by the owner on 2026-12-11 (DECISION-3). The 2026-12-11 review showed that wrapping alone is not enough for a wide table at 320px, because the horizontal cell padding can fill the whole column; ASSUMPTION-12 covers that.
- ASSUMPTION-3 (header row): header cells use the `label` type values from `design-system/tokens.css` (`.label`: mono 12px/16px, 500, 0.08em), uppercase as in F-002's `base.css`, in `ink` rather than `ink-muted`, because headers carry meaning and are not metadata (F-002's code-block captions use `ink-muted`, but they are labels for a block, not data). A Markdown `th` cannot take the `.label` class, so the implementer restates the `.label` values for table header cells with a "keep in sync with `.label`" comment. This follows F-002's precedent for `##` headings and inline code (ASSUMPTION-26/DECISION-14, ASSUMPTION-27/DECISION-16). The rule under the header is the same `hairline` in `rule` as between body rows: the design system calls `rule` decorative, and the header's meaning is carried by the `label` type, not by the line.
- ASSUMPTION-4 (rules): every row, including the header and the last body row, has a bottom `hairline` rule in `rule`. There is no top rule above the header, no vertical rules and no outer frame. The closing rule under the last row separates the table from what follows, as in technical-book tables. This matches F-002's post lists (`border-bottom: var(--hairline) solid var(--rule)` per item).
- ASSUMPTION-5 (cell spacing and alignment): cells are padded only with spacing tokens (implementer's choice among `space-1`..`space-4`). The first column has no left padding and the last column no right padding, so the text lines up with the paragraphs' edges (AC-003-1). The table's bottom margin is `space-4`, as F-002 gives paragraphs and figures. Column alignment follows the GFM alignment the author writes (`:--`, `--:`); numeric columns are right-aligned in the fixture so digits align by place value. Columns with no author alignment start-align. Note for the implementer: a blanket `text-align` on cells can override the alignment the Markdown output carries, which would break AC-003-7.
- ASSUMPTION-6 (fixture): the table is added to the existing translated pair `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md`, not to new posts, so AC-001-3's exact post lists stay valid. It is appended at the end of each file, after the third (no-language) code block, so nothing F-002's tests locate moves: the first paragraph with its `astro.config.mjs` inline code (AC-002-21), the first running-text link (AC-002-15), the three code blocks in order (AC-002-14, AC-002-20) and the section heading (AC-002-1). This adds to the fixtures without replacing their copy, so F-002 DECISION-13's "coordinated test edits" do not apply. One language per piece, so each post gets its own-language table. The appended Markdown is exactly as below. The two middle headers were "Antes"/"Después" and "Before"/"After" until rework round 2, which changed them to the years `2025` and `2026` (ASSUMPTION-14); nothing else in this table changed:

  Spanish (`hola-mundo.md`):

  ```markdown
  | Métrica                   | `2025` | `2026` | Fuente                            |
  | :------------------------ | -----: | -----: | :-------------------------------- |
  | Tiempo de entrega en días |    `9` |    `4` | Registro de despliegues de `2026` |
  | Despliegues por semana    |    `3` |   `12` | Registro de despliegues de `2026` |
  ```

  English (`hello-world.md`):

  ```markdown
  | Metric            | `2025` | `2026` | Source                |
  | :---------------- | -----: | -----: | :-------------------- |
  | Lead time in days |    `9` |    `4` | Deploy log for `2026` |
  | Deploys per week  |    `3` |   `12` | Deploy log for `2026` |
  ```

- ASSUMPTION-7 (404 visited links, which links and how): "its links" means the links AC-002-15 runs its visited check on for posts, which are running-text links, applied to the not-found page. Those are the two links in its paragraph (`data-testid="running-text"`): "Inicio" to `/` and "Home" to `/en/`. The header navigation links are not included, because AC-002-15 does not run the visited check on navigation links on posts either ("like the ones on posts"). The method is AC-002-15's: a persistent-profile browser that records history (`Site.freshVisitorWithHistory`), a pixel capture before and after a real click, and a reopen of the page. The only differences are that both links are checked, not just the first, and that each theme and link gets its own fresh profile, so every "before" capture is of an unvisited link. Reopening the missing route returns the not-found page again (status 404), which the existing driver method accepts. Per DECISION-1 this check lives in the AC-002-15 test, not in a new F-003 criterion.
- ASSUMPTION-8 (body cell type size): non-code body cell text keeps the post's `body` type (19px/30px, 400), which it inherits from `<body class="body">`. The design system names no smaller type for tables (`small` is for captions and footnotes). Reversible if the owner prefers `small` in tables.
- ASSUMPTION-9 (not-found links stay running text): F-002 classified the not-found paragraph links as running text (`.prose`, `data-testid="running-text"`), and AC-002-15 and AC-002-17 encode that. F-003 keeps that classification and does not change their look (Out of scope). See the Log for the signal-budget finding.
- DECISION-1 (was the open question on AC-003-10 and red-first; owner, 2026-12-11): option A. The not-found visited check is added to the existing AC-002-15 test (both links, both themes, same method, exactly two links), AC-003-10 is dropped, and REQ-003-10 traces to AC-002-15. F-002's feature doc is not edited; the AC-002-15 test extension is the one sanctioned edit to `tests/acceptance/F-002-design-system.spec.ts`. Rejected alternatives:
  - (B) Keep AC-003-10 and accept a red-first failure via an owner override or a change to the protected harness.
  - (C) Restyle the not-found links within F-003 to fix the signal-budget finding, which expands scope and needs AC-002-15 and AC-002-17 changed.

  AC-003-10 is retired: the ID is not reused, and AC-003-1 to AC-003-9 keep their numbers. Criteria added later start at AC-003-11. It is not listed under "Acceptance criteria" because the harness treats every ID in that section as a declared criterion that needs a test.

  Trace: REQ-003-10 → AC-002-15 (extension of the existing test). F-002's feature doc is not edited, because AC-002-15's text already names the links in the not-found page's paragraph. This is the one sanctioned edit to F-002's test file, approved by the owner on 2026-12-11. The test-author adds to the AC-002-15 test in `tests/acceptance/F-002-design-system.spec.ts`, without changing its existing post checks:

  - Page: the not-found page, reached through a missing route (`/esta-pagina-no-existe/`).
  - Links: both links in its running-text paragraph (`data-testid="running-text"`), "Inicio" to `/` and "Home" to `/en/`. The test first asserts that the paragraph holds exactly two links and fails on any other count, so it cannot pass vacuously.
  - Themes: both `paper` and `ink`, set as the F-002 tests set them (no stored choice; system colour scheme emulated light for `paper`, dark for `ink`).
  - Method: the same as AC-002-15 uses for posts. For each theme and each link, a fresh browser profile that records history (`Site.freshVisitorWithHistory`); open the page with fonts loaded and the pointer away from every element, capture that link's pixels, follow it with a real click, wait for the destination, reopen the not-found page and capture the same link's pixels again. The two captures must be identical.
  - Through the DSL only: generalise the first-link visited verb to take a link index (the driver's `visitedLinkLooksUnvisited` already does) rather than adding a raw selector.

- DECISION-2 (owner, 2026-12-11): ASSUMPTION-1 is confirmed. Authors wrap every number in a table in backticks, years included, in header and body cells alike. AC-003-5 is what enforces it on every published post.
- DECISION-3 (owner, 2026-12-11): ASSUMPTION-2 is confirmed. Cells wrap, and long values may split across lines on narrow screens. No scroll container and no break-out.
- ASSUMPTION-10 (links inside table cells; **pending owner confirmation**, see the Log of 2026-12-11, rework round 2). Revised in rework round 2. The second review asked whether a link that fills its whole cell qualifies for the running-text exemption. The owner has not chosen between two readings: (a) the link sits inside a short phrase in the cell, so it is running text without doubt; or (b) a lone link in a cell counts as running text by ruling. The doc adopts **(a)**, the conservative and reversible option: the links-table fixture now reads "Más en el blog" / "More on the blog", with only "el blog" / "the blog" linked (ASSUMPTION-14). REQ-003-11 and AC-003-12 cover only a link inside a phrase. A link that fills its cell alone is left undefined, and no fixture or criterion relies on it. If the owner picks (b), the fixture can go back to the bare link, and REQ-003-11 and AC-003-12 drop the phrase clause; nothing else changes. The rest of this assumption, as written in round 1, still holds for a link inside a phrase: a Markdown link inside a table cell is a running-text link. It keeps the running-text link style F-002 gives `.prose a` (`signal`, underlined 1px with a 3px offset, hover `ink`, visited the same as unvisited), and like links in paragraphs it does not count toward the `signal` budget (README, Links and focus: "a link counts toward the one-red-thing budget only when it stands alone (a call to action)"). A link in a cell sits among the table's data, so it does not stand alone. F-002's AC-002-17 check already exempts every `a` inside `data-testid="running-text"`, the post body container, which includes tables. AC-003-9 therefore leaves out the text and underline colour of links in cells, and AC-003-12 checks their style. Why this is the conservative choice: it needs no new CSS, and it keeps one link style across the post body. It is reversible: if the owner decides that links in tables should look like navigation links (`label` in `ink-muted`), only the table stylesheet, AC-003-9 and AC-003-12 change. Rejected: restyling cell links without an owner decision, which would add a third link style that the design system does not define.
- ASSUMPTION-11 (rework fixture: wide table and links table): two more tables are appended to the same two posts, after the metrics table of ASSUMPTION-6 and in this order, each separated from the one before by a blank line. Nothing that the F-001, F-002 or earlier F-003 tests locate moves. The first paragraph, the first running-text link ("Lee el blog." / "Read the blog."), the three code blocks, the section heading and the metrics table, which is the first table, all keep their places. No post is added, so the exact post lists that F-001 checks stay valid. Formatting tools may re-pad the columns. The cell contents and the alignment row are what is fixed. Exactly:

  Spanish (`hola-mundo.md`), after the metrics table:

  ```markdown
  | Semana      | `1` | `2` | `3` | `4` | `5` | `6` | `7` |  `8` |  `9` |
  | :---------- | --: | --: | --: | --: | --: | --: | --: | ---: | ---: |
  | Despliegues | `3` | `5` | `4` | `6` | `8` | `7` | `9` | `12` | `11` |

  | Tema     | Dónde leer más           |
  | :------- | :----------------------- |
  | Entrega  | Más en [el blog](/blog/) |
  | Métricas | Este artículo            |
  ```

  English (`hello-world.md`), after the metrics table:

  ```markdown
  | Week    | `1` | `2` | `3` | `4` | `5` | `6` | `7` |  `8` |  `9` |
  | :------ | --: | --: | --: | --: | --: | --: | --: | ---: | ---: |
  | Deploys | `3` | `5` | `4` | `6` | `8` | `7` | `9` | `12` | `11` |

  | Topic    | Where to read more            |
  | :------- | :---------------------------- |
  | Delivery | More on [the blog](/en/blog/) |
  | Metrics  | This post                     |
  ```

  The linked cells read "Más en el blog" / "More on the blog" since rework round 2. In round 1 they held only the bare link (ASSUMPTION-10, ASSUMPTION-14). The wide table is unchanged.

  Why this shape:
  - The **wide table** has ten narrow columns. It reproduces the review's 320px case (finding 1): at the current padding, 9 column gaps × 32px = 288px, the whole column at 320px. It is also the fixture's header with numbers (finding 3). Its header numbers are backtick-marked, so the fixture is valid (DECISION-2). The test-author proves that AC-003-5 catches an unmarked header number with a temporary local edit, which is never committed (task T7).
  - The **links table** has no digits and holds the one linked cell (finding 4). It exercises a table with no digits inside the scan (finding 2). However, a post whose tables are all text-only cannot be added without changing F-001's exact post lists, so finding 2's per-post case cannot be shown by the fixture itself. Instead, the AC-003-5 test must be written so that it requires digits only across the whole scan (task T7). Its body text deliberately differs from the metrics table's ("Registro de despliegues de" / "Deploy log for"), so the texts AC-003-4 names stay unique.
  - The links table's link points to the blog index, as the paragraph link does, so no new route or destination is introduced. It is the second running-text link in the post body, so AC-002-15's first-link check is unaffected. F-002's checks over all running-text links (style, hover) now include it, which is consistent with ASSUMPTION-10.

- ASSUMPTION-12 (narrow-screen cell padding): below the existing 640px layout breakpoint (the `max-width: 639.98px` / `min-width: 640px` pair already used in `base.css` and `layout.css`), horizontal cell padding drops to a smaller spacing token. The implementer picks `space-1` or `space-2`, nothing else. Vertical padding and the zero first/last insets stay unchanged. With `space-2` on each side, the ten-column table spends 9 × 16px = 144px of a 288px column on padding, which leaves room for one mono character per column even before wrapping. Tokens only: no new token, no `calc()` with raw pixels, no fixed widths and no `white-space: nowrap`. The wider-screen padding is unchanged, so AC-003-1 holds as before. Reversible: one media query in the table stylesheet. Rejected: scaling padding with the column count (CSS cannot see the column count without a wrapper or plugin, which is out of scope).
- ASSUMPTION-13 (what "the full `code` type style" means in AC-003-5; revised in rework round 2): `.code` in `design-system/tokens.css` declares family, size, line height and weight (IBM Plex Mono, 15px, 24px, 400). It declares no letter-spacing, so code keeps the initial value, `normal`. Round 1 left letter-spacing unchecked, and code in header cells inherited the header's `label` spacing (0.08em, 0.96px at 12px). The second review showed that this breaks digit alignment: at 15px a multi-digit value in a header is 0.96px per character wider than the same value in the body of the column. The single-digit headers of the wide table hid this. Since round 2, AC-003-5 also requires a computed letter-spacing of `normal` on every digit-bearing text node's element, in header and body cells alike. AC-003-13 compares the rendered width of the same multi-digit value (`2026`) in a header and a body cell. The fix resets letter-spacing on code inside header cells to the keyword `normal`, with no raw length and no new token. The header cell itself keeps the `label` spacing, so AC-003-6 is unchanged. The uppercase transform is still inherited and does not affect digits, so it is not checked. Reversible: one declaration in the table stylesheet.
- ASSUMPTION-14 (rework round 2 fixture changes): two cell edits in each fixture post, and nothing else moves.
  - The metrics table's two middle headers become the years `` `2025` `` and `` `2026` ``, replacing "Antes"/"Después" and "Before"/"After". This puts a multi-digit, backtick-marked number in a header cell, with the same value (`2026`) already in the body ("Registro de despliegues de `2026`" / "Deploy log for `2026`"). AC-003-13 needs that pair. Four digits make the old spacing error large (about 3.84px), and the 1280px comparison stays far from wrapping. The metrics table was chosen over the wide table so that the 320px fit of the ten-column table (AC-003-11, ASSUMPTION-12) is not strained by wider headers.
  - The links table's linked cell becomes "Más en [el blog](/blog/)" / "More on [the blog](/en/blog/)" (ASSUMPTION-10, option (a)). The hrefs and the link texts are unchanged.

  Effect on earlier criteria, checked against the exact Markdown in ASSUMPTION-6 and ASSUMPTION-11:
  - AC-003-3: the body numbers (`9`, `4`, `3`, `12`, `2026`) are unchanged.
  - AC-003-4: the non-code body texts are unchanged. "Más en" / "More on" sit in the links table, not the metrics table, and do not collide with the texts it names.
  - AC-003-5: every new digit is backtick-marked (DECISION-2).
  - AC-003-6: header cells keep the `label` style. The code inside them is not a header-cell style.
  - AC-003-7: the alignment row is unchanged (`-----:` on both middle columns, left on the first and last).
  - AC-003-1, 2, 8, 9 and 11: the table count, the column counts and the ten-column table are unchanged.
  - AC-003-12: the expected link text and href are unchanged; it gains the cell-text clause.
  - No test locates the old header words (checked: no match for them under `tests/`).
  - The first paragraph and its link, the code blocks and the section heading do not move, so the F-001 and F-002 checks are unaffected.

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

Rework round 1 (Codex review of 2026-12-11, `reports/review/F-003.md`). Test-author tasks first (phase `tests`), then implementer tasks (phase `implementing`). New tests must fail before the implementer's fixture lands: each asserts that the table or link it needs exists rather than passing on an empty set.

- [x] T7 (test-author): rewrite the AC-003-5 test and its driver query (findings 2 and 3). Check every digit-bearing text node in header and body cells of every table on every published post against the full `code` style (family, size, line height and weight; ASSUMPTION-13), not the family alone. Require at least one table and at least one digit across the whole scan, never per post or per table. Before committing, show locally that the test goes red when one header number in the wide table is left unmarked (for example `8` instead of `` `8` ``), and when a post's only table has no digits it still passes. Do not commit those edits, and record the result in the Log (covers AC-003-5)
- [x] T8 (test-author): AC-003-8 adds vertical clipping. The bounding box of each cell's text range must lie inside the cell's bounds top and bottom as well as left and right, within 1px (finding 5), and the check runs over every table in the post, not only the first. Add the AC-003-11 test for the wide table at 320px and 375px: find the ten-column table (fail if absent), no page-level horizontal scroll, the table inside the paragraphs' right edge and not wider than itself, every cell's full text inside its bounds (finding 1) (covers AC-003-8, AC-003-11)
- [x] T9 (test-author): AC-003-9 runs over every table and leaves out only the text and text-decoration colour of `a` elements inside cells and their descendants. Backgrounds and borders of those links are still checked. Add the AC-003-12 test: exactly one link in the links table's body cells, with the expected text and destination (fail if none); in both themes, colour equal to the resolved `--signal`, solid underline, 1px thickness, 3px underline offset, font family, size, line height and weight equal to the post's first running-text link, transparent background and no border (finding 4) (covers AC-003-9, AC-003-12)
- [x] T10 (test-author): extend the AC-003-1, AC-003-2 and AC-003-6 tests from the first table to every table in each fixture post. AC-003-3, AC-003-4 and AC-003-7 stay on the metrics table, the first table. Use DSL verbs only, and locate tables by structure (first table, the ten-column table, the table holding a link), not by raw selectors in specs. Regenerate the behavior index (covers AC-003-1, AC-003-2, AC-003-6)
- [x] T11 (implementer): append the wide table and the links table to `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md` exactly as in ASSUMPTION-11, after the metrics table, one blank line between tables. Confirm in the build that each renders as a separate `table` with the author's alignment, and that the earlier content is unchanged (covers AC-003-5, AC-003-11, AC-003-12 as their fixture)
- [x] T12 (implementer): reduce horizontal cell padding on narrow screens as in ASSUMPTION-12: below the existing 640px breakpoint, horizontal padding goes to `space-1` or `space-2`; first and last column insets stay at 0; tokens only, with no fixed widths and no `nowrap`. Check that the wide table fits at 320px and 375px in both themes and that F-002's 375px no-scroll check still passes (covers AC-003-8, AC-003-11)
- [x] T13 (implementer): link in a cell. Confirm that F-002's `.prose a` style reaches the link in the links table unchanged in both themes, so the table stylesheet does not override its colour, decoration or font. Add CSS only if a check fails, and never restyle the link away from the running-text style (ASSUMPTION-10) (covers AC-003-9, AC-003-12)

Rework round 2 (second Codex review, `reports/review/F-003.md`, fix round approved by the owner on 2026-12-11). Test-author tasks first (phase `tests`), then implementer tasks (phase `implementing`). Every new or changed test must assert that the elements it needs exist, and must go red on the current tree for the reason stated, before the implementer's changes land.

- [x] T14 (test-author): letter-spacing in header code (finding 1). Add the letter-spacing clause to the AC-003-5 test and its driver query: a computed `letter-spacing` of `normal` on the element of every digit-bearing text node, in header and body cells. Add the AC-003-13 test at 1280px in `paper`. Find the metrics table's header code element with text `2026` and the first body code element with text `2026`, and fail if either is missing. Compare their bounding-box widths within 0.5px, and check that both have a computed letter-spacing of `normal`. Expected on the current tree: AC-003-5 red, because the wide table's header digits inherit 0.96px; AC-003-13 red, because the metrics header has no `2026` yet. DSL verbs only; locate the metrics table as the first table (covers AC-003-5, AC-003-13)
- [x] T15 (test-author): row groups in AC-003-2 (finding 2). The background check also covers `thead` and `tbody`. For the table, its row groups, its rows and its cells, it checks a transparent background colour and a background image of `none`, in both themes. Fail if a table has no `thead` or no `tbody`. The current tree is expected to pass this extension, so prove it locally on a throwaway scratchpad copy, as in T7: a `tbody` given a background colour, and separately a background image, must make the test fail. Do not commit that edit; record the result in the Log (covers AC-003-2)
- [x] T16 (test-author): AC-003-12 reference link and link in a phrase (finding 3, ASSUMPTION-10). The reference link is the first link inside a `p` of the post body that has no `table` ancestor. Assert that it exists, has the expected text ("el blog" / "the blog") and is not the table link, then compare typography. Add the cell-text clause: the linked cell's collapsed, trimmed text is "Más en el blog" / "More on the blog". Expected on the current tree: red on the cell text, because the cell holds only the link. Regenerate the behavior index after T14 to T16 (covers AC-003-12)
- [x] T17 (implementer): fixture edits exactly as in ASSUMPTION-14, in `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md`. In the metrics table, the two middle headers become `` `2025` `` and `` `2026` ``, with the alignment row kept as `-----:` on both middle columns. In the links table, the linked cell becomes `Más en [el blog](/blog/)` / `More on [the blog](/en/blog/)`. Change nothing else. Confirm in the build that three tables per post still render with the author's alignment (covers AC-003-12, AC-003-13 as their fixture; AC-003-3, 4, 5 and 7 stay green)
- [x] T18 (implementer): letter-spacing reset on code in header cells, in `src/styles/table.css`. Code inside `th` gets `letter-spacing: normal`: the keyword only, with no raw length, no `calc()` and no new token. Add a comment noting that `.code` declares no letter-spacing. The `th` itself keeps the restated `.label` 0.08em, so AC-003-6 stays green. Run `pnpm verify:quick` and `pnpm build && pnpm acceptance`; all F-001, F-002 and F-003 criteria must pass (covers AC-003-5, AC-003-13)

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
- 2026-12-11: **Codex review, verdict "approve with changes"** (`reports/review/F-003.md`). The doc is reopened for rework round 1: `status: in-progress`, `phase: tests` (back from `review`). The intent quote is unchanged. The AC IDs are stable: AC-003-10 stays retired, and new criteria start at AC-003-11. How each finding is addressed:
  - Finding 1 [medium], wide tables at 320px. The horizontal padding of a ten-column table fills the 288px column. New AC-003-11 (REQ-003-8) is pinned to a new ten-column fixture table. New ASSUMPTION-12 plus task T12 reduce horizontal padding below 640px, tokens only. AC-003-8 now covers every table.
  - Finding 2 [medium], AC-003-5 required digits in every post that has a table. AC-003-5 is clarified: every digit found must be in `code` style, a post or table without digits passes, and at least one table and one digit are required across the whole scan (T7). The fixture cannot show the per-post case without a new post, which would break F-001's exact post lists (ASSUMPTION-11). The test's structure covers it, and T7 proves it with a local edit.
  - Finding 3 [medium], AC-003-5 checked the family only. It now requires the full `code` style (family, size, line height and weight) for digit-bearing text in header and body cells (ASSUMPTION-13). The wide table puts marked numbers in header cells, and T7 shows the check fails when one is left unmarked.
  - Finding 4 [medium], links in cells. New ASSUMPTION-10, REQ-003-9 adjusted, new REQ-003-11 and AC-003-12, AC-003-9 adjusted. The fixture gains a links table with one linked cell (ASSUMPTION-11).
  - Finding 5 [low], AC-003-8 horizontal clipping only. AC-003-8 now also requires the text's top and bottom inside the cell's bounds (T8).
- 2026-12-11: **owner decisions.** DECISION-2 confirms ASSUMPTION-1: authors backtick every number in tables, years included. DECISION-3 confirms ASSUMPTION-2: cells wrap, and long values may split on narrow screens. These answer the two "Assumptions the person should confirm" in the review.
- 2026-12-11: **for owner confirmation, not an open question: ASSUMPTION-10.** Links inside table cells are treated as running text. They keep the `signal`, underlined running-text style and are exempt from the `signal` budget, as links in paragraphs are. The doc proceeds on this conservative, no-new-CSS reading, and AC-003-9 and AC-003-12 encode it. If the owner prefers another treatment (for example `label` in `ink-muted`, as navigation links are), only the table stylesheet, AC-003-9 and AC-003-12 change. A wording proposal for `design-system/README.md` (owner-only): state in Links and focus whether a link inside a table cell counts as running text.
- 2026-12-11: **observation for the owner (ASSUMPTION-13), no change.** Inline code inside a header cell inherits the header's `label` letter-spacing (0.08em) and uppercase transform. `.code` declares no letter-spacing, so AC-003-5 does not check it. Digits still align because the spacing is uniform. If the owner wants header numbers spaced exactly like `.code`, the fix is a one-line reset in the table stylesheet plus a letter-spacing clause in AC-003-5.
- 2026-12-11: test-author, rework round 1 (T7-T10). Tests rewritten in `tests/acceptance/F-003-markdown-tables.spec.ts`; DSL and driver extended (see below). The tests do not depend on a post having a table or a digit: AC-003-5 only requires at least one table and one digit across the whole scan; the other table tests require the three fixture tables per post, the ten-column table (AC-003-11) and exactly one link in table cells (AC-003-12), so they fail on an empty set.
  - **Local proofs for AC-003-5** (T7), done on a throwaway copy of the repository in the scratchpad because the phase hook forbids touching `src/` during `tests`; the real tree was never edited, and `git status` shows no change under `src/`. Results: (a) a post whose only table has no digits (a text-only table appended to `segundo-articulo.md`) passes, alongside the metrics table on `hola-mundo`; (b) a table with header cell `2` left unmarked (and its neighbour `` `1` `` marked) fails: header cell "2": size expected 15px, received 12px (it is already IBM Plex Mono through `label`, so the family check alone would have passed it); (c) an unmarked body number fails on the family (Newsreader); (d) all numbers marked passes.
  - **Dry run of the T11 fixture** on the same kind of copy (ASSUMPTION-11 tables appended, no CSS change): AC-003-1, 2, 3, 4, 5, 6, 7, 9 and 12 pass; AC-003-8 and AC-003-11 fail only on page-level horizontal scroll at 320px, the case T12 (cell padding) fixes. So the new tests can go green and fail for the stated reasons.
  - Against the real tree (fixture tables not yet added): AC-003-3, 4, 5 and 7 green (metrics table, unchanged meaning); AC-003-1, 2, 6, 8, 9, 11 and 12 red because the post has one table, not three, and no ten-column table or table link.
- 2026-12-11: implementer, rework round 1 (T11-T13). T11: appended the wide and links tables exactly as in ASSUMPTION-11 to both posts; the build renders three separate `table` elements per post, with the author's inline `text-align` on cells; earlier content untouched. T12: `src/styles/table.css` gains a `max-width: 639.98px` block with `padding-inline: var(--space-1)` and the first/last insets restated at 0 (no nowrap, no fixed widths); AC-003-8 and AC-003-11 pass at 320px and 375px and F-002's 375px check (AC-002-4) still passes. T13: no CSS needed; `.prose a` reaches the cell link unchanged (AC-003-9 and AC-003-12 pass in both themes). `pnpm verify:quick` green; `pnpm build && pnpm acceptance`: 38 of 38 pass (AC-002-5 passed first time). Not committed.
- 2026-12-11: **second Codex review, verdict "approve with changes"** (`reports/review/F-003.md`). The owner approved a fix round the same day. The doc is reopened for rework round 2: `status: in-progress`, `phase: tests` (back from `review`). The intent quote is unchanged. The AC IDs are stable: AC-003-10 stays retired, and the one new criterion is AC-003-13. How each finding is addressed:
  - Finding 1 [medium], header numbers inherit the label's 0.08em letter-spacing, so a multi-digit value is wider in the header than in the body. New REQ-003-12 and AC-003-13 compare the width of `2026` in the metrics header and body at 1280px. This is checked in `paper` only, because width does not depend on the theme: the themes differ only in colours. AC-003-5 gains a letter-spacing `normal` clause. ASSUMPTION-13 is revised, and the earlier "no change" observation about it is superseded. Fixture: the metrics table's middle headers become `2025` / `2026` (ASSUMPTION-14). The expected values of AC-003-3, 4, 5 and 7 were checked and need no change. Tasks: T14 (test-author), T17 and T18 (implementer).
  - Finding 2 [medium], AC-003-2 would pass with a shaded `thead` or `tbody`. AC-003-2 now requires row groups to have a transparent background and no background image, in both themes, and fails if a row group is missing. Task: T15, with a local proof because the current tree is expected to pass.
  - Finding 3 [low], the AC-003-12 reference link could fall back to the table link itself. The reference is now the first link in a paragraph outside any table, and the test asserts that it exists and is distinct before comparing. Task: T16.
- 2026-12-11: **for owner confirmation, not an open question: ASSUMPTION-10, option (a).** The review asked whether a link that fills its cell qualifies for the running-text exemption from the `signal` budget. The owner has not chosen between (a) a link inside a short phrase in the cell, which is running text without doubt, and (b) a lone link in a cell counting as running text by ruling. The doc adopts (a), the conservative and reversible option. The fixture's linked cell now reads "Más en el blog" / "More on the blog", with only "el blog" / "the blog" linked and the hrefs `/blog/` and `/en/blog/` kept. REQ-003-11 and AC-003-12 are narrowed to match. The alternative is (b): if the owner rules that way, the fixture can return to a bare link and the phrase clause is dropped from REQ-003-11 and AC-003-12. The README wording proposal from round 1 stands (owner-only): state in Links and focus whether a link inside a table cell counts as running text, and whether it must sit inside a phrase.
- 2026-12-11: test-author, rework round 2 (T14-T16). `tests/acceptance/F-003-markdown-tables.spec.ts`, the DSL (`dsl/site.ts`) and the driver (`driver/browser.ts`) extended; nothing under `src/` touched. AC-003-5 gains the letter-spacing `normal` clause; AC-003-13 is new (paper, 1280px, metrics table `2026` in header and body, width within 0.5px, both `normal`, fails if either code element is missing); AC-003-2 also checks `thead` and `tbody` (exactly one of each per table, transparent, no background image, no shadow, 0 radius); AC-003-12 compares against the first link in a `p` with no table ancestor (asserted to exist and not to be the table link) and checks the cell text "Más en el blog" / "More on the blog".
  - **Against the real tree:** red as expected: AC-003-5 (header digits: letter-spacing expected `normal`, received `0.96px`), AC-003-12 (cell text: expected "Más en el blog", received "el blog"), AC-003-13 (no `2026` code element in the metrics header). AC-003-2 stays green. All the other tests are green (36 of 39).
  - **Dry run of T17 + T18** on a throwaway copy in the scratchpad (fixture header and cell edits as in ASSUMPTION-14, plus `th code { letter-spacing: normal }`): 39 of 39 pass, so the new and changed tests turn green and fail only for the stated reasons.
  - **Local proof for AC-003-2** (T15), same copy with T17+T18 applied: a `tbody` with a background colour makes AC-003-2 fail ("table 0: tbody background", expected transparent, received `rgb(238, 238, 238)`); a `tbody` with a background image makes it fail ("tbody background image", expected `none`); each time it is the only failing test. Both edits were removed from the copy and never touched the real tree.
- 2026-12-11: implementer, rework round 2 (T17-T18). Fixture edits as in ASSUMPTION-14 in `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md` (metrics headers `2025`/`2026`, links cell "Más en [el blog](/blog/)" / "More on [the blog](/en/blog/)"; Prettier re-padded the table columns, no content change). `src/styles/table.css`: `.prose th code { letter-spacing: normal; }` with a comment (ASSUMPTION-13); the `th` keeps 0.08em. `pnpm verify:quick` passes; `pnpm build && pnpm acceptance`: 39 of 39 pass, including AC-003-5, 12 and 13. Not committed.
