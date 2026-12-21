Rodrigo Adones' personal brand: an engineering leader writing about AI-native delivery, platform engineering, delivery measurement (DORA) and commerce & payments in Latin America. The look is **a technical spec sheet**: the visual language of model-kit assembly manuals and engineering data sheets — cool white paper, navy, one red mark per view, chamfered corners, numbered parts and unit codes. It nods to the mecha and space-opera science fiction Rodrigo loves through its *design language only*. Use it for the website and blog, slide decks, LinkedIn posts and carousels, and OG images.

## Principles

Test every decision against these four. If a choice fails one, drop it.

- **Engineered, not decorated.** Every element looks like it belongs on a spec sheet: parts, codes, measurements, callouts. Nothing is ornamental.
- **Clear, not simplistic.** One idea per slide, one point per chart, one red thing per view.
- **Technical, but business-facing.** Code and architecture appear when they explain an outcome, never as wallpaper.
- **Sci-fi as a nod, not a costume.** The references live in shapes (chamfers, unit codes, caution stripes, registration ticks). Never use characters, ships, robots, logos, typefaces or any recognisable element from a franchise.

## Content fundamentals

- Write in the first person singular ("I measured…", "Mido…"). Address the reader as "you" / "tú", never "usted".
- Publish in Spanish or English, one language per piece. Never mix both in the same post or slide.
- Sentence case for every heading and title. Uppercase only inside `label` and `unit`.
- Lead with the claim, then the evidence. Prefer a number to an adjective: "lead time fell from 9 to 4 days", not "dramatically faster".
- Cut hype words: revolutionary, game-changer, unlock, supercharge, disruptivo, potenciar.
- No emoji anywhere.
- Name sources in a `small` caption under each figure: "Source: Senna team deploy log, Q3 2026."
- Number articles: "ARTÍCULO · 014" (English: "ARTICLE · 014"). Number figures: "FIG. 01". The numbering is part of the voice.

## Color

- `paper` is the ground; `ink` is the text. `navy` is the brand colour for the unit tag, carousel covers and section bands.
- `signal` red is a **budget, not a fill**: at most one red element per view and about 5% of any surface. Use it for the chamfered kicker tag, the highlighted diagram part, the chart series that matters, or a link.
- `caution` yellow appears in exactly one place: the diagonal caution stripe at the foot of a page, cover or OG image. Never text, never a fill behind text, never a second accent.
- Text on `signal` is `on-signal`; on `navy` it is `on-navy`; on `inverse` it is `on-inverse`. Never literal white.
- `ink-muted` is for metadata, captions, spec-sheet field names and code comments, never for body copy.
- `rule` is decorative. A line that carries meaning (a diagram connector) is `ink`.
- **Two themes.** Light (`paper`) and Navy (`ink`): the dark theme is deep navy, never black. The site follows the system setting through `prefers-color-scheme` with no JavaScript; a `data-theme` attribute on `<html>` overrides it when a manual toggle exists. Slides, carousels and OG images use the light theme with `navy` covers.
- Never add pastels, gradients or a third accent hue. If a chart needs more categories, use `ink`, `data-muted` and direct labels.

## Typography

- Three families, all on Google Fonts (self-host them in the site): **Chakra Petch** (display: titles, the wordmark, the unit tag) at 600 and 700; **IBM Plex Sans** (reading) at 400, 500 and italic 400; **IBM Plex Mono** (labels, code, numbers) at 400 and 500.
- Do not use Inter, Roboto, Poppins, Space Grotesk, Montserrat, Orbitron or any franchise-associated typeface.
- `display` once per view: post title, carousel cover, cover slide. Preceded by a kicker tag.
- `h1` for page and slide titles, `h2` for post sections and carousel headings, `h3` for a title inside a box or a list row (a service piece, an article in a table).
- `body` at a 62–72 character measure; `lede` under a post or page title (home included) in `ink-muted`; `small` for captions.
- `label` is always uppercase, with `·` as separator: `ARTÍCULO · 014 · DELIVERY`.
- `code` for code, spec-sheet values and every number in a table.
- Italics for emphasis; bold only for the single most important phrase in a section.

## Shape: the brand's signatures

- **Chamfer.** The only corner treatment: a cut on the top-right corner, `chamfer-sm` on tags, `chamfer-md` on a highlighted diagram part, `chamfer-lg` on cover blocks. Everything else is square (`radius-0`). Never round a corner except the portrait and part numbers (`radius-full`).
- **Unit tag.** `RA-01` in `unit` type on a `navy` chamfered tag, `on-navy` text. It precedes the wordmark "Rodrigo Adones" in the header, footer, carousels and OG images. It is the brand's mark.
- **Kicker tag.** The red element of a post or cover header: `label` text (`ARTÍCULO · 014`) on a `signal` chamfered tag, followed by plain `label` metadata in `ink-muted`.
- **Spec sheet.** Each post header carries a bordered table: an `ink` header row (`FICHA TÉCNICA` / `REV 1.0` in `label`, `paper` text) and field rows (`PILAR`, `LECTURA`, `PIEZAS`, `ESTADO`) with names in `ink-muted` `label` and values in `code`, separated by `rule` hairlines. The same pattern serves the author spec sheet on home (`FICHA TÉCNICA` / `RA-01`; fields `ROL`, `EXPERIENCIA`, `SECTORES`, `IDIOMAS`, `BASE`) and the articles table (an `ink` header row `Nº · ARTÍCULO · FECHA`; number and date in `code`, the title as an `h3` link in `ink`, underlined, its tags in `label`).
- **Numbered parts.** Key ideas are numbered ①②③ (a `radius-full` hairline circle) and the same numbers appear in the spec sheet and the diagram.
- **Caution stripe.** A band of 45° stripes alternating `caution` and `#14171c`, `stripe-pitch` wide, at the very bottom of a page, cover or OG image. Once per surface. It looks the same in both themes. On the site it is a static SVG pattern file used as a background image, not a CSS gradient (gradients stay banned everywhere else).
- **Registration ticks.** On covers and OG images, four L-shaped corner ticks (`tick` stroke) frame the content inside a `hairline` border.

## Layout and spacing

- Spacing: `space-1`, `space-2`, `space-4`, `space-8`, `space-16`.
- Page margins narrow with the screen: `space-16` from 1024px wide, `space-8` from 640px to 1023px, `space-4` below 640px. Below 640px, set the post title in `h1` and stack the spec sheet under the title. Slides and social posts have fixed sizes and keep `space-16`.
- Figures, diagrams, code blocks and tables share the text column (680px on the blog): their edges line up with the paragraphs. Break out wider only on purpose, past both margins, never past one. The post header (title + spec sheet) is the exception: it spans the full content width.
- Home is the other exception: its content spans up to 1240px, aligned to the left page margin like the header, never centred.
- Separate content with `hairline` rules, not shadows. Align to a left edge; centre only a single statement slide.
- No left-border accent cards, no rounded "feature cards", no icon grids.

## Links and focus

- Links in running text are `signal`, always underlined (1px, offset 3px). Hover turns them `ink`; visited links look the same.
- Navigation and footer links are `label` in `ink-muted`, without underline; the current page is `ink`. Hover turns them `ink`.
- A link counts toward the one-red-thing budget only when it stands alone (a call to action).
- ↗ marks only a link that leaves the site (LinkedIn, GitHub). Internal links, the RSS feed included, carry no arrow. → marks a link to a fuller list (`VER TODOS LOS ARTÍCULOS →`).
- Focus is a solid 2px outline in `ink`, offset 2px, on every link and control, in both themes. Never remove it.

## Code

- Code blocks sit on `paper-raised` with a `hairline` edge in `rule`, square corners, `space-4` padding and `code` type.
- Syntax colour is monochrome: keywords in `ink` at 500, identifiers and strings in `ink`, comments in `ink-muted` italic. `signal` marks only the line the reader must look at, with a 4px `signal` bar on its left edge.
- Label every block above it in `label`: `PYTHON · LEAD_TIME.PY`.

## Diagrams

- Parts are square boxes with an `ink` `hairline` and no fill, labelled in `label`. Connectors are `ink` hairlines.
- Exactly one part is highlighted: `signal` fill, `on-signal` text, `chamfer-md`. Number it ② and match the spec sheet.
- Caption below in `small`, prefixed with the figure code: "FIG. 01 — …".
- Apply the same style to Mermaid and LikeC4 output by overriding their themes with these tokens.

## Charts

- The highlighted series is `signal`; every other series is `data-muted`. One highlight per chart.
- Label series directly; no legends unless there are more than three series.
- Axis labels in `label`; horizontal gridlines only, in `rule`.
- Big standalone numbers in Chakra Petch at `display` size or larger, unit in `label` beneath.

## Channels

- **Blog post (rodrigoadones.com)**: header with unit tag + wordmark and `label` nav; kicker tag, `display` title, `lede`, and the spec sheet on the right (stacked below 640px); body in the 680px column; caution stripe at the page foot.
- **Slides (16:9)**: cover and section openers on `navy` with registration ticks; content slides on `paper`. One idea per slide, title in `h1`, margins `space-16`.
- **LinkedIn carousel (1080 × 1350)**: cover on `navy` with registration ticks, a red kicker tag, a row of numbered part blocks with one highlighted, a `display` title at ~96px and the caution stripe; inner slides on `paper` with `h2` and at most 40 words; last slide points to the full post.
- **OG / link image (1200 × 630)**: `navy` ground, registration ticks, kicker tag, post title in `h1`, unit tag + wordmark, caution stripe. Generated from the post's front matter at build time.

## Name and logo

There is no logo beyond the unit tag. The wordmark is "Rodrigo Adones" in Chakra Petch 600 in `ink` (or `on-navy`), always preceded by the `RA-01` unit tag.

The one drawn mark is the **favicon**: the unit tag reduced to an icon. A `navy` square with its top-right corner chamfered, "R" in Chakra Petch 700 in `on-navy`, and the chamfer cut filled with a small `signal` triangle. It is used only as the site's icon, never inside a page.

- **Where:** browser tab, bookmarks, home-screen and app icons (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`). Not in the header, footer, posts, slides, carousels or OG images: those use the unit tag and the wordmark in type.
- **Colours:** the light theme's `navy`, `on-navy` and `signal`. In dark mode `favicon.svg` uses the dark theme's values. The PNG and ICO files use the light version only.
- **Signal budget:** the mark sits outside the page, so it does not count toward the one red element per view.
- **Changes:** the files are drawn, not generated at build time. Change them only together, so every size shows the same mark. Do not draw another monogram, icon or mark.

## Imagery and iconography

- No icon set. Use `label` words, part numbers and typographic arrows (→, ↗).
- Generated images follow the spec-sheet look: flat technical line drawings or exploded diagrams of abstract parts, `ink` lines on `paper`, one `signal` element, no gradients, no 3D renders, no glow, no robots, ships, characters or franchise motifs.
- The only photograph is the portrait: neutral background, natural light, `radius-full` only in avatars.
