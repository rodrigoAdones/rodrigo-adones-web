Rodrigo Adones' personal brand: an engineering leader writing about AI-native delivery, platform engineering, delivery measurement (DORA) and commerce & payments in Latin America. The look is **a technical book, not a startup landing page**: warm paper, black ink, serif reading type, monospaced labels, and one red mark per view. Use it for the website and blog, slide decks, LinkedIn posts and carousels, and OG images.

## Principles

Test every decision against these four. If a choice fails one, drop it.

- **Rigorous, not academic.** Numbers, sources and diagrams carry the argument; no decoration carries anything.
- **Clear, not simplistic.** One idea per slide, one point per chart, one red thing per view.
- **Technical, but business-facing.** Code and architecture appear when they explain an outcome, never as wallpaper.
- **Editorial calm.** Generous margins, hairline rules, square corners. No gradients, glows, pastels or shadows.

## Content fundamentals

- Write in the first person singular ("I measured…", "Mido…"). Address the reader as "you" / "tú", never "usted".
- Publish in Spanish or English, one language per piece. Never mix both in the same post or slide.
- Sentence case for every heading and title ("What DORA misses in the AI era"). Uppercase only inside `label`.
- Lead with the claim, then the evidence. Prefer a number to an adjective: "lead time fell from 9 to 4 days", not "dramatically faster".
- Cut hype words: revolutionary, game-changer, unlock, supercharge, disruptivo, potenciar.
- No emoji anywhere: not in posts, slides, carousels or headings.
- Name sources in a `small` caption under each figure: "Source: Senna team deploy log, Q3 2026."

## Color

- `paper` is the ground of every surface; `ink` is the text. These two do 90% of the work.
- `signal` red is a **budget, not a fill**: at most one red element per view and about 5% of any surface. Use it for the signature rule, a link, the one chart series that matters, or the one box in a diagram that is the point.
- `inverse` is the black band: section-opener slides, carousel covers, OG images. Text on it is `on-inverse`; a red rule on it stays `signal`.
- Text on a `signal` fill is `on-signal`, never literal white (the dark theme needs dark text there).
- `ink-muted` is for metadata, captions and code comments, never for body copy.
- `rule` is decorative. If a line carries meaning (a connector in a diagram), draw it in `ink`.
- Both themes, `paper` (light) and `ink` (dark), are first-class: the site follows the system setting through `prefers-color-scheme`, with no JavaScript needed. A `data-theme` attribute on `<html>` overrides it when a manual toggle exists. Slides and social posts use `paper` unless the piece is an `inverse` opener.
- Never add pastels, tints of red or a second accent hue. If a chart needs more categories, use `ink`, `data-muted` and direct labels.

## Typography

- Two families, both on Google Fonts: **Newsreader** (serif, all reading and titles) and **IBM Plex Mono** (labels, code, numbers in tables). Load Newsreader at 400, 500 and 600 (with italics) and IBM Plex Mono at 400 and 500.
- Do not use Inter, Roboto, Poppins, Space Grotesk, Montserrat or any other default "tech" sans. If a sans is ever unavoidable (a third-party embed), let the system UI font render it and say nothing.
- `display` is used once per view: a post title, a cover slide, a carousel cover. Always preceded by a `label` kicker, with `space-1` between them.
- `h1` for slide and page titles, `h2` for post sections, `body` for long-form reading at a 60–72 character measure, `small` for captions and footnotes.
- `label` is always uppercase, with `·` as the separator: `PLATFORM · DELIVERY · 2026`.
- `code` for code blocks, inline code and every number in a table, so digits align.
- Use italics for emphasis; bold only for the single most important phrase in a section.

## Layout, rules and shape

- Spacing comes in five steps: `space-1`, `space-2`, `space-4`, `space-8`, `space-16`. Page and slide margins are `space-16`, section gaps `space-8`, block padding `space-4`.
- Page margins narrow with the screen: `space-16` from 1024px wide, `space-8` from 640px to 1023px, `space-4` below 640px. Below 640px, set the post title in `h1` instead of `display`. Slides and social posts have fixed sizes and keep `space-16`.
- **The signature rule**: a `signal` bar, `signature-rule` tall (4px) and 48px wide, sitting directly above the kicker of a title. It is the brand's mark: use it once per view, on every post header, every slide title and every carousel cover.
- Separate content with `hairline` rules in `rule`, not boxes and not shadows.
- Corners are square (`radius-0`). `radius-sm` only for code blocks; `radius-full` only for the portrait.
- Align everything to a left edge. Centered text is reserved for a single statement slide.
- Figures, diagrams, code blocks and tables share the text column (680px on the blog): their left and right edges line up with the paragraphs. Break out wider only on purpose, past both margins, never past one.
- No left-border accent cards, no rounded "feature cards", no icon grids.

## Links and focus

- Links in running text are `signal`, always underlined (1px, offset 3px), so they never depend on colour alone. Hover turns them `ink`; visited links look the same as unvisited.
- Navigation and footer links are `label` in `ink-muted`, without underline; the current page is `ink`. Hover turns them `ink`.
- Never put a link in `signal` on a `signal` fill, or more than one red link block in a view: a link counts toward the one-red-thing budget only when it stands alone (a call to action).
- Focus is a solid 2px outline in `ink`, offset 2px, on every link and control, in both themes; on an `inverse` surface the outline is `on-inverse`. Never remove it.

## Code

- Code blocks sit on `paper-raised`, with a `hairline` edge in `rule`, `radius-sm`, `space-4` padding and `code` type.
- Syntax colour is **monochrome**: keywords in `ink` at 500 weight, identifiers and strings in `ink`, comments in `ink-muted` italic. Use `signal` only to mark the line the reader must look at.
- Label every block with a `label` above it naming the file or language: `GITHUB-ACTIONS · DEPLOY.YML`.

## Diagrams

- Boxes are square with an `ink` `hairline` stroke and no fill; connectors are `ink` hairlines with plain arrowheads.
- Exactly one element in `signal`: the component, flow or bottleneck the diagram is about.
- Labels in `label` (uppercase mono) inside boxes; prose explanations stay in the caption.
- Apply the same style to Mermaid and LikeC4 output: override their themes to these tokens rather than shipping defaults.

## Charts

- The highlighted series is `signal`; every other series is `data-muted`. One highlight per chart.
- Label series directly at the line end or bar; no legends unless there are more than three series.
- Axis labels and ticks in `label`; gridlines in `rule`, horizontal only.
- Big standalone numbers (a DORA metric on a slide) are set in Newsreader at `display` size or larger, with the unit in `label` underneath.

## Channels

- **Blog post (rodrigoadones.com)**: `paper` ground, signature rule, `label` kicker with date and pillar, `display` title, `body` text at a 68-character measure, figures with `small` captions.
- **Slides (16:9)**: cover and section openers on `inverse`; content slides on `paper`. One idea per slide, title in `h1`, margins `space-16`. Slide types: cover, section, statement, number, code, diagram, chart.
- **LinkedIn carousel (1080 × 1350)**: cover on `inverse` with the signature rule and a `display` title; inner slides on `paper` with `h2` and at most 40 words; last slide repeats the claim and points to the full post.
- **OG / link image (1200 × 630)**: `inverse` band, signature rule, post title in `h1`, `label` with the domain. Generate it from the post's front matter at build time.

## Name and logo

There is no logo. Set the name "Rodrigo Adones" in Newsreader 500 in `ink` (or `on-inverse` on a band), with an optional `label` kicker.

The one mark is the **favicon monogram**: a serif "R" with a short `signal` bar above it, echoing the signature rule over a kicker. It is used only as the site's icon, never inside a page.

- **Where:** browser tab, bookmarks, home-screen and app icons (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` in `public/`). Not in the header, footer, posts, slides, carousels or OG images: those keep the name in type.
- **Colours:** `ink` ground with a `paper` R and the `paper` theme's `signal` bar. In dark mode, `favicon.svg` swaps to an `ink`-theme `ink` ground, an `ink`-theme `paper` R and the `ink` theme's `signal` bar. The PNG and ICO files use the light version only.
- **Signal budget:** the mark sits outside the page, so it does not count toward the one red element per view.
- **Changes:** the files are drawn, not generated at build time. Change them only together, so every size shows the same mark. Do not draw another monogram, icon or mark.

## Imagery and iconography

- No icon set. Use words in `label` and typographic arrows (→, ↗) instead of icons.
- The only photograph is the portrait: neutral background, natural light, shown in black and white or full colour, cropped with `radius-full` only in avatars.
- No stock photos, no AI-generated illustrations, no 3D renders, no gradients.
- The editorial reference is the seriousness of technical-book publishing (restraint, hierarchy, a single strong colour mark), not any publisher's specific covers: never copy a series' layout, engravings or animal motifs.
