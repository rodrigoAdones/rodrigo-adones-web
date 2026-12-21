---
id: F-010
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

> "Redesign the home page of my Astro site (rodrigoadones.com) to match the layout below. Keep the existing design system tokens, fonts, RA-01 tag, kicker style, light/dark toggle and the caution stripe at the foot; this is a layout and content change, not a new visual system. Do not change other pages."

The layout Rodrigo gave with it (top to bottom, max-width ~1240px, centred), as relayed by the coordinator:

> 1. Header: RA-01 navy tag + "Rodrigo Adones" left. Nav right in mono uppercase: Inicio, Blog, Sobre mí, Trabaja conmigo, English, then the Claro/Oscuro toggle. Add "Trabaja conmigo" to the menu. Bottom border in rule colour.
> 2. Hero: red kicker "Engineering · Plataforma · Delivery", H1 "Convierto la velocidad de la IA en delivery de equipo" (Chakra Petch, ~40px, max ~24ch), intro ~20px: "Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código."
> 3. Two columns (one column on mobile): Left ~2/3: H2 "Últimos ensayos", table-like list with ink header bar (Nº | Ensayo | Fecha, mono uppercase on ink). Each row: 3-digit number (001), essay title as underlined Chakra Petch link, mono uppercase tag line under it (e.g. "Delivery · IA"), date in mono. Only the 2 most recent PUBLISHED posts of the page's language, newest first; never drafts; if only one, show one. Below: link "Ver todos los artículos →" to the blog. Right ~1/3: author spec sheet box, 1px ink border, ink header row ("Ficha técnica" left, "RA-01" right). Rows (label mono uppercase muted, value mono 14px): Rol: Engineering Manager · Arquitecto de software; Experiencia: Más de 15 años construyendo software; Sectores: Comercio · pagos · movilidad; Idiomas: ES · EN · PT; Base: Chile. No "Resultado" or metrics row.
> 4. "Trabaja conmigo" section, full width, top border: mono label "Servicios · 3 piezas", H2 "En qué puedo ayudar a tu equipo", 3 boxes in a row (wrap on mobile), 1px ink border, a numbered hairline circle (1,2,3) with duration on the right in mono, Chakra Petch H3 title, short paragraph:
>    - 1 · 2 semanas · Diagnóstico de delivery: "Descubro dónde se pierde el tiempo entre la idea y producción, con una línea base de métricas DORA. Te dejo 5 cuellos de botella priorizados y un plan de 90 días."
>    - 2 · 1 a 2 semanas · Revisión de arquitectura: "Reviso tu sistema contra lo que el negocio necesita antes de escalar, migrar o rehacer. Te dejo los riesgos priorizados, las decisiones clave como ADRs y un roadmap."
>    - 3 · Piloto de 4 semanas · Adopción de IA en equipos: "Hago que las herramientas de IA que ya pagas se noten en lo que el equipo entrega. Te dejo guías, la configuración en un repo piloto y métricas antes y después."
> 5. Footer, top border: RA-01 tag + name left; right, mono uppercase links LinkedIn ↗, GitHub ↗ (RSS deferred, see decisions). Then the caution stripe full width at the very bottom.
>
> Requirements: both themes, phone width (columns stack, nav wraps, touch targets ≥44px), accessible (real links/buttons, aria-pressed on theme toggle, contrast ≥4.5:1), English version consistent (translate the copy), build, then PR with screenshots light/dark/mobile; no merge or deploy.

Desired outcome: the Spanish and English home pages show the hero, a two-column band (the two latest essays as a numbered table and an author spec sheet), and a "work with me" services section with three pieces. Every page gets a "Trabaja conmigo" / "Work with me" navigation item pointing at that section and a footer with the unit tag and the name and LinkedIn and GitHub links. Tokens, fonts, unit tag, kicker tag, toggle and caution stripe stay as they are.

Tier: **T1**. It changes acceptance tests and needs more than one session, so it is not T0. It touches no T2 trigger: no new route (the "work with me" target is a fragment on the existing home routes), no content schema change (the essay number is derived, tags already exist), no routing, hosting or dependency change, no form, no personal data and nothing sent from the site. It can be reverted.

Out of scope:

- The bodies of every page other than home (about, blog index, posts, not-found pages). Only the shared header and footer change there (ASSUMPTION-1).
- A "Trabaja conmigo" page and the "Ver las tres ofertas →" link (DECISION-1).
- The RSS feed and its footer link (DECISION-2).
- Essay numbers anywhere other than the home list (blog index, post kicker, post spec sheet).
- The hero copy itself: kicker, headline and lede are already in place from F-009 (AC-009-1 to AC-009-3) and do not change.
- The home `description` meta and OG images.

## Behavior (EARS)

REQ-010-1: The site shall show in the navigation of every page, between "about" and the language switch, a "work with me" link (`Trabaja conmigo` in Spanish, `Work with me` in English) whose target is the services section of the home page of the page's language.

REQ-010-2: When a visitor opens the home page, the site shall show a services section whose fragment id is `trabaja-conmigo` in Spanish and `work-with-me` in English.

REQ-010-3: When a visitor opens the home page, the site shall show under a "latest essays" heading the published posts of the page's language, at most two, newest first, as a table with a number, a title link, a tag line and a date per row, followed by the link to the blog.

REQ-010-4: The site shall number each listed essay by its position among the published posts of its language in date order, the oldest being 001, in three digits.

REQ-010-5: When a listed essay has tags, the site shall show under its title a tag line made of its first two tags in front-matter order, joined by " · ", in `label`; when it has none, the site shall show no tag line.

REQ-010-6: When a visitor opens the home page, the site shall show next to the essays an author spec sheet with exactly the rows role, experience, sectors, languages and base, and no results row.

REQ-010-7: When a visitor opens the home page, the site shall show the essays beside the spec sheet at desktop width and stacked at phone width, inside a content area no wider than 1240px.

REQ-010-8: When a visitor opens the home page, the site shall show after the two columns a services section with a label, a heading and three numbered pieces, each with a duration, a title and a paragraph.

REQ-010-9: The site shall end every page with a footer that holds the unit tag and the wordmark, followed by the caution stripe.

REQ-010-10: The site shall show in the footer of every page a LinkedIn link and a GitHub link to Rodrigo's profiles.

REQ-010-11: While the viewport is a phone width, the site shall keep every link and button in the header, the footer and the home content at least 44×44 CSS px and shall not scroll sideways.

REQ-010-12: The site shall render every text of the home content and of the footer with a contrast of at least 4.5:1 against its background, in both themes.

REQ-010-13: From a viewport of 1024px, the site shall show the navigation, the theme toggle last, at the right edge of the header on every page, with the home link at its left edge (DECISION-6).

## Acceptance criteria

Common ground for every criterion below, unless it says otherwise:

- **Home views:** `/` (Spanish) and `/en/` (English).
- **Every view:** the home views, `/sobre-mi/`, `/blog/`, `/en/about/`, `/en/blog/`, every published post linked from the blog indexes (fixtures included), the Spanish not-found page, and the English not-found page read from the built file where the preview server cannot serve it (as F-008 and F-009 do).
- **Themes:** each view in both themes, set as F-002 and F-007 do (no stored choice, system emulated light for `paper` and dark for `ink`).
- **Widths:** 1280px and 390px, unless a criterion says otherwise.
- **Expected values:** colours and type come from `design-system/tokens.css`, never from `src/`. Expected strings are the literals below. Posts are found through the blog index of the language and checked against their front matter, never by name (ADR 0005, F-007).
- **Hooks:** elements are found through the hooks in ASSUMPTION-2, through the DSL.
- **Signal budget:** none of the new elements uses `signal`. This is already enforced on every view by criteria 17 of F-002 and 10 of F-008 (the kicker tag is the only red element); they are not repeated here.

AC-010-1 (REQ-010-1)
Given every view, in both themes
When a visitor opens it
Then the navigation holds, in this order: home, blog, about, work with me, the language switch, the theme toggle
And the work-with-me link (`nav-work`) reads exactly "TRABAJA CONMIGO" on Spanish views and "WORK WITH ME" on English views (uppercase through `label`), and its target is `/#trabaja-conmigo` on Spanish views and `/en/#work-with-me` on English views
And it has the navigation-link style: `label` type, active `--ink-muted`, no underline, `--ink` on hover
And it never carries `aria-current` and is never styled as the current section, on the home views included (ASSUMPTION-6)
(Source: the request, "Add 'Trabaja conmigo' to the menu"; DECISION-1; README, Links and focus: "Navigation and footer links are `label` in `ink-muted`, without underline".)

AC-010-2 (REQ-010-2)
Given each home view
When a visitor opens it
Then exactly one element has the id `trabaja-conmigo` on `/` and `work-with-me` on `/en/`, and it is the services section (`services`)
And given `/sobre-mi/` (Spanish) and `/en/about/` (English), when a visitor activates the work-with-me link, the home page of the same language opens with the services section's top edge within the viewport
(Source: DECISION-1.)

AC-010-3 (REQ-010-3)
Given each home view, in both themes
When a visitor opens it
Then an `<h2>` reads exactly "Últimos ensayos" on `/` and "Latest essays" on `/en/`, in `h2` type
And the essays table (`post-list`) is a `<table>` whose header row has three column headers (`<th scope="col">`) reading "Nº", "ENSAYO", "FECHA" on `/` and "NO.", "ESSAY", "DATE" on `/en/` (the words uppercase through `label`)
And it has exactly min(2, N) body rows, N being the number of posts on the blog index of that language, and the rows are the first min(2, N) entries of that index in the same order (newest first; drafts are absent because the index leaves them out, and the draft fixture's title appears nowhere on the page)
And each row holds one title link (`post-link`) whose text is the post's front-matter title and whose target is the post's path, and one date (`essay-date`), a `<time>` whose `datetime` is the post's `pubDate` and whose text is that date as `YYYY-MM-DD` (ASSUMPTION-9)
And exactly one link to the blog (`blog-link`) follows the table, as criterion 4 of F-009 already pins
(Source: the request, item 3; README, Content fundamentals: "Number essays".)

AC-010-4 (REQ-010-4)
Given each home view
When a visitor opens it
Then each row's number (`essay-number`) is three digits, zero-padded, and equals N − i, where N is the number of posts on the blog index of that language and i is the row's 0-based position on that index (so the oldest published post would be 001)
(Source: DECISION-3. Ties on `pubDate` follow the blog index order, ASSUMPTION-8.)

AC-010-5 (REQ-010-5)
Given each home view
When a visitor opens it
Then each row whose post has tags in its front matter shows exactly one tag line (`essay-tags`) under the title link, whose rendered text is the first two tags in front-matter order joined by " · ", uppercase through `label`, in active `--ink-muted`
And each row whose post has no tags shows no tag line
(Source: the request, "mono uppercase tag line under it (e.g. 'Delivery · IA')"; README, Typography: "`label` is always uppercase, with `·` as separator". ASSUMPTION-7.)

AC-010-6 (REQ-010-3)
Given each home view, in both themes, at 1280px
When a visitor opens it
Then the essays table's header row has the active `--ink` background and its cells the active `--paper` text, in `label` type
And each title link is Chakra Petch weight 600, active `--ink`, underlined (1px, offset 3px), not `--signal`, and keeps the underline and colour on hover
And each number and date is set in `code` type (IBM Plex Mono 15px/24px, weight 400)
And body rows are separated by `hairline` rules in active `--rule`
(Source: the request, "ink header bar", "underlined Chakra Petch link"; README, Shape, Spec sheet ("an `ink` header row … `paper` text", "separated by `rule` hairlines"); Typography: "`code` for … every number in a table"; F-002 DECISION-5 for list titles in ink, underlined. ASSUMPTION-4.)

AC-010-7 (REQ-010-6)
Given each home view, in both themes
When a visitor opens it
Then exactly one author spec sheet (`author-spec-sheet`) appears, with a 1px solid active `--ink` border on all four sides and square corners
And its header row (`spec-sheet-header`) has the active `--ink` background with active `--paper` text in `label` type, reading "FICHA TÉCNICA" at its left edge and "RA-01" at its right edge on `/`, "SPEC SHEET" and "RA-01" on `/en/`
And it has exactly five rows (`spec-row`), in this order, each a name (`spec-label`, `label` type, active `--ink-muted`) and a value (`spec-value`, `code` type, active `--ink`), separated by `hairline` rules in active `--rule`:

| `/` name    | `/` value                                    | `/en/` name | `/en/` value                             |
| ----------- | -------------------------------------------- | ----------- | ---------------------------------------- |
| ROL         | Engineering Manager · Arquitecto de software | ROLE        | Engineering Manager · Software architect |
| EXPERIENCIA | Más de 15 años construyendo software         | EXPERIENCE  | More than 15 years building software     |
| SECTORES    | Comercio · pagos · movilidad                 | SECTORS     | Commerce · payments · mobility           |
| IDIOMAS     | ES · EN · PT                                 | LANGUAGES   | ES · EN · PT                             |
| BASE        | Chile                                        | BASE        | Chile                                    |

And no row name is "RESULTADO" or "RESULT" (the five rows above are the whole sheet)
(Source: the request, item 3, right column; README, Shape, Spec sheet. ASSUMPTION-4 for `code` at 15px rather than 14px.)

AC-010-8 (REQ-010-7)
Given each home view, in both themes
When a visitor opens it at 1280px
Then the essays column (`home-essays`, holding the heading, the table and the blog link) and the spec sheet sit side by side with their top edges aligned, the essays column on the left and between 1.5 and 2.5 times the width of the spec sheet
And the home content (everything in `main`) is no wider than 1240px, starts at the page margin and lines up with the header's left edge
And the `<h1>` is no wider than 24ch of its own font, and the lede no wider than 680px
And when a visitor opens it at 390px, the spec sheet sits below the essays column, both spanning the content width from margin to margin, and the page does not scroll sideways
(Source: the request, item 3 and "max-width ~1240px"; README, Layout and spacing: margins, "Align to a left edge". ASSUMPTION-3, ASSUMPTION-5.)

AC-010-9 (REQ-010-8)
Given each home view, in both themes
When a visitor opens it
Then the services section (`services`) comes after the essays column and the spec sheet in the document, spans the home content width and has a `hairline` top border in active `--rule`
And it starts with a label (`services-label`, `label` type, active `--ink-muted`, not a kicker tag) reading "SERVICIOS · 3 PIEZAS" on `/` and "SERVICES · 3 PIECES" on `/en/`, followed by an `<h2>` in `h2` type reading "En qué puedo ayudar a tu equipo" on `/` and "How I can help your team" on `/en/`
And it holds exactly three pieces (`service`), in this order, each with a 1px solid active `--ink` border and square corners, and inside: a number (`service-number`) in a `radius-full` hairline circle with an active `--ink` border and no fill, a duration (`service-duration`, `label` type, active `--ink-muted`) whose right edge is at the piece's right padding edge and on the same line as the number, an `<h3>` title (`service-title`) in Chakra Petch weight 600, sentence case, and one paragraph in `body` type, with these texts:

| #   | `/` duration        | `/` title                 | `/` paragraph                                                                                                                                                         |
| --- | ------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 2 SEMANAS           | Diagnóstico de delivery   | Descubro dónde se pierde el tiempo entre la idea y producción, con una línea base de métricas DORA. Te dejo 5 cuellos de botella priorizados y un plan de 90 días.    |
| 2   | 1 A 2 SEMANAS       | Revisión de arquitectura  | Reviso tu sistema contra lo que el negocio necesita antes de escalar, migrar o rehacer. Te dejo los riesgos priorizados, las decisiones clave como ADRs y un roadmap. |
| 3   | PILOTO DE 4 SEMANAS | Adopción de IA en equipos | Hago que las herramientas de IA que ya pagas se noten en lo que el equipo entrega. Te dejo guías, la configuración en un repo piloto y métricas antes y después.      |

| #   | `/en/` duration | `/en/` title         | `/en/` paragraph                                                                                                                                                   |
| --- | --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 2 WEEKS         | Delivery diagnostic  | I find where time gets lost between the idea and production, starting from a DORA metrics baseline. You get 5 prioritised bottlenecks and a 90-day plan.           |
| 2   | 1 TO 2 WEEKS    | Architecture review  | I review your system against what the business needs before you scale, migrate or rebuild. You get the risks prioritised, the key decisions as ADRs and a roadmap. |
| 3   | 4-WEEK PILOT    | AI adoption in teams | I make the AI tools you already pay for show in what the team delivers. You get guides, the setup in a pilot repo and before-and-after metrics.                    |

And the numbers read "1", "2", "3"
And the section holds no link (no "Ver las tres ofertas →", DECISION-1)
And at 1280px the three pieces sit in one row with equal widths and aligned top edges; at 390px they are stacked in order, each spanning the content width
(Source: the request, item 4; README, Shape, Numbered parts ("a `radius-full` hairline circle"); Layout and spacing: "No left-border accent cards, no rounded 'feature cards', no icon grids" (square bordered boxes, no icons); Content fundamentals: sentence case. ASSUMPTION-4, ASSUMPTION-10.)

AC-010-10 (REQ-010-9)
Given every view, in both themes
When a visitor opens it
Then exactly one footer (`site-footer`, a `<footer>` exposed as the `contentinfo` landmark) comes after `main`, and the caution stripe (`caution-stripe`) is the only element after it
And the footer has a `hairline` top border in active `--rule`
And at its left it shows the unit tag (`footer-unit-tag`: "RA-01" in `unit` type on the active `--navy`, `on-navy` text, `chamfer-sm` top-right chamfer) followed by the wordmark (`footer-wordmark`) reading exactly "Rodrigo Adones" in Chakra Petch 600, active `--ink`; neither is a link (ASSUMPTION-11)
And the header is unchanged: it still holds exactly one home link with the unit tag and the wordmark (criterion 6 of F-008)
(Source: the request, item 5; README, Shape, Unit tag ("It precedes the wordmark … in the header, footer…").)

AC-010-11 (REQ-010-10)
Given every view, in both themes
When a visitor opens it
Then the footer holds, at its right, exactly two links (`footer-link`), in this order: "LINKEDIN ↗" with target `https://www.linkedin.com/in/rodrigo-adones-vicencio/` and "GITHUB ↗" with target `https://github.com/rodrigoAdones`, both `https://`
And each is in `label` type, active `--ink-muted`, no underline, `--ink` on hover, not `--signal`; the arrow is a character, not an icon
And no footer link targets an RSS feed, `#`, an empty URL or a placeholder host
(Source: the request, item 5; README, Links and focus; Imagery and iconography: "typographic arrows (→, ↗)". DECISION-2, DECISION-4.)

AC-010-12 (REQ-010-11)
Given every view at 390px, in both themes
When a visitor opens it
Then the page does not scroll sideways, and the navigation wraps onto more than one line rather than overflowing
And every link and button in the header and the footer, and on the home views every link in `main`, has a rendered box at least 44 CSS px tall and 44 CSS px wide (the theme toggle included)
(Source: the request, "touch targets ≥44px", "nav wraps"; WCAG 2.5.5. ASSUMPTION-12.)

AC-010-13 (REQ-010-12)
Given each home view and the footer of every view, in both themes, at 1280px and 390px
When a visitor opens it
Then every visible text node in the essays column, the spec sheet, the services section and the footer has a contrast ratio of at least 4.5:1 between its computed colour and the computed background behind it
(Source: the request, "contrast ≥4.5:1"; WCAG 1.4.3.)

AC-010-14 (REQ-010-13)
Given every view, in both themes
When a visitor opens it at 1280px, and at 1024px
Then the home link starts at the header's left edge
And the theme toggle (the last navigation item) ends at the header's right edge, the edge of its bottom rule
And the navigation is to the right of the home link
(Source: DECISION-6, the mockup.)

## Covered by existing criteria (no new criterion)

New criteria must fail against `main` (CI runs `red-first.mjs`), so behaviour that already holds is not given a new ID:

- **Hero:** kicker, headline and lede, both languages, are AC-009-1, AC-009-2 and AC-009-3. The 24ch cap on the `<h1>` is the only new hero rule and sits in AC-010-8.
- **Theme toggle `aria-pressed`, real button, keyboard:** AC-002-10, AC-005-4 and AC-005-6, on every view. The toggle stays last in the navigation, after the language switch (AC-005-6).
- **Signal budget:** AC-002-17 and AC-008-10 on every view.
- **Empty state:** AC-007-3 (re-expressed below).

## Existing criteria re-expressed

The closed feature docs are not edited (F-007 ASSUMPTION-10, F-008 and F-009 precedent). The test-author changes these assertions; IDs stay, and a test title changes only where noted.

- **AC-002-4** (`F-002-design-system.spec.ts`, around line 152): "the column is at most 680px" holds for every view except the home views, where `main` is at most 1240px (AC-010-8). Left edge at the margin, alignment with the header and no sideways scroll stay for every view. Suggested title: "one left-aligned text column, at most 680px (1240px on home), with margins that narrow with the screen".
- **AC-008-3** (`F-008-spec-sheet-look.spec.ts`, around line 190): post-list title links are IBM Plex Sans on every view except the home views, where they are Chakra Petch (AC-010-6). The "no post-list title was found" guard keeps counting the blog indexes. The `body paragraph` and `section heading` readers must not pick up spec-sheet values, the services label or the essay tag lines; service paragraphs are `body` and the new `<h2>`s are `h2`, so they may stay in.
- **AC-002-18 and AC-008-12** (no rounded corners): the service number circles (`service-number`) are the one allowed `radius-full`, as the README's Numbered parts rule says. Every other element keeps radius 0.
- **AC-007-3** (`F-007-content-agnostic-tests.spec.ts`, `LATEST_HEADING`): the home heading becomes "Últimos ensayos" / "Latest essays". With no published post the home shows the same empty paragraph after it, no essays table and no table header row; the spec sheet and the services section still appear.
- **AC-002-15** (navigation links): the navigation now has a fourth link (`nav-work`) whose target has a fragment; the `exactTarget` / `aria-current` check must treat it as never current (ASSUMPTION-6). Footer links, once they exist, follow the same rules as navigation links.
- **AC-008-6** (header home link, unit tag): if any reader finds `unit-tag` or `wordmark` page-wide rather than inside the header, it must stay scoped to the header; the footer uses its own hooks (ASSUMPTION-2).
- **AC-008-11** (caution stripe ends every page): unchanged; the footer comes before it.
- **AC-009-4 and AC-009-5:** unchanged. The blog link still follows the post list (now the essays table). The spec sheet header "RA-01" and the services text do not contain the name; the footer is outside `main`.
- **AC-001-1, AC-001-2, AC-002-10, AC-005-\*:** unaffected; the test-author confirms they still pass.

## Assumptions

- ASSUMPTION-1 (shared chrome; confirmed by Rodrigo 2026-12-21, DECISION-5): "Do not change other pages" is read as "do not change the bodies of other pages". The header navigation (new "work with me" item, 44px touch targets on phones) and the new footer live in the shared `Base` layout and appear on every page, because the design puts them in the site chrome and a home-only menu item would make navigation inconsistent. Reversible: the footer and the nav item can be limited to home with one condition.
- ASSUMPTION-2 (test hooks; the test-author does not read `src/`): existing hooks stay (`kicker-tag`, `kicker`, `lede`, `blog-link`, `post-list`, `post-link`, `wordmark`, `unit-tag`, `site-home`, `caution-stripe`). `post-list` now names the home essays `<table>` (and stays the list on the blog index). New: `nav-work`, `home-essays`, `essay-number`, `essay-tags`, `essay-date`, `author-spec-sheet`, `spec-sheet-header`, `spec-row`, `spec-label`, `spec-value`, `services`, `services-label`, `service`, `service-number`, `service-duration`, `service-title`, `site-footer`, `footer-unit-tag`, `footer-wordmark`, `footer-link`. Reversible.
- ASSUMPTION-3 (left-aligned, not centred; confirmed by Rodrigo 2026-12-21, "keep it left-aligned, follow the design system"): the request says "max-width ~1240px, centered". The README says "Align to a left edge", and every other page's column starts at the page margin under the header; centring home alone would break that shared edge on wide screens, and centring all pages would change their bodies. So the home content is capped at 1240px and starts at the page margin, like the header. At 1280px and below there is no visible difference (the content area is narrower than 1240px); above about 1370px home content stops at 1240px instead of re-centring. Reversible in CSS.
- ASSUMPTION-4 (type for new elements, no new token): the README has no `h3` style and no 14px mono. Essay title links and service titles use Chakra Petch 600 (`--font-display`) with metrics taken from an existing type style; the implementer picks the style and records it in the Log. The most restrained choice is the size and line height of an existing style (`lede`, 20px/31px, if `pnpm design:check` accepts it; otherwise `h2`, the smallest display style). Tests pin family, weight and colour, not size. Spec-sheet values use `code` (15px), not 14px. Proposed README addition (protected, Rodrigo): an `h3` style and "home essays table" under Shape.
- ASSUMPTION-5 (breakpoint): the two columns and the three service pieces sit side by side from 1024px and stack below it (the README's breakpoints are 640px and 1024px; at 800px a third of the content width is too narrow for the spec sheet values). Tests pin 1280px and 390px only. Reversible.
- ASSUMPTION-6 (nav state): the "work with me" item points at a fragment of the home page, so it is never `aria-current` and never styled current; on home, "Inicio"/"Home" stays the current item. Reversible.
- ASSUMPTION-7 (tag line): "first tags" is read as at most the first two, in front-matter order (the example shows two). Tags are shown as written in the front matter, uppercased by `label` (so `ia` reads "IA"). Reversible.
- ASSUMPTION-8 (number ties): two published posts with the same `pubDate` are numbered in blog-index order (the index's order for ties), so the home number and the index always agree. The pure function in `src/lib/` takes the published posts sorted as the index sorts them.
- ASSUMPTION-9 (date format; confirmed by Rodrigo 2026-12-21): the date column shows `YYYY-MM-DD` in `code` type, the same in both languages, because the README puts every number in a table in `code` and the long localised date ("16 de diciembre de 2026") does not fit a narrow column at 390px. The blog index keeps its own format. Reversible.
- ASSUMPTION-10 (English copy; approved as is by Rodrigo 2026-12-21, DECISION-7): the English translations in AC-010-7 and AC-010-9 are the analyst's, in the README's voice (first person, "you", British spelling as in the README, numbers as digits). Rodrigo to confirm; each is one string in `src/lib/i18n.ts` and one test literal. The Spanish "Engineering Manager" role and the mixed-language kicker are kept as given (F-009 ASSUMPTION-1 still applies).
- ASSUMPTION-11 (footer identity is not a link): the footer's unit tag and wordmark are plain text, so the header keeps the only home link and the existing header criteria stay true. Reversible.
- ASSUMPTION-12 (touch targets): ≥44px is applied to links and buttons in the header, the footer and the home `main`, as a box of at least 44×44 CSS px (padding, not larger type). Links inside running text are exempt, as WCAG 2.5.5 allows; the home has none. The criterion pins 390px; the implementer may apply the same box at every width if the desktop header still matches the design.
- ASSUMPTION-13 (lede colour): the lede stays `lede` in `ink-muted` as F-009 set it (F-009 ASSUMPTION-3); no change.
- ASSUMPTION-14 (single and zero posts): "if only one, show one" is covered by unit tests of the pure selection function in `src/lib/` (0, 1, 2, 3 posts and drafts), because the acceptance build always has at least two posts per language and the empty build covers zero (AC-007-3).
- ASSUMPTION-15 (spec sheet semantics): the spec sheet is an `<aside>` named by its header text, with the rows as a description list; the header row is not a heading element, so it is not read as an `h2`. Reversible.

## Open questions

- [x] LinkedIn and GitHub profile URLs (DECISION-4): given 2026-12-21.
- ASSUMPTION-1 and ASSUMPTION-10: confirmed by Rodrigo on 2026-12-21 (DECISION-5, DECISION-7).

## Tasks

Test-author (phase `tests`; every task leaves `pnpm verify:quick` green):

- [x] TA1: DSL and driver readers for the new hooks (ASSUMPTION-2): nav order and the work link, fragment target in view, essays table rows, spec sheet, services pieces, footer, 44px boxes, text contrast. No raw selectors in specs (supports AC-010-1 to AC-010-13)
- [x] TA2: re-express AC-002-4, AC-008-3, AC-002-18, AC-008-12, AC-007-3, AC-002-15 and check AC-008-6, as "Existing criteria re-expressed" says
- [x] TA3: new `tests/acceptance/F-010-home-redesign.spec.ts`, one test per criterion, AC-010-1 to AC-010-10, AC-010-12, AC-010-13
- [x] TA4: AC-010-11 footer links
- [x] TA5: red first against `main` (every new criterion fails on an assertion), `pnpm behavior:index`, `pnpm features:check`, `pnpm trace`; results in the Log

Implementer (phase `implementing`):

- [x] TI1: pure logic in `src/lib/` with unit tests: latest essays (published, own language, newest first, at most 2), essay number from the published list (ASSUMPTION-8), tag line (first two tags) (covers AC-010-3 to AC-010-5)
- [x] TI2: strings in `src/lib/i18n.ts`, both locales (nav item, headings, table headers, spec sheet, services, footer); profile URLs in one module in `src/lib/` (covers AC-010-1, AC-010-3, AC-010-7, AC-010-9, AC-010-11)
- [x] TI3: `Base.astro`: nav item with fragment target, never current; footer with unit tag and wordmark; footer links (covers AC-010-1, AC-010-10, AC-010-11)
- [x] TI4: `HomePage.astro` and styles: two columns, essays table, spec sheet, services section with ids, tokens only (covers AC-010-2 to AC-010-9)
- [x] TI5: phone width: stacking, nav wrap, 44px boxes; contrast check (covers AC-010-8, AC-010-12, AC-010-13)
- [x] TI6: done check: `pnpm verify` green; `verify` skill screenshots of `/` and `/en/` in light and dark at 1280px and at 390px; open the PR with them. No merge, no deploy

## Plan

Not needed (T1).

## Log

- 2026-12-21: analysis.
  - **Read:** AGENTS.md, `harness/roles/analyst.md`, `harness/templates/feature.md`, `intent/product.md`, `contracts/content.ts`, `contracts/routes.json`, `behavior-index.md`, `design-system/README.md`, `design-system/tokens.css` (type styles and colours), F-009, and, to find which existing criteria the redesign touches: `Base.astro`, `HomePage.astro`, `PostList.astro`, `src/lib/i18n.ts`, `src/lib/posts.ts`, `src/lib/nav.ts`, `src/styles/layout.css`, `src/styles/links.css`, the front matter of the real and fixture posts, and the specs of AC-002-4, AC-002-10, AC-002-15, AC-002-17, AC-005-6, AC-007-3, AC-008-3 and AC-008-10.
  - **Tier:** T1, as in the Intent. Branch `f010/home-redesign`, from `main`.
  - **Phase:** left at `status: in-progress`, `phase: tests` (analyst rule 7). One open question (profile URLs) blocks only AC-010-11 and its tasks, so the feature is not left as `draft`.
  - **Fixtures already cover the list:** in the build under test the Spanish index has the real post, `fixture-untranslated` (no tags), `fixture-rendering` and `fixture-long-tag`; the draft fixture (2026-12-10) is newer than two of them, so "never drafts" and "no tags, no tag line" are both exercised without naming a real post. The English index has two posts.
- 2026-12-21: **owner decisions (Rodrigo, through the coordinator):**
  - DECISION-1: "Trabaja conmigo" has no page. The nav item links to the home services section: `/#trabaja-conmigo` in Spanish, `/en/#work-with-me` in English. "Ver las tres ofertas →" is dropped until a page exists; a new page is a new public route, which is T2.
  - DECISION-2: RSS is not part of this feature. The feed (`@astrojs/rss`, `/rss.xml`, `/en/rss.xml`) and the footer RSS link are a separate T2 feature afterwards.
  - DECISION-3: the essay number is derived by date per language, the oldest published post being 001; no schema field. Trade-off: numbers shift when a post is unpublished, deleted or backdated, so a number is not a stable identifier and must not be used in URLs or cited externally.
  - DECISION-4: Rodrigo will give the real LinkedIn and GitHub URLs. No placeholder link reaches production. The URLs live in one module in `src/lib/`; until given, the footer renders no links and AC-010-11 stays blocked. Status: given by Rodrigo on 2026-12-21: LinkedIn `https://www.linkedin.com/in/rodrigo-adones-vicencio/`, GitHub `https://github.com/rodrigoAdones`.
- 2026-12-21: **proposals for a person (protected files, not blockers):**
  - (a) `design-system/README.md`, Typography: an `h3` style for box titles and list titles in Chakra Petch (ASSUMPTION-4).
  - (b) `design-system/README.md`, Shape: describe the home essays table (ink header row, numbered rows) and the author spec sheet as uses of the spec-sheet pattern.
  - (c) `design-system/README.md`, Layout and spacing: a content width for home (1240px) next to the 680px text column, and whether it is left-aligned or centred (ASSUMPTION-3).
  - (d) `design-system/README.md`, Typography: extend "`lede` under a post title" to the home title (carried over from F-009 proposal (a)).
- 2026-12-21: test-author (phase `tests` done, phase set to `implementing`).
  - **Written:** `tests/acceptance/F-010-home-redesign.spec.ts` (AC-010-1 to AC-010-13; AC-010-1, AC-010-10 and AC-010-11 also have a built-file test for the English not-found page, as AC-008-6 does); DSL `site.home()`, `homeWhileHovering`, `followWorkLink`, `servicesTopInView`, `footerUnitTagPixels`; driver `driver/home-reads.ts` (one in-page reader of the new hooks) and delegates in `driver/browser.ts`.
  - **Fixtures added** (test-only, never in production): `fixture-essay-tags` and `fixture-essay-plain` in `es`, and `-en` slugs in `en`, dated 2030-01-02 and 2030-01-01, so the two newest published posts of each language are known fixtures: one with three tags (the first-two rule) and one with none (no tag line). Real posts are never named.
  - **Existing criteria re-expressed:** AC-002-4 (home main up to 1240px), AC-002-15 (home post titles Chakra Petch; fragment nav links never current), AC-008-3 (home post-list titles Chakra Petch), AC-002-18 and AC-008-12 (driver `designViolations` leaves out `service-number`, pinned instead by AC-010-9), AC-007-3 (heading "Últimos ensayos" / "Latest essays", no table, spec sheet and services still shown), and the `body paragraph` reader (leaves out label and code parts of the home content). AC-008-6 needed no change: its readers are scoped to the header and the footer has its own hooks.
  - **Red first:** against the current build all 16 F-010 tests fail on assertions (missing `nav-work`, `home-essays`, `author-spec-sheet`, `services`, `site-footer`, `footer-link`; 44px targets; contrast scopes empty). Three re-expressed existing tests now fail until the implementation exists: AC-002-15, AC-008-3, AC-007-3. The rest of the suite passes.
  - **Not testable here:** the English not-found page is read from its built file without stylesheet, so its case, colours and layout are not checked (only structure, targets and text); contrast on that page is not measured. AC-010-3 to AC-010-5 depend on the 2030 fixtures being among the two newest posts. A smooth-scroll animation longer than 3s would make AC-010-2 fail.
- 2026-12-21: implementer.
  - **Done:** TI1 to TI5. Pure logic in `src/lib/essays.ts` (latest essays, number, tag line, ISO day, services fragment id) with `tests/unit/essays.test.ts`; profile URLs in `src/lib/profiles.ts`; strings in `src/lib/i18n.ts` (both locales); `Base.astro` (work link, footer, `wide` prop for `main`); components `EssayTable`, `SpecSheet`, `ServicesSection`; `src/styles/home.css`. `pnpm verify:quick` green, `pnpm mutation` 96.78 (essays.ts 100). `pnpm acceptance`: 91 passed, 2 failed (below). Tab-stop tests (AC-005-*, AC-002-15) pass with the footer links.
  - **BLOCKED (test bug, not edited):** AC-010-10 (both the every-view test and the English not-found built-file test) fails at `expectFooterStructure`, `leavesAfterFooter` expected `['caution-stripe']`, received `[]`. In `tests/acceptance/driver/home-reads.ts` (`readHomeInPage`, footer section) the loop skips every element with `if (stripe && stripe.contains(el)) continue;`, and `Node.contains` is true for the node itself, so the caution stripe is skipped and the list is empty for any markup. The assertions after that line of the two tests (footer border, unit tag look, chamfer, wordmark, header unchanged) were therefore not exercised; the same CSS and hooks are used as for the header. Fix for the test-author: `if (stripe && el !== stripe && stripe.contains(el)) continue;`.
  - **ASSUMPTION-16 (h3 and essay title type, ASSUMPTION-4):** essay title links and service titles use Chakra Petch 600, 20px/26px (`.essay-link`, `.service-title` in `home.css`); no new token. Proposal for a person: an `h3` style in the README.
  - **ASSUMPTION-17 (44px boxes at every width):** `a.nav-link`, the theme toggle and the header home link get `min-block-size: 44px` at every width (header is about 28px taller on desktop). `display: inline-flex` is set on `a.nav-link` only, because the toggle shares the class and the no-JS rule hides it with `display: none`.
- 2026-12-21: test-author fix (phase set back to `tests` for the edit, then to `implementing`). The footer reader skipped the caution stripe itself (`stripe.contains(el)` is true for the node itself), so `leavesAfterFooter` was always empty and AC-010-10 could not fail on it. Fixed with `el !== stripe`. No other self-contains mistake in the readers. Acceptance after the fix: 93 passed.
- 2026-12-21: Codex review (`reports/review/F-010.md`, base origin/main): **reject**. Findings: (1) high, shared chrome changes every page despite "do not change other pages"; (2) medium, nav not at the header's right edge as in the mockup; (3) medium, footer-link reader counts only `footer-link` hooks anywhere, so an unmarked RSS link in the footer would pass, and the footer unit tag/wordmark readers are not scoped to the footer; (4) low, the fixture-based tag/no-tag check would break if a real post were dated after 2030-01-02; (5) medium, PR screenshots and full verify not yet recorded.
  - DECISION-5 (Rodrigo, 2026-12-21): the new nav item and footer are site-wide; only the home body is redesigned. Closes finding (1).
  - DECISION-6 (Rodrigo, 2026-12-21): the nav and theme toggle move to the right edge of the header on desktop, as in the mockup, on every page; they still wrap on phones. Addresses finding (2); needs a test and an implementation change.
  - DECISION-7 (Rodrigo, 2026-12-21): the English copy (ASSUMPTION-10) is approved as is.
  - Finding (3): to the test-author. Finding (4): accepted risk, recorded here; real posts are not dated in 2030. Finding (5): screenshots go in the PR.
- 2026-12-21: test-author (phase set to `tests` for this edit, back to `implementing`). DECISION-6: added REQ-010-13 and AC-010-14 (home link at the header's left edge, theme toggle ending at the header's right edge, navigation right of the wordmark, every view, both themes, 1280px and 1024px); red on the current build (toggle ends 380px short of the right edge). Review finding 3: the footer-links reader now reads every anchor inside the footer element (exactly two, LinkedIn then GitHub, none to RSS, `#` or empty), and the footer unit tag and wordmark readers are scoped to the footer. Acceptance: 93 passed, 1 failed (AC-010-14).
- 2026-12-21: test-author (phase set to `tests` for this edit, back to `implementing`), second Codex review, test strength. (1) AC-010-3 checks drafts by the table's link targets; the whole-page title search stays only for the draft fixture. (2) The readers now also report text outside the marked parts of the essays table and rows, the spec sheet, the services section and each piece, and the number of links per essay row, so an unmarked extra row, link or piece fails (AC-010-3, AC-010-7, AC-010-9). (3) AC-010-8 also opens the home at 1600px: content at most 1240px, at the page margin, aligned with the header. All pass on the current implementation (94 passed).
- 2026-12-21: second Codex review (`reports/review/F-010.md`): **approve with changes**. Three test-strength findings (draft check by path, unmarked rows/links/services, 1600px width cap) fixed in 8390962; the implementation already passed them. ASSUMPTION-4 (spec sheet values in the existing 15px `code` style rather than the 14px in the brief) kept, flagged to Rodrigo in the PR.
- 2026-12-21: TI6. `pnpm verify` green on 8390962 (acceptance 94/94, mutation 96.78, `pnpm audit --audit-level high` passes with 9 moderate advisories already on main). `verify` skill screenshots of `/`, `/en/` and `/sobre-mi/` in paper and ink at 1280px and 390px checked. Phase set to `review`; PR opened from `f010/home-redesign`.
- 2026-12-21: owner set F-010 to done after PR #29 (merge e3712bf) was merged. Still open, none blocking: the RSS feed (DECISION-2, next feature, T2); a "Trabaja conmigo" page, if wanted (T2, new route); the design-system README proposals in this Log (h3 style, essay table and spec sheet patterns, home content width), for Rodrigo to apply.
