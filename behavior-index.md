# Behavior index

Generated from the acceptance tests with `pnpm behavior:index`. Do not edit by hand.

| AC | Behavior | Test |
| --- | --- | --- |
| AC-001-1 | the Spanish home page is in Spanish and links to the blog | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-2 | the English home page is in English and links to the English blog | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-3 | the blog lists only published posts of its language, newest first | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-4 | switching language on a translated post leads to its translation | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-5 | switching language on an untranslated post leads to the home page of the other language | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-6 | a missing route shows the not-found page | `tests/acceptance/F-001-base.spec.ts` |
| AC-002-1 | text uses the design system type styles, and post titles shrink below 640px | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-2 | the paper theme uses the paper ground, ink text and ink-muted metadata | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-3 | the ink theme uses the ink ground, light text, ink-muted metadata and its own signal red | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-4 | one left-aligned text column, at most 680px (1240px on home), with margins that narrow with the screen | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-5 | with no stored choice the page follows the system and leaves data-theme unset | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-6 | with no stored choice the page switches live when the system preference changes | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-7 | activating the toggle switches the theme and the choice is remembered on the device | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-8 | a stored choice wins over later changes of the system preference | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-9 | the resolved theme is in place before the body exists, with no script switching it later | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-10 | the theme toggle is a named, keyboard-operable button that reports its pressed state | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-11 | when device storage is refused the toggle still works on the page and nothing is remembered | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-12 | every header has one kicker tag directly above the title | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-13 | kickers read the site name on pages other than home and the date and pillar on posts | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-14 | code blocks follow the design system code style with a language label | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-15 | links follow the Links and focus rules of the design system | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-16 | fonts come from the site origin and nothing is requested from a third party | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-17 | the kicker tag is the only red element, whatever is focused or hovered | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-18 | no shadows, gradients, rounded corners or banned fonts | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-19 | without JavaScript the pages follow the system and the toggle is hidden | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-20 | plain-text fences are labelled with their name, a fence with no language is not, and all are styled | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-002-21 | inline code in the post text uses the code type style | `tests/acceptance/F-002-design-system.spec.ts` |
| AC-003-1 | every table spans the text column, aligned with the paragraphs | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-2 | rows are separated by hairline rules in rule, with no boxes, shading or shadows | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-3 | numbers marked as code in the table use the code style, without a chip | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-4 | text in table body cells that is not code is set like the post body | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-5 | every digit in every published table is set in the full code style | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-6 | header cells of every table use the label style in ink | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-7 | the columns keep the alignment the author set | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-8 | on narrow screens every table of every published post wraps inside the column and the page does not scroll sideways | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-9 | no table uses signal, apart from links in cells | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-11 | the ten-column table fits the column on narrow screens | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-12 | the link in a table cell keeps the running-text link style | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-13 | the same number is as wide in a table header as in the body | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-003-14 | code in a table header keeps the case the author wrote | `tests/acceptance/F-003-markdown-tables.spec.ts` |
| AC-004-1 | the Worker declares rodrigoadones.com as its one custom domain | `tests/acceptance/F-004-custom-domain.spec.ts` |
| AC-004-2 | no hostname other than rodrigoadones.com is declared as a route | `tests/acceptance/F-004-custom-domain.spec.ts` |
| AC-004-3 | the alternate links of both home pages use the declared custom domain over https | `tests/acceptance/F-004-custom-domain.spec.ts` |
| AC-005-1 | the toggle shows the word for light, a track and the word for dark on one line, in label type | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-2 | the word for the theme shown is ink, the other is ink-muted, and hovering changes nothing | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-3 | the track is a square ink hairline box with no fill, and a square ink knob sits at the start or end | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-4 | activating the toggle by click, Enter and Space switches the theme and its state without a reload | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-5 | the toggle shows the stored theme from its first frame, and follows the system only without a stored choice | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-6 | the toggle is one named, keyboard-operable button at the end of the navigation, outlined whole | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-7 | the toggle uses no signal, icon, image, emoji, shadow, gradient or rounded corner in any state | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-8 | at 375px and 320px the toggle stays on one line inside the viewport and the page does not scroll sideways | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-005-9 | with forced colours active the knob stays visible and on the correct side in both states | `tests/acceptance/F-005-theme-switch.spec.ts` |
| AC-006-1 | the built site has an English not-found page that mirrors the Spanish one | `tests/acceptance/F-006-english-not-found.spec.ts` |
| AC-006-2 | the English not-found page is not a public route and the Spanish one remains | `tests/acceptance/F-006-english-not-found.spec.ts` |
| AC-006-3 | the Spanish not-found page links only to the Spanish home | `tests/acceptance/F-006-english-not-found.spec.ts` |
| AC-007-1 | the site under test publishes the fixture posts next to the real ones, and not the draft fixture | `tests/acceptance/F-007-content-agnostic-tests.spec.ts` |
| AC-007-2 | the production build holds the real posts and no fixture post | `tests/acceptance/F-007-content-agnostic-tests.spec.ts` |
| AC-007-3 | a build with no published post shows the empty state on the blog indexes and the home pages | `tests/acceptance/F-007-content-agnostic-tests.spec.ts` |
| AC-008-1 | the eight v2 faces come from the site origin and nothing names Newsreader | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-2 | every page preloads the IBM Plex Sans 400 file and no other font file | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-3 | text is set in the v2 type styles at 1280px | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-4 | below 640px the post title is h1 and nothing scrolls sideways | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-5 | both themes use the v2 colours, navy rather than black in ink | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-6 | the header starts with one home link holding the RA-01 unit tag and the wordmark | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-6 | the English not-found page has the same header (built file) | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-7 | the unit tag and the kicker tag have a 45 degree top-right chamfer and square other corners | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-8 | the header home link shows the full 2px ink focus outline, unclipped by the chamfer | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-9 | every header has one kicker tag, with the kicker, directly above the title | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-10 | the kicker tag is the only red element, at rest, with the toggle focused and over a nav link | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-11 | one caution stripe ends every page, hidden from assistive technology and the same in both themes | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-12 | no rounded corner, shadow, gradient, banned font or background image but the stripe | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-008-13 | the theme mechanism and the toggle work as before, with the v2 palettes | `tests/acceptance/F-008-spec-sheet-look.spec.ts` |
| AC-009-1 | the home kicker tag reads the three pillars and stays the only red element | `tests/acceptance/F-009-home-intro.spec.ts` |
| AC-009-2 | the home page title is the headline of the page language, in h1 type | `tests/acceptance/F-009-home-intro.spec.ts` |
| AC-009-3 | a lede in lede type and ink-muted sits directly under the home title | `tests/acceptance/F-009-home-intro.spec.ts` |
| AC-009-4 | the home link to the blog reads | `tests/acceptance/F-009-home-intro.spec.ts` |
| AC-009-5 | the home page shows the name only in the header wordmark, and its document title is the name | `tests/acceptance/F-009-home-intro.spec.ts` |
| AC-010-1 | the navigation holds a work-with-me link to the services section, between about and the language switch | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-1 | the English not-found page has the same navigation (built file) | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-2 | the home services section has the fragment id, and the work link from another page leads to it | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-3 | the home shows the latest articles as a table of at most two published posts, newest first | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-4 | each listed article is numbered by its position among the published posts, the oldest being 001 | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-5 | a listed article shows its first two tags under the title, and no tag line when it has none | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-6 | the articles table has an ink header bar, underlined Chakra Petch titles, code numbers and hairline rows | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-7 | the author spec sheet has an ink header and exactly five rows, and no results row | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-8 | the articles and the spec sheet sit side by side at 1280px and stack at 390px, in at most 1240px | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-9 | the services section has a label, a heading and three numbered pieces, and no link | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-10 | every page ends with a footer holding the unit tag and the wordmark, then the caution stripe | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-10 | the English not-found page has the same footer (built file) | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-11 | the footer links to the LinkedIn and GitHub profiles first, in the navigation-link style | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-11 | the English not-found page has the same profile links first (built file) | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-12 | at 390px the navigation wraps, nothing scrolls sideways and every link and button is at least 44px | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-13 | the text of the home content and the footer has a contrast of at least 4.5:1 | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-010-14 | from 1024px the navigation and the theme toggle sit at the right edge of the header, the home link at the left | `tests/acceptance/F-010-home-redesign.spec.ts` |
| AC-011-1 | each language publishes a well-formed RSS 2.0 feed with one channel | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-2 | the channel of each feed names the site, its blog, its lede and its language | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-3 | the items of each feed are the posts of its blog index, in index order, with their front matter | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-4 | the production feeds hold exactly the published real posts and no fixture | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-5 | a build with no published post still publishes both feeds, with the channel and no item | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-6 | every page declares the RSS feed of its language in the head | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-7 | the footer ends with an RSS link to the feed of the page language, in the navigation-link style | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-011-7 | the English not-found page has the same footer links (built file) | `tests/acceptance/F-011-rss-feed.spec.ts` |
| AC-012-1 | the latest-posts heading says articles, and no heading says essays | `tests/acceptance/F-012-article-wording.spec.ts` |
| AC-012-2 | the posts table heads its title column Article, between number and date | `tests/acceptance/F-012-article-wording.spec.ts` |
