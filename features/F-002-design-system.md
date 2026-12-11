---
id: F-002
tier: T2
status: review
phase: review
triggers: [astro-config]
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0002-monochrome-code-highlighting.md, ../docs/adr/0003-theme-application.md]
---

## Intent

> "Apply the design system to the whole site: typography, colours, both themes, layout, the signature rule on page and post headers, and code block styling. Keep links as the design system defines them for now. The theme follows the system setting by default, and a toggle button lets the visitor override it; the choice is remembered on that device. Serve the fonts as assets of the site itself, with no requests to third parties."

Answers from the owner to the first round of open questions:

> "1. For this, I add a rule on edsign-system/readme.md. 2. The behavior it is ok, don´t create a third one. 3. Yes, both are acceptable. The Readme.md and token.css on design-system folder were updated"

Desired outcome: every page of the site looks the way `design-system/README.md` describes, in both `paper` and `ink` themes. The theme follows the system (even without JavaScript) and the visitor can override it with a toggle. Fonts are served only from the site's own origin.

Out of scope: diagrams, charts, OG images, the portrait, slides and carousels; highlighting a single line inside a code block in `signal`; file names in code block labels; print styles; a third "follow the system" state on the toggle (DECISION-2); any change to `design-system/`, `contracts/` or the content schema.

Tier: **T2**. Justification: styling code blocks the way the design system requires (monochrome syntax, language label) means changing Markdown highlighting in `astro.config.mjs`, a listed trigger.

Trigger check (re-checked after the owner updated `design-system/`):

- `astro.config.mjs`: **yes, probably.** Astro's default Shiki highlighting writes inline colours into the HTML, which breaks the monochrome syntax rule and the one-red budget. Fixing that means changing `markdown.syntaxHighlight` or `markdown.shikiConfig` (or adding a rehype plugin for the label), all in `astro.config.mjs`. Font handling does not need it: self-hosted `@font-face` with files in the repo works without config. The architect should confirm which config change is needed and keep it as small as possible.
- `src/content.config.ts`, `contracts/`: **no.** The owner accepted the first tag as the post pillar (DECISION-3), so no frontmatter field is added. Routes do not change.
- `wrangler.jsonc`: **no.** Fonts are static assets under `dist/`.
- Personal data: **no.** The theme choice (`paper` or `ink`) is a UI preference the visitor sets explicitly. It does not identify anyone, it is stored only in the browser's `localStorage`, and it never leaves the device. Cookies are excluded because a cookie would be sent to the server (ASSUMPTION-3).
- Data sent from the site / forms: **no.** No requests are added; AC-002-16 requires zero third-party requests.
- Irreversible: **no.** Everything is styling, a small inline script and static assets. A stale stored choice is harmless if the feature is removed.
- The owner's changes to `design-system/README.md` and `tokens.css` add no trigger. They remove work: following the system setting no longer needs JavaScript.

## Behavior (EARS)

REQ-002-1: The site shall style every page only with the design-system tokens and type styles in `design-system/tokens.css`: Newsreader for reading text and titles, IBM Plex Mono for labels and code, the `paper` ground and `ink` text of the active theme.
REQ-002-2: The site shall lay content out in a single left-aligned text column no wider than 680px. Page margins shall narrow with the screen as the design system defines, and section gaps shall come from the spacing scale.
REQ-002-3: While no theme choice is stored on the device, the site shall render in the theme that matches the system colour-scheme preference: `ink` for dark, `paper` for light or no preference. This shall work with or without JavaScript.
REQ-002-4: While no theme choice is stored on the device, when the system colour-scheme preference changes, the site shall switch to the matching theme without a reload.
REQ-002-5: When the visitor activates the theme toggle, the site shall switch to the other theme and store that choice on the device.
REQ-002-6: While a theme choice is stored on the device, the site shall render every page, in both languages, in the stored theme, whatever the system preference.
REQ-002-7: When a page loads, the site shall apply the resolved theme before any page content is rendered.
REQ-002-8: The theme toggle shall be a keyboard-operable button that exposes its pressed state and whose accessible name comes from `src/lib/i18n.ts` in the page's language.
REQ-002-9: If device storage is unavailable, then the theme toggle shall still switch the theme on the current page without errors, and the next page load shall follow the system preference.
REQ-002-10: The site shall show the signature rule directly above a `label` kicker on the title of every page header and post header.
REQ-002-11: The site shall render Markdown code blocks on `paper-raised` with a `hairline` `rule` edge, `radius-sm`, `space-4` padding, `code` type on every rendered token, monochrome syntax colouring, and a `label` above them naming the fence language, plain-text fences included. A fence with no language shall get no label.
REQ-002-12: The site shall render links and focus exactly as "Links and focus" in `design-system/README.md` defines them: running-text links in `signal`, underlined, turning `ink` on hover; navigation links in `label` and `ink-muted`, with the current page in `ink`; a 2px `ink` focus outline on every link and control.
REQ-002-13: The site shall serve every font file from its own origin and make no request to any third-party origin.
REQ-002-14: The site shall show at most one element in `signal` per view that counts toward the red budget. Running-text links do not count; the signature rule and any standalone link do.
REQ-002-15: The site shall render no shadows, no gradients, no corner radius other than `radius-0` (except `radius-sm` on code blocks), and no banned font family.

## Acceptance criteria

Unless an AC names a page, "every view" means: `/`, `/sobre-mi/`, `/blog/`, `/blog/hola-mundo/`, `/blog/segundo-articulo/`, `/en/`, `/en/about/`, `/en/blog/`, `/en/blog/hello-world/` and the not-found page, each in both themes. Expected colour values are the ones in `design-system/tokens.css` for the active theme. The tests read them from there, never from `src/`. A page "is in the `ink` theme" when its computed page background and body text colours equal the `ink` theme's `--paper` (#121110) and `--ink` (#ece7dd). It "is in the `paper` theme" when they equal #f6f3ec and #151413. Tests judge the theme by these computed colours, not by the `data-theme` attribute alone (ASSUMPTION-1).

AC-002-1 (REQ-002-1)
Given any view at a viewport 640px wide or wider
When a visitor opens it
Then body paragraphs use Newsreader at 19px/30px, weight 400 (`body`); a post title uses Newsreader at 56px/60px, weight 500 (`display`); page titles use Newsreader at 40px/46px, weight 500 (`h1`); section headings use Newsreader at 28px/34px, weight 500 (`h2`); kickers and navigation items use IBM Plex Mono at 12px/16px, weight 500, uppercase, letter-spacing 0.08em (`label`)
And in both themes, the post bodies of `/blog/hola-mundo/` and `/en/blog/hello-world/` each contain at least one section heading written in Markdown as `##` (ASSUMPTION-12), which renders as an `<h2>` in Newsreader at 28px/34px, weight 500. The check fails if no such heading is found, so it cannot pass vacuously
And at a viewport below 640px wide, the post title uses `h1` (40px/46px) instead of `display`
(Source: design-system/README.md, Typography; Layout: "Below 640px, set the post title in `h1` instead of `display`"; tokens.css type styles.)

AC-002-2 (REQ-002-1)
Given the `paper` theme is active
When a visitor opens any view
Then the page background is `--paper` (#f6f3ec), body text is `--ink` (#151413), and metadata (post dates and captions) is `--ink-muted` (#57534d)
(Source: README, Color.)

AC-002-3 (REQ-002-1)
Given the `ink` theme is active
When a visitor opens any view
Then the page background is `--paper` of the ink theme (#121110), body text is `--ink` (#ece7dd), metadata is `--ink-muted` (#a39d92), and the signature rule is `--signal` of the ink theme (#ef4438)
(Source: README, Color: "Both themes … are first-class".)

AC-002-4 (REQ-002-2)
Given a viewport 1280px wide
When a visitor opens any view
Then the main text column is at most 680px wide, its left edge is 64px (`space-16`) from the viewport edge and lines up with the left edge of the header, text is left-aligned, and the page does not scroll horizontally
And at 800px wide the side margins are 32px (`space-8`), at 375px wide they are 16px (`space-4`), and neither scrolls horizontally
(Source: README, Layout: "`space-16` from 1024px wide, `space-8` from 640px to 1023px, `space-4` below 640px"; 680px text column; "Align everything to a left edge"; see ASSUMPTION-9.)

AC-002-5 (REQ-002-3)
Given no theme choice is stored on the device
When a visitor opens any page with the system set to dark
Then the page is in the `ink` theme and `<html>` has no `data-theme` attribute
And with the system set to light, or with no preference, the page is in the `paper` theme and `<html>` has no `data-theme` attribute
(Source: README, Color: "the site follows the system setting through `prefers-color-scheme` … A `data-theme` attribute on `<html>` overrides it when a manual toggle exists".)

AC-002-6 (REQ-002-4)
Given no theme choice is stored and a page is open in the `paper` theme with the system set to light
When the system preference changes to dark
Then the page switches to the `ink` theme without a reload, and the theme toggle now reports pressed

AC-002-7 (REQ-002-5)
Given the system is set to light and no theme choice is stored
When the visitor activates the theme toggle on `/`
Then the page switches to the `ink` theme
And after a reload it is still `ink`
And `/en/blog/hello-world/` and `/sobre-mi/` also open in `ink`
And, in the opposite direction, with the system set to dark, activating the toggle gives `paper`, which also survives a reload

AC-002-8 (REQ-002-6)
Given the visitor chose `ink` with the toggle while the system was light
When the system preference changes to dark, then back to light, and the page is reloaded
Then the page stays in `ink`
And given the visitor chose `paper` while the system was dark, the page stays in `paper` after a reload

AC-002-9 (REQ-002-7)
Given a stored choice that differs from the system (a stored `ink` with the system set to light, and a stored `paper` with the system set to dark)
When a visitor opens `/blog/hola-mundo/`
Then by the time the page `<body>` element first exists, `<html>` already carries `data-theme` with the stored value, so no frame is painted in the system theme first
And given no stored choice with the system set to dark, every mutation of the `data-theme` attribute on `<html>` (each one recorded with its old value) from the start of the navigation until the page has loaded is recorded, and there are none: not even a transient one, such as the attribute being set and removed again within the same task. The page is in `ink` once loaded: the theme comes from the stylesheet, not from a script that switches it after rendering

AC-002-10 (REQ-002-8)
Given any page in Spanish and in English
When a keyboard user moves through the page with Tab
Then the theme toggle receives focus and shows a solid 2px `--ink` outline offset 2px, has the role button, and is activated with both Enter and Space
And its accessible name is "Tema oscuro" on Spanish pages and "Dark theme" on English pages
And it reports pressed (`aria-pressed="true"`) while the `ink` theme is active and not pressed (`"false"`) while `paper` is active, including on first load when the theme came from the system
(Source: README, Links and focus: "Focus is a solid 2px outline in `ink`, offset 2px, on every link and control".)

AC-002-11 (REQ-002-9)
Given the browser refuses access to `localStorage` (reads and writes throw)
When a visitor opens `/` with the system set to light and activates the theme toggle
Then the page switches to `ink`, the toggle reports pressed, and no error appears in the console
And after a reload the page follows the system again (`paper`)

AC-002-12 (REQ-002-10)
Given each page header (home, about, blog index, not-found) and each post header, in both languages and both themes
When a visitor opens it
Then exactly one signature rule appears: a block 48px wide and 4px tall (`--signature-rule`), filled with `--signal`, with square corners
And it sits directly above a `label` kicker, which sits directly above the title, with 4px (`space-1`) between the kicker and the title
(Source: README, Layout: "The signature rule"; Typography: `display` "always preceded by a `label` kicker, with `space-1` between them".)

AC-002-13 (REQ-002-10)
Given the published site
When a visitor opens a page header and a post header
Then the kicker on `/`, `/sobre-mi/`, `/blog/`, the not-found page, `/en/`, `/en/about/` and `/en/blog/` reads "RODRIGOADONES.COM"
And the kicker on `/blog/hola-mundo/` reads "8 DE DICIEMBRE DE 2026 · DELIVERY", the one on `/en/blog/hello-world/` reads "DECEMBER 8, 2026 · DELIVERY", and on a post without tags (`/blog/segundo-articulo/`) it shows only the date
(Source: README, Channels, Blog post: "`label` kicker with date and pillar"; `label` uses `·` as the separator. Owner decision: DECISION-3.)

AC-002-14 (REQ-002-11)
Given the `ts` fixture code block in `/blog/hola-mundo/` and `/en/blog/hello-world/` (see ASSUMPTION-12), in both themes
When a visitor opens the post
Then the block has a `--paper-raised` background, a 1px solid `--rule` border, a 2px corner radius (`radius-sm`), and 16px padding (`space-4`)
And each rendered token inside the code (the keyword `const`, the comment and the string) has a computed font family whose first entry is IBM Plex Mono, at 15px/24px (`code`). Measuring the block's wrapper element is not enough
And the keyword `const` is `--ink` at weight 500, identifiers and the string are `--ink` at weight 400, and the comment is `--ink-muted` italic, with no other colour inside the block
And the expected comment and string text is chosen by the post's language: on `/blog/hola-mundo/` the comment is `// Tiempo de entrega en días` and the string `'días'`; on `/en/blog/hello-world/` they are `// Lead time in days` and `'days'`
And a `label` reading "TS" sits directly above the block
And the block's left and right edges line up with the paragraphs of the post
(Source: README, Code; Layout: "Figures, diagrams, code blocks and tables share the text column".)

AC-002-15 (REQ-002-12)
Given any view in both themes
When a visitor looks at the links
Then every link inside running text (the fixture paragraph link in `/blog/hola-mundo/` and `/en/blog/hello-world/`, and the links in the not-found page's paragraph) is `--signal`, underlined with a 1px line offset 3px; on hover it turns `--ink` and stays underlined; once visited it looks exactly like an unvisited link
And every navigation link (home, blog, about, the language switch) is set in `label`, in `--ink-muted`, with no underline; the link to the current section is `--ink`; hovering any navigation link turns it `--ink`
And a navigation link carries `aria-current="page"` only when its target is exactly the page shown: Home on `/` and `/en/`, Blog on `/blog/` and `/en/blog/`, About on `/sobre-mi/` and `/en/about/`. On a post (`/blog/hola-mundo/`, `/blog/segundo-articulo/`, `/en/blog/hello-world/`) the Blog link is still `--ink`, but no navigation link has an `aria-current` attribute of any value. The not-found page has no current link and no `aria-current`
And every link and control focused with the keyboard shows a solid 2px `--ink` outline offset 2px
And every post-list title link is `--ink`, underlined with a 1px line offset 3px, and unchanged on hover; the home page's link to the blog is styled as a navigation link (`label`, `--ink-muted`, no underline, `--ink` on hover)
(Source: README, Links and focus. Current section and `aria-current`: DECISION-12. Links that are neither running text nor navigation: DECISION-5.)

AC-002-16 (REQ-002-13)
Given an empty browser cache
When a visitor opens every view, activates the theme toggle and reloads
Then every network request goes to the site's own origin, with none to any other origin (Google Fonts included)
And each of these nine required faces is matched by a declared font face that has loaded from the site's own origin: Newsreader 400, 500 and 600 normal; Newsreader 400, 500 and 600 italic; IBM Plex Mono 400 and 500 normal; IBM Plex Mono 400 italic. A declared face matches a required face only when its family is the same, its declared style is the same (`normal` or `italic`), and its declared weight (a single value, or a range such as `200 800`) includes the required weight. A face of the other style, or one whose weight does not include the required weight, does not count, even if the browser would substitute it when rendering. So removing any one of the declared faces (for example IBM Plex Mono 500 normal) makes the check fail. One variable face may cover several weights of the same style (DECISION-8, DECISION-9)

AC-002-17 (REQ-002-14)
Given any view in both themes, with the theme toggle focused and not focused, and with the pointer over a navigation link
When a visitor opens it
Then, leaving out running-text links, exactly one rendered element uses the active theme's `--signal` value in any colour property (text, background, border, outline or underline), and that element is the signature rule
And no standalone link (the home page's link to the blog, post-list titles, navigation) is `--signal`
(Source: README, Color: "at most one red element per view"; Links and focus: "a link counts toward the one-red-thing budget only when it stands alone".)

AC-002-18 (REQ-002-15)
Given any view in both themes
When a visitor opens it
Then no element has a box shadow or text shadow, no background is a gradient, every corner radius is 0 except code blocks (2px), and no computed font family names Inter, Roboto, Poppins, Space Grotesk or Montserrat
(Source: README, Principles: "No gradients, glows, pastels or shadows"; Layout: "Corners are square"; Typography: banned fonts. `pnpm design:check` enforces the same rules on the source; every task below must pass it.)

AC-002-19 (REQ-002-3)
Given JavaScript is disabled in the browser and no theme choice is stored
When a visitor opens `/` and `/en/blog/hello-world/` with the system set to dark
Then the pages are in the `ink` theme
And with the system set to light they are in the `paper` theme
And the theme toggle is not shown in either case
(Source: README, Color: "follows the system setting through `prefers-color-scheme`, with no JavaScript needed"; ASSUMPTION-2.)

AC-002-20 (REQ-002-11)
Given the plain-text and no-language fixture blocks in `/blog/hola-mundo/` (fence `text`) and `/en/blog/hello-world/` (fence `plaintext`), and the fence with no language in both posts (ASSUMPTION-12), in both themes
When a visitor opens the post
Then the `text` block on `/blog/hola-mundo/` has a `label` directly above it reading "TEXT", and the `plaintext` block on `/en/blog/hello-world/` has one reading "PLAINTEXT". Both labels are set in `label` (IBM Plex Mono 12px/16px, weight 500, uppercase)
And the block whose fence has no language has no label above it
And all three kinds of block have the same block styling as AC-002-14 (background, border, radius, padding, and IBM Plex Mono at 15px/24px on the rendered text)
(Source: README, Code: "Label every block with a `label` above it naming the file or language". Owner decisions: DECISION-10, DECISION-11; label text: ASSUMPTION-25.)

AC-002-21 (REQ-002-1)
Given the inline code span `astro.config.mjs` in the first paragraph of `/blog/hola-mundo/` and of `/en/blog/hello-world/` (ASSUMPTION-12), in both themes
When a visitor opens the post
Then the rendered inline code element has a computed font family whose first entry is IBM Plex Mono, at 15px with a 24px line height and weight 400 (the `code` type style in `tokens.css`)
And the check fails if the inline code span is not found, so it cannot pass vacuously
(Source: README, Typography: "`code` for code blocks, inline code and every number in a table". The README sets no background, padding, border or colour for inline code; see ASSUMPTION-27.)

## Assumptions

- ASSUMPTION-1: the site imports `design-system/tokens.css` directly (it does not copy it) and uses its type style classes instead of restating sizes. Without an override, `<html>` has no `data-theme` and the `prefers-color-scheme` block in `tokens.css` picks the theme. An explicit choice sets `data-theme="paper"` or `data-theme="ink"` on `<html>`, which wins over the system. Reversible.
- ASSUMPTION-2 (revised after the owner added the `prefers-color-scheme` block to `tokens.css`): following the system, including live changes, is done entirely by CSS, with no JavaScript. A small inline, render-blocking script in `<head>` does only two things: it applies a stored choice by setting `data-theme` before the body is parsed, and it gets the toggle ready. Without JavaScript the site follows the system and the toggle stays hidden (`hidden` attribute, removed by the script), so no-JS visitors never see a dead control. The theme stylesheet must load render-blocking from `<head>` so the system theme is in place before the first paint.
- ASSUMPTION-3: the choice is stored in `localStorage` under a single key (proposed: `theme`) with the value `paper` or `ink`. Any other stored value is ignored and treated as "no choice". No cookies, because a cookie would be sent to the server.
- ASSUMPTION-5: the theme toggle is a text button (no icon, per "No icon set") placed at the end of the header navigation after the language switch. It looks like a navigation item (`label`, `--ink-muted`, `--ink` on hover, no fill, square corners) and has the README focus outline. Its visible text and accessible name are a constant `theme.toggle` string in `src/lib/i18n.ts` ("Tema oscuro" / "Dark theme"); its state is shown with `aria-pressed`. While no choice is stored, activating it switches to the opposite of the theme currently shown.
- ASSUMPTION-8: post titles use `display` (or `h1` below 640px) and page titles use `h1`, all inside an `<h1>` element (a single `<h1>` per page, which the existing DSL's `title()` relies on). The home title is the name "Rodrigo Adones" in Newsreader 500, as "Name and logo" requires.
- ASSUMPTION-9: the text column sits on the left page margin and is not centred on wide screens ("Align everything to a left edge"). The header aligns to the same left edge.
- ASSUMPTION-11: the site header is separated from the content by a `hairline` rule in `rule`, and post list items by `hairline` rules. No boxes or cards.
- ASSUMPTION-12 (confirmed by the owner after review 1, DECISION-13; fixture revised after reviews 1 and 2): there is no real post with code, section headings or inline links yet, so the published placeholder posts `src/content/blog/es/hola-mundo.md` and `src/content/blog/en/hello-world.md` are the acceptance fixtures. They must stay until real posts take over that role. Each keeps `tags: [delivery]`. The full body of each, in this order. The first paragraph is the existing one plus one sentence with an inline code span, added after review 2:

  Spanish (`hola-mundo.md`):

  ````md
  Este es un artículo de ejemplo. Se reemplazará por contenido real. La configuración vive en `astro.config.mjs`.

  ## Qué mido

  Lee [el blog](/blog/).

  ```ts
  // Tiempo de entrega en días
  const leadTime = 4;
  const unit = 'días';
  ```

  ```text
  tiempo de entrega: de 9 a 4 días
  ```

  ```
  pnpm build
  ```
  ````

  English (`hello-world.md`):

  ````md
  This is a sample post. It will be replaced with real content. The configuration lives in `astro.config.mjs`.

  ## What I measure

  Read [the blog](/en/blog/).

  ```ts
  // Lead time in days
  const leadTime = 4;
  const unit = 'days';
  ```

  ```plaintext
  lead time: from 9 to 4 days
  ```

  ```
  pnpm build
  ```
  ````

  The Spanish comment and string are in Spanish, so the post stays in one language (README, Content fundamentals). Identifiers and the command are code, not prose, and are the same in both. The Spanish post uses `text` and the English one `plaintext`, so both explicit plain-text spellings are covered by an acceptance test; `txt` is covered by the unit test of the label function. The fixture text avoids characters outside the Latin font subset (for example `→`). The inline code span is a file name, the same in both languages, and it appears nowhere else in the posts, so tests cannot confuse it with text inside a code block.

- ASSUMPTION-13: the code block label shows only the fence language in uppercase (`TS`). File names ("DEPLOY.YML") would need a Markdown meta syntax and are deferred.
- ASSUMPTION-14: fonts are WOFF2 files committed to the repo (or taken from an npm package at build time) and served from the site's origin, with `font-display: swap`, a `preload` only for Newsreader 400 normal, and the Latin subset, which covers Spanish (á, é, í, ó, ú, ñ, ¿, ¡). Characters outside the subset fall back to the next font in the token stack. The SIL OFL licence files are shipped alongside the fonts. Downloading files at build time is not a request "from the site", because visitors' browsers never contact a third party. (Partly superseded: DECISION-8 replaces the static Newsreader weights with variable files and moves the preload to the roman variable file. DECISION-9 adds IBM Plex Mono 400 italic.)
- ASSUMPTION-15: `<html>` declares `color-scheme: light dark` while following the system, and `light` or `dark` to match an explicit `data-theme`, so native scrollbars and controls match the theme.
- ASSUMPTION-16: theme resolution (stored value + system preference → theme, and the next theme on toggle) and kicker formatting live as pure functions in `src/lib/`, covered by unit and mutation tests. The inline script and the toggle are plain scripts, not a React island, because they must run before first paint and need no React.
- ASSUMPTION-17: superseded after review 1 by DECISION-12.
- ASSUMPTION-25 (after review 1): the label of an explicit plain-text fence follows the same rule as every other label (ASSUMPTION-13): the fence identifier as written, set in `label` and so uppercased by CSS. `text` reads "TEXT", `txt` reads "TXT" and `plaintext` reads "PLAINTEXT". It is not translated, because it names a code format, like "TS", rather than being prose, and the Markdown highlighter does not know the post's language. Reversible: a single normalised label (for example "TEXT" for all three) is a one-line change in the label function.
- ASSUMPTION-26: accepted by the owner; now DECISION-14.
- ASSUMPTION-27 (after review 2): the README gives inline code only its type (`code`). So inline code gets the `code` type style and nothing else: no background, no padding, no border, no radius, and the colour inherited from the surrounding text (`--ink` in a paragraph, `--signal` inside a running-text link). This is the most restrained option: it adds no surface or box, which "Editorial calm" and "no boxes" favour, and it spends no colour. If inline code later needs a ground, `paper-raised` (as on code blocks) would be the natural proposal for a person. Like ASSUMPTION-18 and DECISION-14, applying `code` to Markdown output that cannot take the `.code` class may restate its values, with tokens only and a sync comment.

## Decisions

- DECISION-1 (was ASSUMPTION-4 / open question 1; owner, 2026-12-10): links follow the new "Links and focus" section of `design-system/README.md`. AC-002-15 encodes it; DECISION-5 covers the link kinds the rule does not name.
- DECISION-2 (was the second open question, ASSUMPTION-5; owner, 2026-12-10): the toggle has two states (`paper` / `ink`), with no third "follow the system" state. Once a visitor overrides, the only way back to following the system is clearing site data. The owner accepted this.
- DECISION-3 (was ASSUMPTION-6 and ASSUMPTION-7 / open question 3; owner, 2026-12-10): the post kicker's pillar is the post's first `tag` (date only when there are no tags), and the kicker on non-post pages (home, about, blog index, not-found) is the domain "rodrigoadones.com". Both strings and the date come from `src/lib/i18n.ts` and the existing `formatDate`; uppercase is applied with CSS. No frontmatter field is added.
- DECISION-4 (was ASSUMPTION-10; owner, via README, 2026-12-10): narrow-screen margins and the post title size follow the README: `space-16` from 1024px, `space-8` from 640px to 1023px, `space-4` below 640px, and the post title in `h1` below 640px.
- DECISION-5 (was ASSUMPTION-4 / the second-round open question; owner confirmed with "ok, I confirm the assumptions", 2026-12-10): for the links "Links and focus" does not name, post-list titles (blog index and home) keep their serif type in `--ink`, underlined (1px, offset 3px), with no change on hover. The home page's standalone link to the blog (`blog-link`) is styled as a navigation link (`label`, `--ink-muted`, `--ink` on hover, no underline). Neither one is `signal`, so the signature rule stays the only red element that counts toward the budget.

Owner's answers to the architect's plan questions (2026-12-10, verbatim): "about the blocker, proced with option A. Answering your questions: 1. proced 2. use variable 3. ok". The numbered answers are read as the plan's decisions 2, 3 and 4 (decision 1 was the blocker), which is how the coordinator relayed them.

- DECISION-6 (prerequisite P1; owner: "about the blocker, proced with option A"): option A. Rodrigo will change `harness/scripts/design-lint.mjs` himself so that `font-family` with a literal "Newsreader" or "IBM Plex Mono" is accepted only inside `@font-face` blocks. P1 stays a prerequisite of T1 until that change is merged.
- DECISION-7 (fonts in `public/fonts/`; owner: "1. proced"): approved. The implementer may write the font files and licence texts in `public/fonts/` for T1.
- DECISION-8 (variable Newsreader; owner: "2. use variable"): Newsreader is served as two variable WOFF2 files, roman and italic, Latin subset, carrying both the `wght` and `opsz` axes. Each is declared with a `font-weight` range and uses automatic optical sizing. They replace the six static files. The preload is the roman variable file. AC-002-16 wording was adjusted to match (see Log).
- DECISION-9 (IBM Plex Mono italic; owner: "3. ok"): IBM Plex Mono 400 italic is loaded for code comments, replacing the synthesised oblique. It replaces ASSUMPTION-21. AC-002-16 now lists it.

Owner's answers to the questions in review 1 (`reports/review/F-002.md`), verbatim: "1. no label 2. ok 3. as a test", and then, on plain-text fences: "lets labeled". Read in the order the review lists its questions (ASSUMPTION-12, ASSUMPTION-17, ASSUMPTION-22), as the coordinator relayed them: 1 is the fence with no language, 2 is the Blog link while reading a post, 3 is the placeholder posts.

- DECISION-10 (was ASSUMPTION-22, no-language half; owner: "1. no label"): a code fence with no language gets no label.
- DECISION-11 (was ASSUMPTION-22, plain-text half; owner: "lets labeled"): explicit `text`, `txt` and `plaintext` fences get a label like every other fence. The label text is ASSUMPTION-25. AC-002-20 covers both halves.
- DECISION-12 (was ASSUMPTION-17; owner: "2. ok", with the review's suggestion): Blog keeps the active (`--ink`) styling while reading a post, but `aria-current="page"` goes only on an exact page match (Home on the home pages, Blog on the blog indexes, About on the about pages). On post routes no navigation link has any `aria-current` attribute. Omitting it, rather than using `aria-current="true"`, was chosen because it is the most conservative option: no screen-reader announcement that following the link would contradict. The visual active state is a class, not an ARIA state. Nothing is current on the not-found page, and the language switch is never current.
- DECISION-13 (confirms ASSUMPTION-12; owner: "3. as a test"): the published placeholder posts stay as the acceptance fixtures, with the revised content in ASSUMPTION-12. Replacing their copy later needs coordinated test edits.

Owner's reply to review 2 (`reports/review/F-002.md`, "approve with changes"), verbatim: "fix them". On ASSUMPTION-26, which he accepted when he approved the revision after review 1, verbatim: "I am ok".

- DECISION-14 (was ASSUMPTION-26; owner: "I am ok"): Markdown `##` headings in post bodies cannot take the `.h2` class, so `.prose h2` restates the `.h2` values from `tokens.css` (Newsreader via `var(--font-serif)`, 28px/34px, weight 500), with a comment to keep the two in sync. Keeping those values in two places is accepted until the design system offers type styles usable outside classes (log proposal (c)).
- DECISION-15 (implementation level, review 2 finding 4; owner: "fix them"): an author-written `no-language` fence identifier is an explicit identifier like any other, so it is labelled "NO-LANGUAGE" (the identifier as written, uppercased by CSS, per ASSUMPTION-25). Whether a fence had an identifier at all must be tracked apart from the language passed to the highlighter, through a marker an author cannot write as a fence identifier (for example a separate property or data attribute set by the Markdown plugin, not a language alias). An author cannot then collide with it. DECISION-10 still holds: only a fence with no identifier gets no label. One regression unit test covers both inputs, a fence with no identifier (no label) and a fence written as `no-language` (label "NO-LANGUAGE"). No AC is added: this is a robustness case of AC-002-20, and a `no-language` fixture block would only add noise to the placeholder posts.

## Open questions

None.

## Tasks

Every task must leave `pnpm verify:quick` green, including `pnpm design:check`, and must not break AC-001-1 to AC-001-6 (the `lang-switch`, `blog-link`, `post-link` and `not-found` hooks stay).

- [x] T1: self-hosted fonts: font files, licences, `@font-face` declarations with `font-display: swap`, and a preload for the Newsreader roman variable file (covers AC-002-16; needs P1, DECISION-6 to DECISION-9)
- [x] T2: global base styles: import `tokens.css` render-blocking, apply the type styles (including the post title in `h1` below 640px), the colours, the hairline separators, square corners, and the left-aligned 680px column with the README's three margin steps (covers AC-002-1, AC-002-2, AC-002-3, AC-002-4, AC-002-18)
- [x] T3: links and focus: running-text, navigation (with `aria-current`) and post-list link styles, the 2px `ink` focus outline on every link and control, and the fixture paragraph links (covers AC-002-15)
- [x] T4: page and post headers: a pure kicker formatter in `src/lib/`, the kicker strings in `i18n.ts`, the signature rule above the kicker on every page and post header, and `tags: [delivery]` on the two fixture posts (covers AC-002-12, AC-002-13, AC-002-17)
- [x] T5: theme: a pure resolver in `src/lib/`, the system theme through `tokens.css` with no script, and an inline head script that applies a stored choice before the body is parsed (covers AC-002-5, AC-002-6, AC-002-9, AC-002-19)
- [x] T6: theme toggle: an accessible button in the header with the `theme.toggle` i18n string in both languages, hidden without JS, `aria-pressed` kept in sync (including after live system changes), persistence in `localStorage`, and safe fallback when storage is unavailable (covers AC-002-7, AC-002-8, AC-002-10, AC-002-11)
- [x] T7: code blocks: switch Markdown highlighting in `astro.config.mjs` to monochrome token-driven output (no inline colours), add the language label, add the fixture block to the two fixture posts, and apply the block styles (covers AC-002-14, AC-002-17, AC-002-18)

Revision after review 1 (redo; the test-author first updates the tests for AC-002-1, AC-002-14 and AC-002-15 and writes the one for AC-002-20):

- [x] T2-R1 (redoes part of T2): Markdown `##` headings in post bodies render with the `h2` type style, 28px/34px, weight 500, in both themes; the `## Qué mido` / `## What I measure` headings are added to the fixtures (covers AC-002-1)
- [x] T3-R1 (redoes part of T3): `aria-current="page"` only on an exact page match, with no `aria-current` on post routes, keeping the Blog link's active styling there (covers AC-002-15)
- [x] T7-R1 (redoes part of T7): the inner `<code>` and its tokens inherit the block's `code` typography (IBM Plex Mono 15px/24px); explicit `text`, `txt` and `plaintext` fences are labelled with their identifier, a fence with no language gets no label; the fixture comment and string are translated in the Spanish post, and the `text`, `plaintext` and no-language fixture blocks are added (covers AC-002-14, AC-002-20)

Revision after review 2 (redo; the test-author first tightens the tests for AC-002-9 and AC-002-16 and writes the one for AC-002-21):

- [x] T7-R2 (redoes part of T7): inline Markdown code in post bodies gets the `code` type style (IBM Plex Mono 15px/24px, weight 400) and nothing else (ASSUMPTION-27); the `astro.config.mjs` sentence is added to the first paragraph of both fixture posts (ASSUMPTION-12); the omitted-language marker no longer collides with an author-written `no-language` identifier, with one regression unit test for both inputs (DECISION-15) (covers AC-002-21, AC-002-20)

Revision after review 3 (implementation only; the test-author's AC-002-15 visited-link fix is recorded in the log):

- [x] T7-R3 (redoes part of T7): an author-written `no-language` fence keeps the "NO-LANGUAGE" caption through the real Markdown pipeline, by recording the identifier as written in a meta header the author cannot forge; end-to-end unit tests through the Markdown processor (DECISION-15) (covers AC-002-20)

Revision after review 4 (implementation only; the test-author's AC-002-9 and AC-002-4 fixes are recorded in the log):

- [x] T7-R4 (redoes part of T7): fences that Astro excludes from highlighting (`math`) get the same `code-block` wrapper, monochrome styling and caption as every other fence; covered by end-to-end unit tests (REQ-002-11) (covers AC-002-14, AC-002-20)

## Plan

Architect, 2026-12-10. The plan builds on F-001: `Base.astro` (head, header, nav), the page components in `src/components/pages/`, `PostList.astro`, `src/lib/i18n.ts` and `src/lib/posts.ts`, and the DSL/driver split in `tests/acceptance/`. Decisions that are hard to reverse are in ADR 0002 (code highlighting) and ADR 0003 (theme application).

### Prerequisite P1 (blocks T1): decided, waiting for Rodrigo's lint change

`harness/scripts/design-lint.mjs` (protected) rejects any `font-family:` in `src/` whose value is not `var(--font-serif)`, `var(--font-mono)` or `inherit`. That includes the `font-family: "Newsreader"` an `@font-face` rule needs.

**Decision (DECISION-6): option A.** Rodrigo will change the lint himself so that `font-family` with a literal `"Newsreader"` or `"IBM Plex Mono"` is accepted only inside `@font-face { … }` blocks. Every other rule stays as it is. The rejected alternatives were putting the fonts in `design-system/` (option B) and moving the CSS outside `src/` to escape the lint.

P1 remains a prerequisite until that lint change is merged. T1 cannot finish (its `pnpm design:check` would fail) before then. T2 to T7 do not depend on P1. Once the change lands, check that a `font-family: "Newsreader"` outside `@font-face` is still rejected, so the exception is no wider than intended.

### T1: self-hosted fonts (AC-002-16)

- **Location (DECISION-7):** `public/fonts/`. The implementer may write the font files and licence texts there.
- **Files:** five Latin-subset WOFF2 files:
  - `newsreader-latin-variable-normal.woff2` and `newsreader-latin-variable-italic.woff2` (DECISION-8): variable, with both the `wght` and `opsz` axes. Take them from Fontsource's `@fontsource-variable/newsreader`, using the files that carry the optical-size axis as well as weight, not the weight-only ones.
  - `ibm-plex-mono-latin-400-normal.woff2`, `ibm-plex-mono-latin-500-normal.woff2` and `ibm-plex-mono-latin-400-italic.woff2` (DECISION-9): static, from `@fontsource/ibm-plex-mono`.

  Take each file once, at one pinned version, from the package unpacked in a scratch directory, and rename it to the stable names above. Do not add the packages as dependencies. Write the source package, version and original file name of each file in a comment at the top of `fonts.css`.

- **Licences:** `public/fonts/OFL-Newsreader.txt` and `public/fonts/OFL-IBMPlexMono.txt` (SIL OFL 1.1, copied from the same packages). They are served next to the fonts, which satisfies OFL §2 whatever metadata the subsetter kept (ASSUMPTION-14).
- **`@font-face` in `src/styles/fonts.css`:** five rules, each with `font-family` "Newsreader" or "IBM Plex Mono" (the exact names in the token stacks), `src: url('/fonts/…woff2') format('woff2')`, `font-display: swap`, and the Fontsource Latin `unicode-range`.
  - **Newsreader, two rules (roman and italic):** `font-style` normal or italic, and `font-weight` set to the file's real `wght` axis range as a range (for example `font-weight: 200 800`; read it from the Fontsource CSS for that version, do not guess). The range covers 400, 500 and 600 with one file. Optical sizing is automatic: `font-optical-sizing: auto` is the browser default, so it needs no declaration and no `font-variation-settings`. `display` titles then get the display cut and `body` text the text cut.
  - **IBM Plex Mono, three rules:** 400 normal, 500 normal and 400 italic, each with a single weight.

  Spanish (á é í ó ú ñ ü ¿ ¡) and `·` are inside the Latin range. Anything outside it falls back to the next font in the stack.

- **Preload:** only the Newsreader roman variable file, which every page uses for body text. In `Base.astro` `<head>`: `<link rel="preload" href="/fonts/newsreader-latin-variable-normal.woff2" as="font" type="font/woff2" crossorigin>`. `crossorigin` is required for font preloads even on the same origin, and the href must match the `@font-face` URL exactly.
- **Italic code comments:** with IBM Plex Mono 400 italic loaded (DECISION-9), they use the real italic, not a synthesised oblique.
- **Third-party requests:** none are added. Nothing in the site references Google Fonts or any CDN.
- **README:** its font list ("Load Newsreader at 400, 500 and 600 (with italics) and IBM Plex Mono at 400 and 500") no longer describes what the site loads. Updating it is Rodrigo's to do (proposal in the log). Until then this plan, DECISION-8 and DECISION-9 take precedence for the site.

### T2: tokens and global base styles (AC-002-1, AC-002-2, AC-002-3, AC-002-4, AC-002-18)

- **How `tokens.css` is imported:** `src/styles/global.css` starts with `@import '../../design-system/tokens.css';`, then `@import './fonts.css';` and the site partials. `Base.astro` imports `../styles/global.css` in its frontmatter. Astro/Vite bundles it into a render-blocking stylesheet in `<head>` (a `<link>`, or an inline `<style>` for small sheets; both block rendering). `tokens.css` is never copied (ASSUMPTION-1). The partials are named by concern: `base.css`, `layout.css`, `links.css`, `header.css`, `code.css`.
- **Colours:** `html` and `body` get `background-color: var(--paper)`, and `body` gets `color: var(--ink)`. Metadata (post dates in lists, kickers) uses `var(--ink-muted)`. `color-scheme: light dark` on `:root`, `light` under `[data-theme="paper"]` and `dark` under `[data-theme="ink"]` (ASSUMPTION-15). No transitions on colour, so computed values are final as soon as they change.
- **Type:** `<body class="body">`, so every paragraph inherits the `body` style. Titles get the token classes on the element: page titles `<h1 class="h1">`, the post title `<h1 class="display post-title">`, section headings `<h2 class="h2">`, kickers and navigation `class="label"`. Site CSS adds only what `tokens.css` lacks: `.label { text-transform: uppercase; }` and margin resets.
- **Post title below 640px:** CSS cannot swap a class, so one media query, `@media (max-width: 639.98px) { .post-title { … } }`, restates the `h1` values (40px/46px, weight 500, `letter-spacing: normal`). It carries a comment pointing to `.h1` in `tokens.css` (ASSUMPTION-18).
- **Layout:** `body` padding-inline is `var(--space-4)`, `var(--space-8)` from 640px and `var(--space-16)` from 1024px. Header and `main` share one left edge, the text column is `max-width: 680px` (a literal from the README, not a token), and text is left-aligned. `overflow-wrap: anywhere` on the column, and `overflow-x: auto` on code blocks only, so the page never scrolls sideways. Section gaps use `var(--space-8)` and block padding `var(--space-4)`.
- **Rules and shape:** a `var(--hairline) solid var(--rule)` bottom border on the header, and the same rule between post-list items (ASSUMPTION-11). Corners `var(--radius-0)` everywhere except code blocks. No shadows and no gradients.

### T3: links and focus (AC-002-15)

- **Running text:** `.prose a` (Markdown post body, about content, the not-found paragraph) is `color: var(--signal)`, `text-decoration: underline`, `text-decoration-thickness: var(--hairline)`, `text-underline-offset: 3px`. On `:hover` the colour is `var(--ink)`. There is no `:visited` rule, so visited links look the same.
- **Navigation:** `.nav a` and the theme toggle use `label`, `var(--ink-muted)`, no underline and `--ink` on hover. `[aria-current="page"]` is `--ink`. `Base.astro` takes a new `section?: 'home' | 'blog' | 'about'` prop from each page and sets `aria-current="page"` on the matching nav link. The home pages pass `home`, blog indexes and posts `blog`, the about pages `about`. The not-found page passes nothing, and the language switch never gets `aria-current` (ASSUMPTION-17). **Revised after review 1 (DECISION-12):** the active styling still follows `section`, but `aria-current="page"` is set only on an exact page match, so posts get the Blog styling and no `aria-current`.
- **Post-list titles** (DECISION-5): `--ink`, serif, underlined with a 1px line offset 3px, and no change on hover. **Home `blog-link`:** styled as a navigation link.
- **Focus:** `:where(a, button, [tabindex]):focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }`. It is never removed, and the focusable `<pre>` gets it too.
- **The nav landmark name:** it moves from the hardcoded `aria-label="principal"` to a new i18n key `nav.label`. The convention requires this; no AC depends on it.

### T4: page and post headers (AC-002-12, AC-002-13, AC-002-17)

- **`src/components/PageHeader.astro`:** props `kicker` (slot or string), `title` and `variant: 'page' | 'post'`. Markup, in order:
  1. `<span class="signature-rule" data-testid="signature-rule" aria-hidden="true">`: `display: block`, `inline-size: 48px` (README literal), `block-size: var(--signature-rule)`, `background-color: var(--signal)`, `border-radius: var(--radius-0)`, `margin-block-end: var(--space-2)` (ASSUMPTION-20).
  2. `<p class="label kicker" data-testid="kicker">` in `--ink-muted`, `margin: 0 0 var(--space-1)`.
  3. `<h1>`, with `margin-top: 0` so the gap between kicker and title is exactly `space-1`.
- **Used by:** home, about, blog index, not-found and post pages. The not-found `<h1>` keeps `data-testid="not-found"`, and every page keeps a single `<h1>`.
- **Kicker text:** pages use `t(locale, 'kicker.site')` ("rodrigoadones.com"). Posts use `postKicker()` (below), rendered as `<time datetime="…">{date}</time>` and, when there is a pillar, `· {pillar}`. Uppercase comes from CSS, so the rendered text (`innerText`) reads "8 DE DICIEMBRE DE 2026 · DELIVERY".
- **The old "Publicado el …" paragraph** under the post title is removed: the kicker now carries the date. The `post.published` key is removed with it (ASSUMPTION-19).
- **Signal budget:** the signature rule and running-text links are the only places `--signal` is used anywhere in site CSS.

### T5: theme resolution before first paint (AC-002-5, AC-002-6, AC-002-9, AC-002-19)

See ADR 0003.

- **System theme:** CSS only, through the `prefers-color-scheme` block in `tokens.css`. Nothing sets `data-theme` unless a valid choice is stored.
- **Head script:** a classic inline script (`<script is:inline define:vars={{ key: THEME_STORAGE_KEY }}>`) placed in `Base.astro` `<head>` right after the `meta` tags and before any stylesheet or preload. In full:

  ```js
  try {
    var t = localStorage.getItem(key);
    if (t === 'paper' || t === 'ink') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
  ```

  It runs before the parser reaches `<body>`, so AC-002-9 holds by construction. It never writes `data-theme` for "no choice".

- **No JavaScript:** `<noscript><style>.theme-toggle { display: none; }</style></noscript>` in `<head>` (ASSUMPTION-2 as revised by ASSUMPTION-24 below). The theme still follows the system through CSS.

### T6: theme toggle (AC-002-7, AC-002-8, AC-002-10, AC-002-11)

- **`src/components/ThemeToggle.astro`**, rendered in the nav after the language switch:
  `<button type="button" id="theme-toggle" class="theme-toggle label" data-testid="theme-toggle" aria-pressed="false">{t(locale, 'theme.toggle')}</button>`.
  CSS resets the button to look like a nav item: no background or border, padding 0, `--ink-muted`, `--ink` on hover, square corners and `cursor: pointer`. Its `display` rule must not override the `<noscript>` rule (equal specificity, and the `<noscript>` style comes later in the source).
- **Script:** a bundled `<script>` in the component, which is a deferred module. It calls `initThemeToggle()` from `src/lib/theme-toggle.ts` with the real `document.documentElement`, the button, `matchMedia('(prefers-color-scheme: dark)')` and a `() => window.localStorage` getter. On init it sets `aria-pressed` from the theme shown. On click it switches `data-theme` to `nextTheme(shown)`, tries to store the new value, and updates `aria-pressed`. On a system change it updates `aria-pressed` while `data-theme` is absent (AC-002-6).
- **Keyboard:** Enter and Space work natively on `<button>`. The accessible name is the constant visible text (ASSUMPTION-5).

### T7: code blocks (AC-002-14, AC-002-17, AC-002-18)

See ADR 0002. The only change to `astro.config.mjs`:

```js
import { codeTheme, codeTransformer } from './src/lib/code.ts';
// …inside defineConfig:
markdown: {
  shikiConfig: { theme: codeTheme, transformers: [codeTransformer()] },
},
```

- **Theme:** `codeTheme` (no colours) marks keyword scopes bold and comment scopes italic, and resets `keyword.operator` and punctuation to normal.
- **Transformer:** `codeTransformer()` strips every inline `style` (on the `<pre>`, including Astro's `overflow-x: auto`, and on the token spans). It maps the token's font-style flag to `code-keyword` or `code-comment`, adds `code` to the `<pre>` classes, and keeps `tabindex="0"` and `data-language`. It wraps the result as `<figure class="code-block" data-testid="code-block"><figcaption class="label code-label" data-testid="code-label">ts</figcaption><pre …>…</pre></figure>`, with no figcaption for `plaintext` or a fence without a language (ASSUMPTION-22). **Revised after review 1:** only a fence without a language has no figcaption (DECISION-10, DECISION-11, ASSUMPTION-25).
- **Fallback:** if the Shiki `root` hook cannot replace the `<pre>` with a `<figure>` under Sätteri, the wrapping moves to a Sätteri `hastPlugins` entry (`ctx.wrapNode`) in the same `markdown` block. Record that in the log.
- **CSS (`code.css`):** `.code-block { margin: 0; }` (same edges as the paragraphs). `pre` gets `background-color: var(--paper-raised)`, `border: var(--hairline) solid var(--rule)`, `border-radius: var(--radius-sm)`, `padding: var(--space-4)`, `color: var(--ink)` and `overflow-x: auto`. `.code-keyword { font-weight: 500; }`, `.code-comment { color: var(--ink-muted); font-style: italic; }`. The label gets `margin-block-end: var(--space-2)` and `--ink-muted`.
- **Fixture block:** added to the two fixture posts (below).
- **Out of scope:** inline `code` and Markdown `##` headings inside posts are not styled by F-002 (no fixture uses them). Proposal in the log. **Revised after review 1:** Markdown `##` headings are now in scope (AC-002-1, T2-R1), and the inner `<code>` must carry the block typography (AC-002-14, T7-R1). Inline `code` stays out of scope. **Revised after review 2:** inline `code` is now in scope too (AC-002-21, ASSUMPTION-27, T7-R2).

### Pure functions in `src/lib/` and their unit tests

All of these are mutation-tested by `pnpm mutation` (`src/lib/**/*.ts`).

- **`src/lib/theme.ts`:** `Theme = 'paper' | 'ink'`, `THEMES`, `THEME_STORAGE_KEY = 'theme'`, `parseStoredTheme(raw: unknown): Theme | null`, `resolveTheme(stored: Theme | null, systemDark: boolean): Theme`, `nextTheme(t: Theme): Theme`, `isPressed(t: Theme): boolean` (true for `ink`), `readStoredTheme(getStorage)` and `storeTheme(getStorage, t): boolean`. The last two take a getter, so a throwing `localStorage` property and a throwing `getItem`/`setItem` can both be simulated.
  Tests (`tests/unit/theme.test.ts`):
  - only the exact `paper` and `ink` parse; `Ink`, `" ink"`, `dark`, `""`, `null` and numbers do not;
  - the four stored/system combinations resolve correctly;
  - property: a stored theme always wins over the system;
  - property: `nextTheme` is an involution and never returns its input;
  - `isPressed` for both themes;
  - read and store return `null`/`false` and do not throw when the getter throws or when `getItem`/`setItem` throws;
  - `storeTheme` writes exactly key `theme`.
- **`src/lib/theme-toggle.ts`:** `initThemeToggle({ root, button, media, getStorage })`. Its DOM is minimal and injected (`getAttribute`/`setAttribute`/`addEventListener`, `matches` plus a change listener), so the tests need no jsdom.
  Tests (`tests/unit/theme-toggle.test.ts`) use fakes:
  - the initial `aria-pressed` for system light and dark, and for stored `ink` and `paper`;
  - a click switches `data-theme`, stores the value and flips `aria-pressed`, in both directions;
  - a click with storage that throws still switches and does not throw;
  - a system change with no `data-theme` updates `aria-pressed`; with `data-theme` set it leaves it alone;
  - init never sets `data-theme`.
- **`src/lib/kicker.ts`:** `LABEL_SEPARATOR = ' · '`, `joinLabel(parts: string[]): string` (drops blank parts), and `postKicker({ pubDate, tags }, locale): { date: string; pillar: string | null }` (pillar = first non-blank tag, DECISION-3; date from `formatDate`).
  Tests (`tests/unit/kicker.test.ts`):
  - with tags `[delivery]` the result is "8 de diciembre de 2026" / "December 8, 2026" plus `delivery`;
  - only the first tag is used;
  - no tags or a blank first tag gives `null`;
  - the separator is exactly U+00B7 with one space on each side;
  - property: `joinLabel` never starts or ends with the separator and never doubles it.
- **`src/lib/code.ts`:** `codeTheme`, `codeLabel(lang?: string): string | null` (null for `plaintext`, `text`, `txt` and blank; otherwise the fence identifier as written; **revised after review 1:** null only for a blank or missing language, and `text`, `txt` and `plaintext` return the identifier as written, per ASSUMPTION-25), `tokenClass(fontStyle: number): 'code-keyword' | 'code-comment' | null`, and `codeTransformer()`.
  Tests (`tests/unit/code.test.ts`):
  - the `codeLabel` and `tokenClass` tables;
  - the transformer hooks on hand-built hast: styles removed, classes added, figure and figcaption built, no figcaption for `plaintext`;
  - one test that runs the real Shiki highlighter with `codeTheme` and `codeTransformer()` on the fixture snippet and asserts that the output has no `style` attribute anywhere, that `const` carries `code-keyword`, that `=` does not, that both comment tokens carry `code-comment`, and that the string carries no class. This test needs `shiki` as a devDependency pinned to the version Astro resolves (4.6.1 today), which also types the transformer as `ShikiTransformer`.
- **`tests/unit/i18n.test.ts`:** new key values in both locales, and both locales have the same key set.

### i18n keys (`src/lib/i18n.ts`)

| Key            | es                  | en                  |
| -------------- | ------------------- | ------------------- |
| `theme.toggle` | `Tema oscuro`       | `Dark theme`        |
| `kicker.site`  | `rodrigoadones.com` | `rodrigoadones.com` |
| `nav.label`    | `Principal`         | `Main`              |

Removed: `post.published` (ASSUMPTION-19).

### Fixture changes (ASSUMPTION-12)

**Revised after review 1:** the full fixture text now lives in ASSUMPTION-12 (section headings, the translated Spanish comment and string, and the `text`, `plaintext` and no-language blocks). It takes precedence over the list below.

- `src/content/blog/es/hola-mundo.md`: add `tags: [delivery]`. Body: the current paragraph, then `Lee [el blog](/blog/).`, then the `ts` fence from ASSUMPTION-12.
- `src/content/blog/en/hello-world.md`: add `tags: [delivery]`. Body: the current paragraph, then `Read [the blog](/en/blog/).`, then the same fence.
- `src/content/blog/es/segundo-articulo.md` and `borrador.md`: unchanged (no tags, so the kicker shows only the date).
- Titles and dates do not change, so AC-001-3 and AC-001-4 are unaffected.

### Test hooks and DSL capabilities (for the test-author)

The test-author does not read `src/`, so the plan fixes these hooks for the implementer.

- **Kept:** `lang-switch`, `blog-link`, `post-link`, `post-list` and `not-found`.
- **New `data-testid`s:** `theme-toggle`, `signature-rule`, `kicker`, `code-block`, `code-label`, and `running-text`. `running-text` marks every container whose links are running-text links: the post body, the about content and the not-found paragraph.
- **Found by role:** header (`banner`), `navigation`, `main` and the single `h1`.

New capabilities, in business language (`tests/acceptance/dsl/`, with the mechanics in `driver/browser.ts`):

- **Environment:**
  - `systemPrefers('dark' | 'light' | 'no-preference')`, through `page.emulateMedia`, which also fires live `matchMedia` changes;
  - `withoutJavaScript()`, a fresh context with `javaScriptEnabled: false`;
  - `deviceStorageRefused()`: an init script, run before any page script, that makes the `localStorage` getter and `getItem`/`setItem` throw;
  - `storedTheme()` and `rememberTheme(theme)`, which read and write `localStorage['theme']` (`rememberTheme` is only for setup);
  - `atViewport(width)` and `reload()`.
- **Theme:**
  - `activeTheme()`: `'paper'`, `'ink'` or `'unknown'`, from the computed `body` background and text colours compared with values parsed from `design-system/tokens.css` (a small DSL helper reads that file and never touches `src/`);
  - `themeAttribute()`;
  - `themeAttributeWhenBodyAppeared()` and `themeAttributeWasEverSet()`: an init script with a `MutationObserver` on `document` records the `data-theme` value at the moment `<body>` is inserted, and any later change;
  - `consoleErrors()`, from page errors plus `console.error`.
- **Toggle:**
  - `themeToggle()` returns `{ visible, role, name, pressed }`;
  - `activateThemeToggle('click' | 'Enter' | 'Space')`;
  - `tabUntilFocused('theme toggle' | <link>)` and `focusRing(target)`, which returns the outline style, width, colour and offset.
- **Type and colour:**
  - `typographyOf('body paragraph' | 'post title' | 'page title' | 'section heading' | 'kicker' | 'navigation item')` returns family, size, line height, weight, transform and letter spacing;
  - `metadataColour()` reads the post-list dates.
- **Layout:**
  - `textColumn()` returns width, left edge and `text-align`;
  - `headerLeftEdge()` and `scrollsHorizontally()`.
- **Headers:**
  - `signatureRules()`: count, size, background colour and radius;
  - `headerStack()`: the vertical order and gaps of rule, kicker and title;
  - `kickerText()`, the rendered `innerText`, so CSS uppercase applies.
- **Code:**
  - `codeBlock()`: background, border, radius, padding, font and edges;
  - `codeToken(text)`: colour, weight and style, matched by trimmed text, because Shiki may merge a trailing space into a token;
  - `coloursInsideCodeBlock()`, `codeLabel()` and `paragraphEdges()`.
- **Links:**
  - `runningTextLinks()`, `navigationLinks()` (including `aria-current`), `postListTitleLinks()` and `homeBlogLink()`, each returning colour, decoration, thickness and offset, with `hover(target)` for the hover state.
  - Visited state: Chrome's `getComputedStyle` always reports the unvisited style for privacy, so "visited looks the same" can only be observed from pixels. Visit the target, come back, and compare a screenshot crop of the link with the unvisited crop.
- **Budget and bans:**
  - `elementsUsingSignal()`: every element, outside `running-text` links, whose computed `color`, `background-color`, `border-*-color`, `outline-color` or `text-decoration-color` equals the active `--signal`;
  - `designViolations()`: box or text shadows, gradient backgrounds, non-zero radii outside `code-block`, and banned families in any computed `font-family`.
- **Network and fonts:**
  - `requestOrigins()`, a request log for the whole test;
  - `loadFont(family, weight, style)`, which calls `document.fonts.load()` for each weight and style AC-002-16 lists, then checks that a face loaded and that its request went to the site's origin. Do not expect one request per weight: one Newsreader variable face serves 400, 500 and 600 of its style, and a face's declared weight can be a range such as `200 800`.

### Contracts

**No change, confirmed.**

- `contracts/content.ts`: `tags` already exists (`z.array(z.string()).default([])`), and DECISION-3 reads its first element. No field is added, renamed or retyped, and every existing post still validates.
- `contracts/routes.json`: no page route is added or removed. The new public files under `/fonts/` are static assets, not page routes. They sit outside what `pnpm contracts` checks and what shared links depend on.
- `src/content.config.ts` and `wrangler.jsonc` are untouched.
- The `localStorage` key `theme` (`paper` | `ink`) is a compatibility promise to visitors' devices. ADR 0003 records it, because it is neither content schema nor a route.

### Architect assumptions

- ASSUMPTION-18: the post title below 640px restates the `h1` values in one media query, because CSS cannot apply `.h1` conditionally (an exception to "do not restate sizes" in ASSUMPTION-1). Proposal in the log.
- ASSUMPTION-24 (revises the mechanism of ASSUMPTION-2, not its outcome): the toggle is hidden without JavaScript by a `<noscript><style>` rule instead of a `hidden` attribute that a script removes. The button is then present from the first paint and never shifts the wrapped header on narrow screens. AC-002-19 is unchanged.
- ASSUMPTION-19: the post page drops the separate "Publicado el / Published on" line, because the kicker now carries the date. Showing it twice would go against "Editorial calm".
- ASSUMPTION-20: the signature rule sits `space-2` above the kicker. "Directly above" in AC-002-12 is read as "the element immediately above, with no other content in between".
- ASSUMPTION-21: retired, replaced by DECISION-9 (IBM Plex Mono 400 italic is loaded, so code comments use the real italic).
- ASSUMPTION-22: a code block without a language, or in `plaintext`, gets no label: there is nothing to name. **Superseded after review 1** by DECISION-10 (no language: no label, kept) and DECISION-11 (explicit plain text: labelled).
- ASSUMPTION-23: kickers are `--ink-muted`, like other metadata. The README does not give the kicker a colour.

### Task order

T2, then T3, T4, T5, T6 and T7 (T7 can run in parallel with T3 to T6). T1 can start now but cannot finish until Rodrigo's lint change for P1 (DECISION-6) is merged. Every task must keep `pnpm verify:quick` green and AC-001-1 to AC-001-6 passing.

### Risks

- **Font lint (P1):** decided (DECISION-6), but T1 cannot pass `pnpm design:check` until Rodrigo's change to `design-lint.mjs` is merged. If the exception ends up wider than `@font-face` blocks, the lint loses some protection. Check it as described under P1.
- **Highlighting internals:**
  - The plan relies on Astro running user Shiki transformers after its own, on the Shiki `span` hook exposing the token's `fontStyle`, and on Sätteri accepting a `<figure>` in place of the `<pre>`. Each was checked in the installed Astro 7.4.14, Shiki 4.6.1 and Sätteri 0.11.7 source, and each has a fallback: parse `font-weight:bold` / `font-style:italic` from the generated style string, or wrap with a Sätteri `hastPlugins` entry. The real-Shiki unit test catches a regression on upgrade.
  - Pinning `shiki` as a devDependency can drift from Astro's copy. Bump both together.
  - `astro.config.mjs` importing a `.ts` module relies on Astro's Vite-based config loader. If `astro check` or the build rejects it, move only the import target to a `.mjs` re-export, still in `src/lib/`.
- **Visited links:** they cannot be checked with computed styles (see DSL); a pixel check is more brittle.
- **Inline scripts and CSP:** a future Content Security Policy must hash the head script.
- **Script drift:** the inline head script duplicates the one-line validation in `parseStoredTheme`. Acceptance tests are the guard.
- **Font coverage:** characters outside the Latin subset (for example `→`, U+2192, which the README suggests for links) fall back to Georgia or ui-monospace. No current content uses them.
- **Variable Newsreader (DECISION-8):**
  - The original risk, losing optical sizing, no longer applies: the variable files carry `opsz`, and the browser applies it automatically.
  - Each variable file is larger than one static weight. The preloaded roman file is the biggest font on the page (expected to be tens of kB for Latin). It replaces up to three static requests, so total bytes stay comparable.
  - If the wrong Fontsource files are picked (weight-only, without `opsz`), every test still passes and the optical sizing is silently lost. The header comment in `fonts.css` must name the exact source files, and a reviewer can confirm that the `opsz` axis is present.
  - Automatic optical sizing changes glyph shapes by size, not computed sizes, so AC-002-1 is unaffected.
  - Tests must not assume one font request per weight (see DSL).
- **Font caching:** files in `public/fonts/` have stable, unhashed names, so Cloudflare revalidates them rather than caching them as immutable. A `_headers` rule is a separate hosting change, not part of F-002.

### Rollback

The whole feature is one revert of its merge commit, and CI redeploys. Nothing is stored on a server. Per change:

- **`astro.config.mjs`:** remove the `markdown` block. Astro goes back to inline `github-dark` colours. Then delete `src/lib/code.ts`, its test and the `shiki` devDependency.
- **Fonts:** delete `public/fonts/`, `src/styles/fonts.css` and the preload link. Text falls back to the stacks in `tokens.css`.
- **Base styles:** remove the `global.css` import from `Base.astro`. The pages go back to unstyled HTML, and their content and routes are unchanged.
- **Theme:** remove the head script, the `<noscript>` rule and `ThemeToggle.astro`. The site still follows the system through `tokens.css` if that stays imported. A stale `theme` key on a device has no effect without the script.
- **Headers, links and i18n:** revert the components and keys. `post.published` comes back with the "Publicado el" line.
- **Fixtures:** revert the two Markdown files. Tags, link and code block are additive.
- **ADRs 0002 and 0003:** mark them `superseded`, do not delete them.

### Decisions for Rodrigo

Answered on 2026-12-10 (see Decisions):

1. P1, option A (DECISION-6).
2. `public/fonts/` approved (DECISION-7).
3. Variable Newsreader (DECISION-8).
4. IBM Plex Mono 400 italic (DECISION-9).

Still open, and none of these is a question about the plan:

- **Approval:** Rodrigo sets `status: in-progress`, `phase: tests`.
- **P1:** Rodrigo's change to `harness/scripts/design-lint.mjs` must be merged before T1 can finish.
- **README font list:** updating it to match DECISION-8 and DECISION-9 is Rodrigo's to do (proposal in the log). It does not block the plan.

## Log

- 2026-12-10: analysis. Proposed T2 because the code-block styling most likely changes `astro.config.mjs`. Checked the other triggers: no contract, content-config or hosting change; the theme preference stays on the device and is not personal data; nothing is irreversible.
- 2026-12-10: every AC must have an acceptance test (`pnpm trace`), so "`pnpm design:check` passes" is written as an observable rendered-page check (AC-002-18), and the static check itself is a gate on every task.
- 2026-12-10: proposal for a person, `tokens.css` `prefers-color-scheme` block. **Done**: the owner added it. ASSUMPTION-2 was revised (the system theme no longer needs JS) and AC-002-19 was added for the no-JS behaviour.
- 2026-12-10: proposals for a person in `design-system/README.md`: (a) a narrow-screen margin rule. **Done**: the README now defines three margin steps and `h1` post titles below 640px (DECISION-4). (b) An explicit link style. **Done**: new "Links and focus" section (DECISION-1). (c) An optional `pillar` field. **Not needed for now**: the owner accepted the first tag as the pillar (DECISION-3).
- 2026-12-10: the owner answered the three open questions (quoted under Intent) and updated `design-system/README.md` (Color: system theme without JS and a `data-theme` override; Layout: narrow-screen margins; new "Links and focus" section; a caption example changed) and `design-system/tokens.css` (`prefers-color-scheme: dark` block). The doc was updated to match. The ACs that changed are AC-002-1, AC-002-4, AC-002-5, AC-002-6, AC-002-9, AC-002-10, AC-002-15 and AC-002-17, plus the new AC-002-19. Tasks were re-split: links became T3. ASSUMPTION-6, -7 and -10 became decisions; ASSUMPTION-1, -2, -4, -5, -8, -12 and -15 were revised; ASSUMPTION-17 was added.
- 2026-12-10: suggestion for Rodrigo, not a blocker (`design-system/README.md`, Links and focus): write down how links that are neither running text nor navigation look (post-list titles, standalone "see all" links), as decided in DECISION-5, so later work does not have to rediscover it.
- 2026-12-10: the owner confirmed the remaining assumption ("ok, I confirm the assumptions"). ASSUMPTION-4 became DECISION-5, and AC-002-15 now states the post-list and home-link styles explicitly. No open questions remain. The doc stays at `status: draft`, `phase: spec`: per `harness/roles/analyst.md` rule 7, the architect adds the plan next, and per AGENTS.md a T2 stops until the person approves that plan. Moving to `approved` is the person's step after the plan exists, not the analyst's.
- 2026-12-10: architect. Plan written, with ADR 0002 (monochrome code highlighting) and ADR 0003 (theme application). The trigger is confirmed: only `astro.config.mjs` (`markdown.shikiConfig`). No contract change. The ACs were not changed. Architect assumptions ASSUMPTION-18 to ASSUMPTION-24 are in the Plan section. ASSUMPTION-24 changes how ASSUMPTION-2 hides the toggle without JS (`<noscript>` style instead of the `hidden` attribute); the observable outcome is the same.
- 2026-12-10: conflict found, not worked around: `harness/scripts/design-lint.mjs` rejects `font-family: "Newsreader"` inside `@font-face` in `src/`, so T1 (self-hosted fonts, AC-002-16) cannot pass `pnpm design:check`. Prerequisite P1 in the Plan gives Rodrigo option A (lint exception for `@font-face` with the two token families) or option B (`@font-face` and fonts in `design-system/`).
- 2026-12-10: proposals for a person (protected files, not blockers):
  - (a) `harness/roles/implementer.md`: add `public/` to "You write" (static assets such as the fonts in T1).
  - (b) `design-system/tokens.css`: add `text-transform: uppercase` to `.label`, which the README requires for every label.
  - (c) `design-system/tokens.css`: a way to use type styles outside classes, so that the `h1` post title below 640px (ASSUMPTION-18), Markdown `##` headings and inline `code` in posts do not restate sizes. For example, responsive rules or type custom properties.
  - (d) `design-system/README.md`: the kicker colour (ASSUMPTION-23) and the gap between the signature rule and the kicker (ASSUMPTION-20).
- 2026-12-10: **BLOCKED: waiting for the person's approval of the plan** (T2 rule). The doc stays at `status: draft`, `phase: spec`. Rodrigo must decide P1 and the items under "Decisions for Rodrigo before approving", then set `status: in-progress`, `phase: tests`.
- 2026-12-10: architect. Rodrigo answered the plan questions: "about the blocker, proced with option A. Answering your questions: 1. proced 2. use variable 3. ok". They are recorded as DECISION-6 to DECISION-9.
  - **Plan:** P1 is decided and still a prerequisite until the lint change lands. T1 now has five font files (two Newsreader variable files, roman and italic with `wght` and `opsz`; IBM Plex Mono 400, 500 and 400 italic), range-based `@font-face` rules and a preload of the roman variable file. ASSUMPTION-21 is retired. The DSL note and the risks were updated, and the T1 line in Tasks and ASSUMPTION-14 carry pointers to the new decisions.
  - **ADRs:** 0002 and 0003 do not cover fonts, so they are unchanged. Fonts are easy to reverse, so they get no ADR.
- 2026-12-10: **AC change, recorded explicitly.** AC-002-16's last clause changed from "And Newsreader loads at 400, 500 and 600, normal and italic, and IBM Plex Mono at 400 and 500, all from the site's own origin" to "And Newsreader can be loaded at weights 400, 500 and 600, each in normal and italic, and IBM Plex Mono at 400 and 500 normal and at 400 italic, all from the site's own origin. One variable face may cover several weights of the same style (DECISION-8, DECISION-9)".
  - **Reason:** DECISION-9 adds a face, and DECISION-8 means one face (and one request) serves several weights.
  - **Not changed:** the intent ("every required weight and style is available, from the site's own origin only") and the first clause (no third-party requests).
  - **Re-checked, still valid:** AC-002-1 (computed weights and sizes do not depend on the font being variable), AC-002-14 (comments are italic, now the real italic), and AC-002-18 (family names unchanged). No other AC is affected.
- 2026-12-10: proposal for a person (`design-system/README.md`, Typography): update the font list to what the site now loads. Newsreader as a variable font (roman and italic, weights 400 to 600 used, optical sizing automatic), and IBM Plex Mono at 400 and 500, plus 400 italic for code comments.
- 2026-12-10: proposal (a) above (`public/` in the implementer's role) is still worth making permanent. DECISION-7 only approves it for T1.
- 2026-12-10: **still BLOCKED: waiting for the person's approval of the plan.** The plan questions are answered. What remains is Rodrigo's approval (`status: in-progress`, `phase: tests`). His lint change (P1) gates the end of T1, not the approval.
- 2026-12-10: test-author. Acceptance tests written for AC-002-1 to AC-002-19 in `tests/acceptance/F-002-design-system.spec.ts`, through the DSL (`dsl/site.ts`, `dsl/palette.ts`, `driver/browser.ts`). Run against the current build: 19 F-002 tests fail on missing behaviour (no toggle, no signature rule or kicker, no code block, no `Newsreader`, no layout, no head script, no `running-text`), the 6 F-001 tests pass. Phase set to `implementing`.
- 2026-12-10: test-author, interpretations and limits (nothing reinterpreted silently):
  - **Section headings (AC-002-1):** the plan does not say which view has an `h2`. The test checks every `main h2` that exists and does not require one, so it is vacuous for that line until some view gets a section heading.
  - **Body paragraphs (AC-002-1):** required on `/blog/hola-mundo/` and the not-found page (they must have paragraphs); checked on every other view only where one exists.
  - **Metadata (AC-002-2, AC-002-3):** read from every `kicker` and every `<time>` element. The plan fixes no hook for post-list dates, so they are found by the `time` element name. If dates are not in `<time>`, the implementer should use `<time>` (the plan already does so for the kicker).
  - **Text column (AC-002-4):** measured on the `main` landmark, and the header edge on the `banner` landmark box. Both must start at the margin.
  - **Visited links (AC-002-15):** pixel comparison of the fixture link before and after visiting its target. It cannot prove that the browser marks the link visited, so it can pass vacuously if the browser ignores history. Recorded as a risk, as the plan said.
  - **Signal budget (AC-002-17):** counts rendered elements outside `running-text` links whose colour, background, border, outline or text-decoration colour equals `--signal`. The nav current item and hover states are covered by the focus and hover steps.
  - **Navigation items (AC-002-1):** every `a` or `button` inside the `navigation` landmark, so the theme toggle must also be `label`.
  - **Code tokens (AC-002-14):** tokens are matched by trimmed text (`const`, `leadTime`, `unit`, `'days'` or `days`, and the comment), as the plan advised.
  - **DECISION-6 (lint rejects a literal `font-family` outside `@font-face`):** a lint behaviour, not a rendered-page behaviour, so it has no acceptance test. It is covered by `pnpm design:check`, and Rodrigo's check after the lint change (see P1) is the guard.
  - **AC-002-18 precondition:** the test also asserts the page is in the expected theme, because an unstyled page trivially has no shadows or gradients.
- 2026-12-10: implementer. T1 to T7 done, one commit each (`F-002 T1` to `F-002 T7`). `pnpm build` and `pnpm acceptance` pass all 25 tests (F-001 included). `pnpm verify` passes: 71 unit tests, contracts and traceability OK, mutation score 95.98 (`code.ts` 90.99, every other file 100), `pnpm audit --audit-level high` reports only 9 moderate findings and does not fail. Phase moved to review.
- 2026-12-10: implementer, P1 check. After Rodrigo's lint change, a `font-family: "Newsreader"` outside `@font-face` is still rejected (checked on a scratch file), and the five `@font-face` rules in `src/styles/fonts.css` pass.
- 2026-12-10: implementer, fonts. Newsreader comes from `@fontsource-variable/newsreader` 5.3.1, the `opsz` files (`newsreader-latin-opsz-normal.woff2` and `-italic.woff2`), weight range `200 800` read from the package's `opsz.css` and `opsz-italic.css`. IBM Plex Mono comes from `@fontsource/ibm-plex-mono` 5.3.2, static 400 normal, 500 normal and 400 italic. Names, versions and source file names are in the `fonts.css` header. The packages were unpacked in a scratch directory and are not dependencies. The `opsz` axis is taken from the package's file names and CSS: there was no font tool to read the `fvar` table of the binaries, so a reviewer can confirm it.
- 2026-12-10: implementer, deviations and decisions nobody anticipated:
  - **ADR 0002, punctuation:** the theme resets `punctuation` to normal as the ADR says, and adds `comment punctuation` as italic so the `//` that opens a comment stays in the comment. The real-Shiki unit test confirms the whole comment, `//` included, is one `code-comment` span.
  - **Merged tokens:** with a monochrome theme Shiki merges neighbouring tokens that share a style, so `leadTime`, `=` and `4;` end up in one unclassed span. The tests that match tokens by text still find them, and no class is needed on them.
  - **`postKicker` blank first tag:** the plan says both "first non-blank tag" and "a blank first tag gives `null`". I followed DECISION-3 (the first tag): a blank first tag gives no pillar, even when a later tag is not blank.
  - **`joinLabel`:** implemented and tested as planned, but no component calls it yet: the post kicker renders the date inside `<time>`, so it only needs `LABEL_SEPARATOR`. It stays as the helper for future `label` strings.
  - **Toggle script:** Astro inlines the small bundled module `<script>` of `ThemeToggle.astro` into each page, inside the `<nav>`. Behaviour is the same as a deferred module.
  - **`PageHeader`:** it is a `<div>`, not a `<header>`, so the page keeps one `banner` landmark (the site header).
  - **Extra class names and files:** `nav-link` (navigation, `blog-link`, toggle), `prose` (running text), `post-list`, `post-link`, `post-date`; CSS partials `base.css`, `layout.css`, `links.css`, `header.css` and `code.css`. The home `blog-link` and the toggle share the `nav-link` styles.
  - **i18n tests:** besides the new keys, a test checks that both languages have the same key set (it reads `src/lib/i18n.ts` as text, because `UI` is not exported).
- 2026-12-10: **plan approval (T2 gate), recorded after the fact.** Rodrigo approved the architect's plan on 2026-12-10, after the architect finished it, with: "plan approved, start the test-author". That approval is what the test-author entry above acted on. The front matter was not switched to `status: in-progress`, `phase: tests` in a separate entry at the time, so the two "still BLOCKED" entries above were never followed by a recorded approval. This entry closes that gap (review 1, finding 3).
- 2026-12-10: left for Rodrigo: (a) `git add` of this feature doc, the two ADRs and the acceptance files, which are untracked and were not part of the implementer's commits; (b) the README font list proposal above; (c) `behavior-index.md` is regenerated by `pnpm behavior:index` and was already modified before this work, so it was not committed; (d) a future Content Security Policy must hash the head script (ADR 0003).
- 2026-12-10: **revision after review 1.** Codex rejected the implementation (`reports/review/F-002.md`). Rodrigo answered the review's questions: "1. no label 2. ok 3. as a test", then, on plain-text fences, "lets labeled" (DECISION-10 to DECISION-13). Spec changes, finding by finding:
  - **Finding 1 (high, code font):** AC-002-14 now measures the computed font family on rendered tokens inside the code (`const`, the comment, the string), not only on the block wrapper.
  - **Finding 2 (high, section headings):** AC-002-1 now requires at least one Markdown `##` heading in each fixture post, rendered as `h2` (28px/34px, weight 500) in both themes, and fails if none is found. The fixtures get `## Qué mido` and `## What I measure` (ASSUMPTION-12).
  - **Finding 3 (high, plan approval):** the dated approval is recorded in the entry above, with the quote.
  - **Finding 4 (medium, plain-text labels):** new AC-002-20, covering a labelled `text` fence ("TEXT", Spanish fixture), a labelled `plaintext` fence ("PLAINTEXT", English fixture), and no label for a fence with no language. REQ-002-11 was revised to match. The label text is ASSUMPTION-25, and the fixture blocks are in ASSUMPTION-12.
  - **Finding 5 (medium, `aria-current`):** AC-002-15 now reserves `aria-current="page"` for an exact page match. On posts the Blog link keeps the `--ink` styling, and no navigation link has `aria-current` (DECISION-12, which supersedes ASSUMPTION-17).
  - **Finding 6 (low, Spanish comment):** the Spanish fixture's comment is now `// Tiempo de entrega en días` and its string `'días'`; the English ones stay `// Lead time in days` and `'days'`. AC-002-14 selects the expected text by the post's language. The string was translated as well as the comment, so the Spanish post does not mix languages (README, Content fundamentals).
  - **Finding 7 (high, scope):** handled outside the spec. The harness and CI changes, `.github/workflows/ci.yml` with its deploy on pushes to `main` included, are now on a separate branch, `chore/harness-setup`, for their own review. F-002 sits on top of that branch, so the next F-002 review must use `chore/harness-setup` as its base and see only F-002's diff.
  - **Plan:** the Plan lines that contradict these decisions (ASSUMPTION-22, the `codeLabel` and figcaption rules in T7, `aria-current` in T3, and the "Out of scope" line for `##` headings) are marked "Revised after review 1" in place. The mechanism for styling Markdown `##` headings is not designed yet: the architect should add it (proposal (c) above about type styles outside classes applies).
  - **Tasks to redo:** T2 (as T2-R1, section headings), T3 (as T3-R1, `aria-current`) and T7 (as T7-R1, inner code font, plain-text labels and fixtures). T1, T4, T5 and T6 are unaffected.
  - **Tests to redo first:** AC-002-1, AC-002-14 and AC-002-15 must be updated, and a test for AC-002-20 written. Until then, `pnpm trace` reports AC-002-20 as untested.
  - **Status and phase:** left at `status: review`, `phase: review`. The harness defines no send-back transition for the analyst. Per `harness/roles/architect.md`, Rodrigo is the one who switches a T2 to `status: in-progress`, `phase: tests`, so that step is his, after he accepts these AC changes (and, if he wants, the architect's addition for `##` headings).
- 2026-12-10: test-author, revision after review 1. Tests updated for AC-002-1 (fixture section headings, via `postSectionHeadings`, fails when none), AC-002-14 (family, size and line height measured on the rendered `const`, comment and string tokens, with the expected text by post language) and AC-002-15 (`aria-current` only on an exact page match; none on posts or the not-found page; Blog still `--ink` on posts), and the new AC-002-20 written (labels TEXT / PLAINTEXT, no label without a language, same styling on all three blocks).
  - **Block order:** code blocks are addressed in document order (0 `ts`, 1 plain text, 2 no language), as ASSUMPTION-12 lists them. AC-002-14 and AC-002-20 also require exactly three `code-block` elements per fixture post, so a no-language fence must still be wrapped in `code-block` (without a `code-label`).
  - **Plain-text rendered text:** styling is measured on the deepest rendered element holding the text (`tiempo de entrega` / `lead time` / `pnpm build`), which may be the `code` element itself when the highlighter adds no spans.
  - **Run against the current build:** the 4 changed or new tests fail for missing behaviour (no `##` heading and only one code block in the fixtures, and `aria-current="page"` still on the Blog link of a post); every other test passes.
- 2026-12-10: implementer, revision after review 1 (T2-R1, T3-R1, T7-R1, one commit each). `pnpm build` and `pnpm acceptance` pass 26 of 26. Decisions nobody anticipated:
  - ASSUMPTION-26 (T2-R1): Markdown `##` headings in post bodies cannot take the `.h2` class, so `.prose h2` restates the `.h2` values (Newsreader via `var(--font-serif)`, 28px/34px, weight 500) with `space-8` above and `space-4` below. Same exception as ASSUMPTION-18; tokens only, and it carries a comment to keep it in sync with `.h2`. Proposal (c) above (type styles usable outside classes) would remove both copies.
  - T3-R1: `src/lib/nav.ts` (`navLinkState`) decides `active` (class `is-active`, `--ink`) and `aria-current`. `Base.astro` takes `exact` (default true); posts pass `exact={false}`, so Blog stays active with no `aria-current`.
  - T7-R1, no-language fences: Markdown gives a fence with no language and an explicit `plaintext` fence the same language, so the label cannot tell them apart in the Shiki transformer. A small Markdown plugin (`unlabelledFencePlugin` in `src/lib/code.ts`) renames a fence with no language to the alias `no-language`, `shikiConfig.langAlias` maps it to `plaintext`, and `codeLabel` returns no label for it. The transformer still wraps it in `code-block` and reports `data-language="plaintext"`. Markdown plugins are passed through `markdown.processor: satteri({ mdastPlugins })`, which needed `@astrojs/markdown-satteri` as a devDependency pinned to 0.4.10 (the version Astro already resolves; pnpm does not let the config import it otherwise). This is another `astro.config.mjs` change inside the approved `markdown` block, and a new devDependency for Rodrigo to confirm.
  - T7-R1, inner code font: `.code-block code { font: inherit }`, so `<code>` and its tokens take the block's IBM Plex Mono 15px/24px.
- 2026-12-10: **revision after review 2.** Codex approved with changes (`reports/review/F-002.md`). Rodrigo: "fix them". He accepted ASSUMPTION-26 with "I am ok", so it is now DECISION-14. Spec changes, finding by finding:
  - **Finding 1 (medium, inline code):** new AC-002-21 (REQ-002-1). Inline Markdown code in the fixture posts renders in IBM Plex Mono at 15px/24px, weight 400 (`code`), in both themes, and the check fails if the span is missing. The README states only the type for inline code, so everything else (no background, padding, border or radius; inherited colour) is ASSUMPTION-27. Both fixtures get the sentence with `astro.config.mjs` in their first paragraph (ASSUMPTION-12).
  - **Finding 2 (medium, font faces):** AC-002-16 now requires each of the nine required faces to be matched by a loaded, declared face with the same family and style and a weight (or range) that includes it. A substituted face does not count, so removing any one declared face fails the test.
  - **Finding 3 (medium, transient theme):** AC-002-9 now requires that a load with no stored choice produce no `data-theme` mutation at all on `<html>` (each mutation recorded with its old value), not even one set and removed within the same task.
  - **Finding 4 (low, `no-language` collision):** DECISION-15. An author-written `no-language` identifier is labelled "NO-LANGUAGE". An omitted language is tracked through a marker an author cannot write, not through a language alias. It is covered by one regression unit test with both inputs; no AC is added. This supersedes the `no-language` alias described in the implementer's T7-R1 entry above.
  - **Plan:** the T7 "Out of scope" line is marked "Revised after review 2" (inline `code` now in scope). The rest of the plan needs no change. The `##` mechanism is DECISION-14, and the font-face and mutation checks are test-side.
  - **Tasks to redo:** T7 (as T7-R2: inline code style, the fixture sentence, the omitted-language marker and its regression unit test). No other implementation task is affected. Findings 2 and 3 are test-only: the current implementation is expected to pass the tightened tests.
  - **Tests to redo first:** tighten AC-002-9 and AC-002-16 in the DSL/driver, and write AC-002-21. Until then, `pnpm trace` reports AC-002-21 as untested.
  - **Still open for Rodrigo (carried over):** confirming the `@astrojs/markdown-satteri` devDependency from the T7-R1 entry.
  - **Status and phase:** left at `status: review`, `phase: review` for Rodrigo, who switches the feature to `status: in-progress`, `phase: tests` (as after review 1).
- 2026-12-10: test-author, revision after review 2. AC-002-9 now records every `data-theme` mutation on `<html>` with its old value (a MutationObserver with `attributeOldValue`, started when `<html>` appears and drained with `takeRecords` on read); a load with no stored choice must give none. AC-002-16 now requires, for each of the nine faces, a loaded `FontFace` with the same family and declared style whose declared weight (single value or range) includes the weight, plus its `@font-face` source URLs on the site origin and requested. AC-002-21 is new (inline code span `astro.config.mjs`, first paragraph of both fixtures, both themes, fails if not found).
  - **Results on the current build:** AC-002-9 and AC-002-16 pass (no defect found); AC-002-21 fails because the fixture sentence is missing (0 spans found). All other tests pass.
  - **Sharpness checks (temporary edits in `dist/`, rebuilt afterwards):** removing each of the five `@font-face` rules in turn made AC-002-16 fail, including IBM Plex Mono 500 normal. Injecting a head script that set and removed `data-theme` in the same task made AC-002-9 fail with two recorded mutations.
  - **Limits:** the recorder starts when `<html>` exists; the init script runs before page scripts, so it cannot miss a head script, but the old value of an attribute present at start is reported as `null`. The font check reads declared faces from same-origin stylesheets only (cross-origin sheets are unreadable, and a third-party sheet would also fail the origin check).
- 2026-12-10: implementer, T7-R2. Rodrigo confirmed the `@astrojs/markdown-satteri` devDependency (pinned 0.4.10) and the second `markdown` change in `astro.config.mjs` (`processor: satteri({ mdastPlugins })`): "I am ok, mov forward with review". That open item is closed. `pnpm build` and `pnpm acceptance` pass 27 of 27.
  - **Inline code (AC-002-21):** `.prose :not(pre) > code` in `base.css` restates the `.code` values (IBM Plex Mono via `var(--font-mono)`, 15px/24px, weight 400), with a sync comment and nothing else (ASSUMPTION-27). Both fixtures carry the `astro.config.mjs` sentence in the first paragraph.
  - **Missing-language marker (DECISION-15):** the `no-language` alias and `langAlias` are gone. For a fence with no identifier, the Markdown plugin sets the language to `plaintext` and the meta string to `OMITTED_LANGUAGE_MARKER`, which contains a line break that an author cannot write in a fence's info line. The transformer reads it from `this.options.meta`, so an author-written `no-language` fence is labelled "NO-LANGUAGE". `astro.config.mjs` only loses the `langAlias` line and one import name. `data-language` now reads `plaintext` without any special case. Regression unit tests cover both inputs.
- 2026-12-11: **review 3** (`reports/review/F-002.md`, approve with changes), two findings:
  - **(1) `no-language` label lost through the real Markdown processor (medium, `src/lib/code.ts`):** an author-written `no-language` fence renders with the caption `PLAINTEXT`, because Astro substitutes `plaintext` before the transformer reads the language. The unit test passes only because it feeds `no-language` straight to the transformer. This is implementer work (T7): preserve the author's identifier before highlighting and test both fences through the Markdown processor (DECISION-15 stands: explicit `no-language` reads "NO-LANGUAGE", an omitted identifier gets no caption). No acceptance test changes: DECISION-15 added no AC and no fixture.
  - **(2) visited-link check (medium, test-author, fixed):** the AC-002-15 check ran in a context that had already visited the destinations, and only in `paper`. It now uses a fresh profile per theme and fixture, captures the running-text link, follows it with a real click, reopens the post and compares the same link again. Finding while proving it sharp: Playwright's normal contexts (and the headless shell) never record history, so `:visited` is never applied there and the old check could not fail at all. The check now launches a persistent-profile Chromium (`channel: 'chromium'`, or `CHROME_PATH` when set) through `Site.freshVisitorWithHistory`. Only a click navigation records the visit that styles the link (`goto` does not). Sharpness: with `a:visited{color:#00f !important}` appended to the built CSS in `dist/`, the test fails ("hola-mundo in paper: visited link"); after a rebuild it passes. CI installs full Chromium (`playwright install chromium`), which this needs.
- 2026-12-11: DECISION-16 (owner, review 3; confirms ASSUMPTION-27): "I am ok with assumption 27". Inline code uses the `code` type style alone and inherits the surrounding text colour, including inside a running-text link. No background, padding, border or radius. ASSUMPTION-27 is now a decision.
- 2026-12-11: implementer, T7-R3 (review 3, finding 1). Astro replaces a language Shiki does not know with `plaintext` before the transformer runs, so an author-written `no-language` fence still showed "PLAINTEXT" through the real pipeline; the earlier unit test fed the transformer directly and missed it. Fix (DECISION-15): the Markdown plugin now overwrites the meta string of every fence with a header, `<identifier as written>\n<author meta>`, and the transformer labels from that first line (falling back to the language only when no header exists). The line break cannot occur in a fence's info line and the plugin overwrites the meta of every fence, so no author input can forge or alter the header. A fence with no identifier has an empty header and no caption; `ts`, `text` and `plaintext` behave as before. `OMITTED_LANGUAGE_MARKER` is gone. `astro.config.mjs` change: the `shikiConfig` object is now imported as `codeShikiConfig` from `src/lib/code.ts`, so tests run the same configuration. New end-to-end unit tests run `satteri({ mdastPlugins })`, the plugin, Shiki and the transformer on real Markdown (`ts`, `text`, `plaintext`, `txt`, `no-language`, no identifier, and author meta that tries to change the label). `pnpm build` and `pnpm acceptance` pass 27 of 27.
- 2026-12-11: **review 4** (`reports/review/F-002.md`, approve with changes), three findings:
  - **(1) `math` fence bypasses the code-block transformer (medium, `astro.config.mjs`):** a fence labelled `math` renders as a bare `<pre><code class="language-math">` with no caption or block styling, against REQ-002-11. This is implementer work (T7): give fences that skip highlighting the shared block styling and caption, and cover `math` in the Markdown processor regression test. No acceptance test changes for it (no fixture uses `math`).
  - **(2) AC-002-9 checked only the last mutation (medium, test-author, fixed):** for both stored choices the test now asserts the complete `data-theme` history: exactly one mutation, from no attribute to the stored value. Sharpness: a head script in the built `hola-mundo` page that set the opposite theme and then the stored one made it fail ("stored ink: mutation history").
  - **(3) AC-002-4 missed the right margin (low, test-author, fixed):** at 375px the text column's right edge must be 375 - 16 = 359px. It is checked at 375px only: at 800px the column is capped at 680px, so its right edge is not a margin, and the AC states no right edge there. Sharpness: `body{padding-right:0}` below 640px in the built CSS made it fail ("home (es) at 375px: right edge").
  - **Visited-link sharpness in `ink` (review 3 follow-up):** `@media (prefers-color-scheme: dark){a:visited{color:#00f !important}}` appended to the built CSS made AC-002-15 fail on `hola-mundo in ink` after the `paper` runs had passed. All `dist/` edits were reverted and the site rebuilt.
- 2026-12-11: implementer, T7-R4 (review 4, finding 1). Astro's Sätteri highlighter skips its `defaultExcludeLanguages`, which is only `math`, and applies that list even when `excludeLangs` is set, so it cannot be configured away. A `math` fence therefore skipped the transformer and rendered a bare `<pre><code class="language-math">`. No other identifier bypasses highlighting in Astro 7.4.14 / Sätteri 0.11.7 (`mermaid` and `latex` go through Shiki and fall back to plain text). Fix: the Markdown plugin already records the author's identifier in the meta header, so for any identifier in `HIGHLIGHT_BYPASS_LANGUAGES` (`math`, case-insensitive) it now sets the highlighter language to `plaintext`. The fence then gets the same `code-block` wrapper, monochrome styling and caption, and the caption is the identifier as written ("MATH"). The list is one constant, no special case in the transformer, and `astro.config.mjs` is unchanged. End-to-end tests now render `math`, `Math`, `mermaid` and `latex` and check the wrapper, the caption, no `language-` class and no inline style (verified to fail without the fix). A future Astro that adds another bypass language would need that constant extended.
- 2026-12-11: **review 5, final** (`reports/review/F-002.md`, approve with changes). Rodrigo: "fix finding 3".
  - **Finding 3 (low, this doc): fixed.** The checklist showed T2-R1, T3-R1 and T7-R1 as pending although the log records them as done. They are now ticked. T7-R3 and T7-R4, done per the log but missing from the checklist, were added as done. Every task in the checklist now matches the log.
  - **Finding 1 (Markdown tables): deferred.** Not addressed in F-002; for a later feature.
  - **Finding 2 (visited-link coverage on the not-found page): deferred.** Not addressed in F-002; for a later feature.
  - Status and phase stay at `review` for Rodrigo.
