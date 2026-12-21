---
id: F-011
tier: T2
status: done
phase: closed
triggers: [contracts, dependency]
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0005-site-build-variants.md, ../docs/adr/0006-rss-feed-urls-and-generation.md]
---

## Intent

> "RSS links to the existing feed (add @astrojs/rss feed if there is none)"

(Rodrigo, F-010 brief, footer item.)

> "move forward with a new feature for RSS"

(Rodrigo, 2026-12-21.)

Background: F-010 DECISION-2 moved the RSS feed and the footer RSS link out of F-010 and into a separate T2 feature (see `features/F-010-home-redesign.md`, Log). There is no feed today. The shared footer (`src/layouts/Base.astro`, on every page) holds "LINKEDIN ↗" and "GITHUB ↗". The F-010 mockup put "RSS" third, after them, in mono uppercase with no arrow.

Desired outcome: each language has an RSS 2.0 feed of its published posts. Every page tells feed readers where its language's feed is, and links to it from the footer.

Tier: **T2**. It adds new public URLs (`/rss.xml`, `/en/rss.xml`), which changes `contracts/routes.json`, and a new dependency (`@astrojs/rss`). Both are triggers: a feed URL that subscribers have saved cannot be moved without breaking them.

Out of scope:

- Full post content in the feed (`content:encoded`), categories, author, `updatedDate` (ASSUMPTION-2).
- An Atom or JSON feed, per-tag feeds, a combined two-language feed.
- An XSLT stylesheet or a human-readable feed page.
- Visible RSS links anywhere other than the footer (blog index, post pages) (ASSUMPTION-8).
- Email subscription or any form (product non-goal; it would also be a trigger).
- Changes to `wrangler.jsonc`, `astro.config.mjs` or `src/content.config.ts`.

## Behavior (EARS)

REQ-011-1: The site shall publish one RSS 2.0 feed per language: Spanish at `/rss.xml`, English at `/en/rss.xml`.

REQ-011-2: The feed of a language shall list, as its items, exactly the published (non-draft) posts of that language, newest first, in the order the blog index of that language uses. Each item shall have the post's title, absolute link, guid, publication date and front-matter description.

REQ-011-3: Each feed shall have a channel with a title, a link to the blog index of its language, a description and a `language` element (`es` or `en`).

REQ-011-4: Where the build is the production build, the feeds shall contain no fixture post.

REQ-011-5: If a language has no published post, the system shall still produce that language's feed as well-formed RSS with its channel and zero items.

REQ-011-6: The site shall declare, in the head of every page, an RSS autodiscovery link to the feed of the page's language.

REQ-011-7: The site shall show in the footer of every page, after the GitHub link, an "RSS" link to the feed of the page's language, in the navigation-link style.

## Acceptance criteria

Common ground for every criterion below, unless it says otherwise:

- **Every view:** as F-010 defines it: the home views, `/sobre-mi/`, `/blog/`, `/en/about/`, `/en/blog/`, every published post linked from the blog indexes (fixtures included), the Spanish not-found page, and the English not-found page read from its built file.
- **Builds (ADR 0005):** "build under test" is the one the preview server serves (real posts and fixtures). "Production build" is `dist/`, read from disk. "Empty build" is `node_modules/.site-empty/dist/`, read from disk.
- **Content-agnostic (AGENTS.md, ADR 0005, F-007):** expected items come from the blog index of the language and from the posts' front matter, read through the content DSL. No criterion names a real post. The only post a criterion may name is the draft fixture, as a known draft.
- **Site origin:** `https://rodrigoadones.com` (the `site` in `astro.config.mjs` and the custom domain of F-004 criterion 3). It is the same in every build.
- **Parsing:** "well-formed" means the body parses as XML with no error. Elements are read by name, not by position in the text.
- **Themes and widths:** both themes, 1280px and 390px, apply only to AC-011-7.

AC-011-1 (REQ-011-1)
Given the build under test
When a client requests `/rss.xml` and `/en/rss.xml`
Then each responds 200 with a well-formed body whose root is `<rss>` with `version="2.0"` and exactly one `<channel>`
And given the production build, `dist/rss.xml` and `dist/en/rss.xml` exist and meet the same conditions
(Source: the request, "add @astrojs/rss feed"; ASSUMPTION-1.)

AC-011-2 (REQ-011-3)
Given each feed of the build under test
When its channel is read
Then `title` is exactly "Rodrigo Adones"
And `link` is `https://rodrigoadones.com/blog/` in the Spanish feed and `https://rodrigoadones.com/en/blog/` in the English feed
And `description` is exactly the home lede of that language, the string F-009 criterion 3 pins
And `language` is `es` in the Spanish feed and `en` in the English feed
(Source: ASSUMPTION-4.)

AC-011-3 (REQ-011-2)
Given each feed of the build under test and the blog index of the same language
When its items are read
Then the number of items equals the number of posts on that index, and the items come in the index order (newest first)
And for the item at each position, `link` is the site origin followed by the path of the index entry at that position, and `guid` equals `link`
And `title` equals the post's front-matter `title`, and `description` equals its front-matter `description` as plain text
And `pubDate` is an RFC 822 date that denotes the same instant as the post's front-matter `pubDate`, at whole-second precision (RSS dates carry no milliseconds)
And no item's link is the draft fixture's path or a post of the other language
And no item has a `content:encoded` element
(Source: the request; `src/lib/posts.ts` (`publishedPosts`); ASSUMPTION-2, ASSUMPTION-3, ASSUMPTION-5.)

AC-011-4 (REQ-011-4)
Given the production build
When `dist/rss.xml` and `dist/en/rss.xml` are read from disk
Then no item's `link` or `guid` has a path segment that starts with `fixture-`
And the items of each feed are exactly the published real posts of that language from the content catalogue (origin real, not draft), newest first, with links built as in AC-011-3
(Source: ADR 0005, "fixtures must never reach the deployed site"; AGENTS.md, Conventions.)

AC-011-5 (REQ-011-5)
Given the empty build
When `rss.xml` and `en/rss.xml` are read from disk
Then each is well-formed RSS 2.0 with exactly one channel whose `title`, `link`, `description` and `language` are as in AC-011-2
And each has zero `<item>` elements
(Source: ADR 0005, `empty` variant; F-007 criterion 3 precedent.)

AC-011-6 (REQ-011-6)
Given every view
When its head is read
Then it holds exactly one `<link rel="alternate" type="application/rss+xml">`
And its `href` is `https://rodrigoadones.com/rss.xml` on Spanish views and `https://rodrigoadones.com/en/rss.xml` on English views (absolute, https, on the custom domain, so F-004 criterion 3 keeps holding)
And its `title` attribute is exactly "Rodrigo Adones", the channel title of AC-011-2
And it has no `hreflang` attribute, so it is not taken for a language alternate
(Source: RSS autodiscovery convention; ASSUMPTION-7.)

AC-011-7 (REQ-011-7)
Given every view, in both themes
When a visitor opens it
Then the footer holds, at its right, exactly three links (`footer-link`), in this order: "LINKEDIN ↗", "GITHUB ↗" and "RSS"
And the RSS link's target, resolved against the page address, has the path `/rss.xml` on Spanish views and `/en/rss.xml` on English views, and the same origin as the page
And the RSS link reads exactly "RSS" on every view, with no arrow, and has the navigation-link style: `label` type, active `--ink-muted`, no underline, `--ink` on hover, not `--signal`, never `aria-current`
And given the build under test, when a client requests the RSS link's target from a Spanish view and from an English view, the response is that language's feed as in AC-011-1
And on the English not-found page, read from its built file, the three footer links and their targets are the same as on English views
(Source: the F-010 mockup ("RSS" third, mono uppercase, no arrow); README, Links and focus: "Navigation and footer links are `label` in `ink-muted`, without underline"; README, Imagery and iconography (↗ marks a link that leaves the site); ASSUMPTION-6.)

## Covered by existing criteria (no new criterion)

New criteria must fail against `main` (red-first), so behaviour that already holds through an existing criterion gets no new ID:

- **44×44 touch target at 390px for the RSS link:** AC-010-12 covers every link in the footer on every view.
- **Contrast ≥4.5:1 of the RSS link text:** AC-010-13 covers every text node in the footer.
- **Signal budget:** AC-002-17 and AC-008-10 on every view. The RSS link is a footer link, not a call to action.
- **Absolute https alternate links on the custom domain:** AC-004-3 reads every `link[rel=alternate]` on the home views, the feed link included. AC-011-6 is written so that it holds.

## Existing criteria re-expressed

F-010 is closed by PR #30. Closed feature docs are not edited (F-007 ASSUMPTION-10, F-008 to F-010 precedent). The test-author changes these assertions. The IDs stay; a test title changes only where noted.

- **AC-010-11** (`tests/acceptance/F-010-home-redesign.spec.ts`, the every-view test around line 766 and the English not-found built-file test around line 812): "exactly two links" becomes "the first two footer links are LinkedIn then GitHub, with those `https://` targets, `label` type, `--ink-muted`, no underline, `--ink` on hover, arrow as a character". "No footer link targets an RSS feed" is removed. "Not `#`, not empty, not a placeholder host" stays for every footer link. "Every footer link is `https://`" applies only to the two profile links, because the RSS link is a same-origin path (ASSUMPTION-6). The count, the order and the RSS link are pinned by AC-011-7. Suggested title: "the footer links to the LinkedIn and GitHub profiles first, in the navigation-link style".
- **AC-002-15** (navigation and footer link rules): the RSS link is a footer link that is never current. The test-author confirms that the `exactTarget` / `aria-current` check handles a target that is not an HTML page.
- **AC-007-2 and any reader that lists built files** (`tests/acceptance/driver/built-files.ts`, `dsl/built-site.ts`): the test-author confirms that the new `.xml` files in `dist/` break no reader that assumes every built file is an HTML page, and that `linksToPaths` is unaffected by the new alternate link.
- **AC-004-3:** unchanged; it must still pass with the feed's alternate link present.

## Assumptions

All are conservative and reversible before launch. Rodrigo confirms them in the plan review. The URLs in ASSUMPTION-1 are the one choice that is costly to reverse after launch.

- ASSUMPTION-1 (feed paths): `/rss.xml` for Spanish and `/en/rss.xml` for English. This follows the site's routing rule (Spanish without a prefix, English under `/en/`) and the `@astrojs/rss` convention, and it is the path most feed readers try first. Alternative: `/blog/rss.xml` and `/en/blog/rss.xml`, which ties the feed to the blog section. Once published, either path must stay (subscribers keep the URL).
- ASSUMPTION-2 (description only): each item carries the front-matter `description` as plain text, not the post body. This is the smallest feed, it never renders Markdown into XML, and it sends readers to the site, where the design and the language switch live. No `content:encoded`, no `category` (tags), no `author`, no `updatedDate`. Full content can be added later without changing any URL.
- ASSUMPTION-3 (no item cap): the feed lists every published post of the language, as the blog index does. With a few dozen posts the file stays small. A cap (for example, the latest 20) can be added later.
- ASSUMPTION-4 (channel copy, no new copy): the channel title is "Rodrigo Adones" in both feeds (`brand.name`). The description is the home lede of each language (`home.lede`, already approved in F-009). The channel link is the blog index of the language. No new user-facing copy is written. If Rodrigo wants feed-specific wording, it is two strings in `src/lib/i18n.ts` and the literals in AC-011-2 and AC-011-6.
- ASSUMPTION-5 (guid): the guid is the item's absolute link (`isPermaLink="true"`), so it changes only when the post URL changes. URLs are already a public contract.
- ASSUMPTION-6 (footer RSS link): the label is "RSS" in both languages (string key in `src/lib/i18n.ts`), with no arrow, because ↗ marks the profile links that leave the site. The target is a root-relative path (`/rss.xml`, `/en/rss.xml`), so the link also works on the preview server. Same hook (`footer-link`) and class as the other footer links.
- ASSUMPTION-7 (autodiscovery link): the href is absolute on the site origin because AC-004-3 requires every `link[rel=alternate]` to be absolute https on the custom domain. The `title` attribute is the channel title. There is no `hreflang` attribute: the page language already decides which feed is linked. One feed link per page (its own language), not both.
- ASSUMPTION-8 (where the feed is shown): only in the footer and the head, as the brief asks. No RSS link on the blog index or on posts.
- ASSUMPTION-9 (contract shape): the feeds go in `contracts/routes.json` under a new key (proposed: `"feeds": { "es": "/rss.xml", "en": "/en/rss.xml" }`), not in `"routes"`. The protected `harness/scripts/contracts.mjs` checks `<route>/index.html` for every entry in `"routes"`, so `/rss.xml` there would fail `pnpm contracts`. Until a person extends that script, the feeds' presence in `dist/` is checked by AC-011-1 and AC-011-4. The architect makes the final call.
- ASSUMPTION-10 (fixtures in the feed under test): the feed of the build under test includes the fixture posts, because it mirrors the blog index of that build. Only the production feed must be free of fixtures (AC-011-4).
- ASSUMPTION-11 (no `atom:link rel="self"`, no XSLT): plain RSS 2.0 as `@astrojs/rss` emits it by default. Validators may warn about the missing self link. The architect may add it in the plan; no criterion pins it either way.
- ASSUMPTION-12 (`Content-Type` not pinned): acceptance tests do not pin the response media type, because the preview server and Cloudflare static assets may differ (`application/xml`, `text/xml` or `application/rss+xml` are all read by feed readers). The architect records in the plan what Cloudflare serves for `.xml`, without changing `wrangler.jsonc`.

## Open questions

- [x] Plan approval by Rodrigo (T2), 2026-12-21 (Log). This includes the new dependency `@astrojs/rss`. In auto mode, adding a dependency is blocked unless Rodrigo asks for that specific action in the session, so the implementer's TI1 needs his explicit request.
- [x] ASSUMPTION-1: confirm `/rss.xml` and `/en/rss.xml` (rather than `/blog/rss.xml` and `/en/blog/rss.xml`) before launch. Changing the path later breaks subscribers.
- [x] ASSUMPTION-4: confirm the channel title and description (reused copy) or provide feed-specific wording.
- Not blocking: whether a person extends `harness/scripts/contracts.mjs` (protected) to check the new `"feeds"` key (Log, proposal (a)).

## Tasks

Architect (phase `spec`, T2):

- [x] TA-A1: plan in this doc: the `@astrojs/rss` version and its peer range against the installed Astro. Endpoint files (`src/pages/rss.xml.ts`, `src/pages/en/rss.xml.ts`) that delegate to one pure builder in `src/lib/`. Feed paths kept next to the route table in `src/lib/i18n.ts`. How `trailingSlash: 'always'` treats `.xml` endpoints in dev, preview and build. That all three build variants (ADR 0005) emit both feeds in their own output directory. What Cloudflare serves for `.xml` (ASSUMPTION-12) (covers AC-011-1 to AC-011-5)
- [x] TA-A2: change `contracts/routes.json` (ASSUMPTION-9). Confirm that `tests/unit/i18n.test.ts` and `pnpm contracts` still pass with the new key. Decide whether the dependency and the feed paths need an ADR (covers AC-011-1)
- [x] TA-A3: set `status: approved` only after Rodrigo approves, then `status: in-progress`, `phase: tests`

Test-author (phase `tests`; every task leaves `pnpm verify:quick` green):

- [x] TT1: DSL and driver: a feed reader that requests a feed from the preview server and reads one from a built file (production, empty). It parses XML without a new dependency (for example the browser's `DOMParser` through the driver) and returns the channel and items as data. The head reader for `link[rel=alternate][type=application/rss+xml]`. `description` added to the content catalogue. No raw selectors in specs (supports AC-011-1 to AC-011-7)
- [x] TT2: new `tests/acceptance/F-011-rss-feed.spec.ts`, one test per criterion, AC-011-1 to AC-011-7. AC-011-7 also gets a built-file test for the English not-found page, as AC-010-11 does
- [x] TT3: re-express AC-010-11 (both tests) and check AC-002-15, AC-007-2, the built-file readers and AC-004-3, as "Existing criteria re-expressed" says
- [x] TT4: red-first against `main` (every new criterion fails on an assertion, not on an exception: a missing feed file or a 404 must be reported as a failed expectation). Then `pnpm behavior:index`, `pnpm features:check`, `pnpm trace`; results in the Log

Implementer (phase `implementing`):

- [ ] TI1: add `@astrojs/rss` only after Rodrigo explicitly asks for it (Open questions); `pnpm install --frozen-lockfile` afterwards; `pnpm security` result in the Log (covers AC-011-1)
- [x] TI2: pure feed logic in `src/lib/` with unit tests: items from `publishedPosts` (drafts out, other language out, newest first, ties as on the index), absolute link and guid from `postPath` and the site origin, channel fields per locale, zero posts (covers AC-011-2, AC-011-3, AC-011-5; mutation testing applies)
- [x] TI3: the two endpoints; feed paths and the `footer.rss` string in `src/lib/i18n.ts` (covers AC-011-1, AC-011-4, AC-011-5)
- [x] TI4: `Base.astro`: the autodiscovery link in the head; the RSS footer link after GitHub (covers AC-011-6, AC-011-7)
- [x] TI5: done check: `pnpm verify` green. Following the `verify` skill, screenshots of the footer in paper and ink at 1280px and 390px, and `dist/rss.xml` / `dist/en/rss.xml` checked by eye (no fixture). Open the PR. No merge, no deploy

## Plan

Architect, 2026-12-21. Status: **approved by Rodrigo on 2026-12-21** (D1 = option A, `@astrojs/rss` 4.0.20; D2 and D3 confirmed; see Log). Contract and ADR 0006 applied.

### P1. Dependency: `@astrojs/rss` (decision D1)

- **Not verified offline.** `@astrojs/rss` is not in `node_modules` or the lockfile, and the architect has no registry access. Its peer range against `astro@7.4.14` and its own dependencies (historically `fast-xml-parser` plus a small colour library) are unknown for the current release.
- Before approving, Rodrigo runs (read-only): `pnpm view @astrojs/rss version peerDependencies dependencies`. Accept the dependency only if any `astro` peer range includes `7.4.14` and the dependencies have no `high` advisory.
- Command for TI1 (exact pin, like `@astrojs/react` and `astro`): `pnpm add --save-exact @astrojs/rss@<version from pnpm view>`, then `pnpm install --frozen-lockfile` and `pnpm security`. It goes in `dependencies`, next to `@astrojs/react`.
- **Fallback (option B), with no dependency:** a pure serialiser `serializeRss(feed): string` in `src/lib/feed.ts` that writes the XML by hand (about 50 lines).
  - For: no supply-chain surface, no peer-range risk on Astro upgrades, and every byte is mutation-tested.
  - Against: escaping and the RSS structure become ours to get right, and future extras (`content:encoded`, `atom:link`) are ours to write. Unit tests must cover escaping in particular (P4).
  - Use B if the `pnpm view` check fails, if `pnpm security` flags the dependency, or if Rodrigo prefers no dependency. The output contract (AC-011-1 to AC-011-5) is the same either way, so the tests do not depend on this choice.
- Architect's recommendation: A (the brief names it), with B as the fallback.

### P2. Paths and the contract

- `contracts/routes.json` gets a new key, `"feeds": { "es": "/rss.xml", "en": "/en/rss.xml" }` (ASSUMPTION-9 confirmed; ADR 0006 holds the URL decision). This is an expand-only change, compatible with what is published. `harness/scripts/contracts.mjs` reads only `routes` and `posts`, so `pnpm contracts` stays green. `tests/unit/i18n.test.ts` reads only `routes`, so it stays green.
- `src/lib/i18n.ts`: a `FEEDS: Record<Locale, string>` next to `ROUTES`, and `feedPath(locale)`. The implementer adds a unit test, like "matches the public routes contract", that compares `feedPath` for each locale with `contract.feeds`.
- New UI string `footer.rss: 'RSS'` in both locales (ASSUMPTION-6). The channel title reuses `brand.name` and the description reuses `home.lede` (ASSUMPTION-4).

### P3. Pure builder: `src/lib/feed.ts` (mutation-tested, `stryker.config.json` already covers `src/lib/**/*.ts`)

- `buildFeed(posts, locale, site): Feed`. Input: posts with `id` and `data.{title, description, pubDate, lang, draft}` (extend `PostLike` or a local `FeedPostLike`). Output: plain data, with no Astro import:
  - `channel`: `{ title: t(locale,'brand.name'), link: new URL(routeFor('blog',locale), site).href, description: t(locale,'home.lede'), language: locale }`.
  - `items`: `publishedPosts(posts, locale).map(...)`, each `{ title, description, link, guid: link, pubDate }`, where `link = new URL(postPath(slugFromId(id), locale), site).href`. Reusing `publishedPosts` on the same `getCollection('blog')` result gives exactly the blog index order, ties included (`Array.prototype.sort` is stable).
- `rfc822(date)` = `date.toUTCString()` (for example `Mon, 21 Dec 2026 00:00:00 GMT`), only needed in option B. `@astrojs/rss` formats `pubDate` itself.
- Option B only: `escapeXml(text)` and `serializeRss(feed)` live in the same module (P4).
- Unit tests (TI2): drafts out, other language out, newest first, tie order equals `publishedPosts`, absolute https links on `site`, guid equals link, channel per locale, zero posts gives zero items. In option B also escaping, well-formed output and the RFC 822 format, with `fast-check` properties for escaping.

### P4. XML escaping

- Text nodes (title, description) and attribute values: replace `&` first, then `<`, `>`, `"` and `'` with entities. Remove the characters XML 1.0 forbids (U+0000 to U+0008, U+000B, U+000C, U+000E to U+001F, U+FFFE, U+FFFF) so that a stray control character in front matter cannot make the whole feed unparseable.
- Option A: `@astrojs/rss` builds the XML with an XML builder that escapes text. TI2 still adds a unit or acceptance-adjacent check with a title that contains `&`, `<` and quotes, through the endpoint output or `buildFeed` plus the library, so a library regression shows. Do not pass pre-escaped strings, or they get escaped twice.
- Links come from `new URL(...).href`, which percent-encodes non-ASCII slugs. Note for the test-author: compare links as resolved URLs (`new URL(entry, origin).href`), not as raw strings, so that a non-ASCII slug still matches the index entry.
- No CDATA and no HTML in descriptions (ASSUMPTION-2).

### P5. Endpoints

- `src/pages/rss.xml.ts` and `src/pages/en/rss.xml.ts`, each about 6 lines: `export const GET: APIRoute = async ({ site }) => …` with `buildFeed(await getCollection('blog'), '<locale>', site!)`.
  - Option A: pass the result to `rss({ title, description, site, items, customData: '<language>xx</language>', trailingSlash: false })`. Links are already absolute and already end in `/`, so `trailingSlash: false` stops the library from touching them.
  - Option B: return `new Response(serializeRss(feed), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })`.
- `output: 'static'` prerenders both endpoints at build time. A route with a file extension is written as a file (`dist/rss.xml`, `dist/en/rss.xml`), not as `rss.xml/index.html`, under the default `build.format: 'directory'`.
- **`trailingSlash: 'always'`:** Astro does not apply it to endpoints whose path has a file extension, so `/rss.xml` is served in dev and preview with no redirect or 404. This is from Astro's documented behaviour and has not been rerun here. AC-011-1 (a request to the preview server) proves it for preview. TI3 also checks `astro dev` by hand (`curl -sI localhost:4321/rss.xml` gives 200). If dev ever 404s, the build and preview are unaffected (static file), and a dev-only problem gets recorded, not worked around with a config change (`astro.config.mjs` is a trigger and out of scope).
- No `atom:link rel="self"` (ASSUMPTION-11 kept: smallest output, and no criterion asks for it). It can be added later without a URL change.

### P6. Build variants (ADR 0005)

- The endpoints call the same `getCollection('blog')` as the blog index, so each variant's loader decides the items, and each variant writes into its own `outDir`:
  - `production`: `dist/rss.xml` and `dist/en/rss.xml`, real posts only. Fixtures cannot appear because the production loader does not see them (AC-011-4).
  - `under-test`: `node_modules/.site-under-test/dist/…`, real posts plus fixtures (ASSUMPTION-10).
  - `empty`: `node_modules/.site-empty/dist/…`, channel with zero items (AC-011-5). Both options must emit a `<channel>` with no `<item>` and no error on an empty array. TI2 unit-tests this for B and TI3 checks it for A.
- `scripts/move-en-404.mjs` only touches `en/404/`, so it is unaffected. Readers that walk `dist/` filter on `.html` (`dsl/built-site.ts`), and TT3 confirms the rest.

### P7. `Base.astro` (head and footer)

- Head, after the existing hreflang alternates: `<link rel="alternate" type="application/rss+xml" title={t(locale,'brand.name')} href={new URL(feedPath(locale), Astro.site)} />`. It is absolute on the site origin (AC-004-3) and has no `hreflang` (ASSUMPTION-7). Both not-found pages use `Base`, so they get it too.
- Footer, third in `.footer-links`, after GitHub: `<a class="label nav-link" href={feedPath(locale)} data-testid="footer-link">{t(locale,'footer.rss')}</a>`. The href is root-relative, has no arrow and no `aria-current` (ASSUMPTION-6). It uses no new token or style, so `pnpm design:check` is unaffected.

### P8. What Cloudflare serves (ASSUMPTION-12)

- `wrangler.jsonc` serves `./dist` as static assets. A request for `/rss.xml` matches the file exactly. `html_handling` (default `auto-trailing-slash`) only rewrites `.html` paths, and `not_found_handling: 404-page` applies only on a miss.
- Content-Type comes from the file extension, not from the endpoint's `Response` headers, because those are discarded at build time. **Expected: `application/xml`, not verified offline.** All major readers accept `application/xml`, `text/xml` and `application/rss+xml`. After the deploy, Rodrigo checks with `curl -sI https://rodrigoadones.com/rss.xml` and records the result in the Log.
- To serve `application/rss+xml` later, `public/_headers` (a Workers static-assets feature, no `wrangler.jsonc` change) would do it. That is out of scope and a separate decision.

### P9. Risks and rollback

| Risk                                                                        | Mitigation                                                                                           |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `@astrojs/rss` peer range excludes Astro 7, or blocks a later Astro upgrade | Check with `pnpm view` before TI1; option B removes the dependency without changing the output       |
| A fixture leaks into the production feed                                    | Production loader excludes fixtures (ADR 0005); AC-011-4 reads `dist/` from disk                     |
| Feed URL regret after launch                                                | ADR 0006; confirm ASSUMPTION-1 now. Later moves need `public/_redirects` and still lose some readers |
| Bad character in front matter breaks the XML                                | Escaping plus removal of forbidden characters (P4); AC-011-1 parses every feed                       |
| Existing tests that count footer links or alternates                        | TT3 re-expresses AC-010-11 and checks AC-002-15, AC-004-3 and AC-007-2                               |
| `pnpm contracts` does not check feeds                                       | AC-011-1 and AC-011-4; proposal (a) in the Log for a person                                          |

Rollback: before the first deploy, revert the PR (no data, no hosting change). After the deploy, revert the code but keep serving a valid feed at both paths (or a `_redirects` entry) rather than letting subscribers hit a 404. `wrangler.jsonc`, `astro.config.mjs` and `src/content.config.ts` are not touched.

### Decisions for Rodrigo

- **D1:** `@astrojs/rss` (A, after the `pnpm view` check) or the hand-written serialiser (B). Approving A also means explicitly asking for the `pnpm add` in TI1.
- **D2:** confirm the feed URLs `/rss.xml` and `/en/rss.xml` (ASSUMPTION-1, ADR 0006). This is the one choice that cannot be undone after launch.
- **D3:** confirm the reused channel copy (ASSUMPTION-4) and leaving out `atom:link rel="self"` (ASSUMPTION-11).

## Log

- 2026-12-21: analysis.
  - **Read:** AGENTS.md, `harness/roles/analyst.md`, `harness/templates/feature.md`, `intent/product.md`, `contracts/routes.json`, `contracts/content.ts`, `docs/adr/0005-site-build-variants.md`, `features/F-010-home-redesign.md`, `design-system/README.md` (Links and focus, Imagery and iconography), `src/layouts/Base.astro`, `src/lib/posts.ts`, `src/lib/i18n.ts`, `astro.config.mjs` (`site`, `trailingSlash`), `harness/scripts/contracts.mjs`, `tests/acceptance/dsl/content.ts`, and, to find which existing criteria the feed touches: AC-004-3 (`F-004-custom-domain.spec.ts`), the built-file readers (`driver/built-files.ts`, `dsl/built-site.ts`) and the AC-010-11 tests.
  - **Tier:** T2 (new public routes in `contracts/routes.json`, new dependency). Branch `f011/rss`, from `main` after F-010 merged (PR #29); F-010 close-out is PR #30.
  - **Phase:** left at `status: draft`, `phase: spec` for the architect's plan and Rodrigo's approval (analyst rule 7).
  - **Findings that shape the plan:** (1) `contracts.mjs` (protected) expects `<route>/index.html` for every entry in `"routes"`, so the feeds cannot simply be added there (ASSUMPTION-9). (2) AC-004-3 requires every `link[rel=alternate]` on the home views to be absolute https on the custom domain, so the autodiscovery href must be absolute (ASSUMPTION-7). (3) `astro.config.mjs` has `trailingSlash: 'always'`; the architect confirms that `.xml` endpoints are exempt (TA-A1). (4) The content DSL catalogue has no `description` yet; TT1 adds it.
- 2026-12-21: **proposals for a person (protected files, not blockers):**
  - (a) `harness/scripts/contracts.mjs`: also check every path under a `"feeds"` key in `contracts/routes.json` as a file in `dist/` (for example `dist/rss.xml`), so the contract check covers the feeds.
  - (b) `design-system/README.md`, Links and focus: state that ↗ marks only links that leave the site, so internal footer links such as RSS carry no arrow (ASSUMPTION-6).
- 2026-12-21: architect (TA-A1, TA-A2).
  - **Read:** `harness/roles/architect.md`, `harness/templates/adr.md`, this doc, `contracts/routes.json`, `contracts/content.ts`, `docs/adr/0005-site-build-variants.md`, `harness/scripts/contracts.mjs`, `harness/scripts/paths.mjs`, `harness/hooks/guard-paths.mjs`, `package.json`, `astro.config.mjs`, `wrangler.jsonc`, `src/lib/i18n.ts`, `src/lib/posts.ts`, `src/layouts/Base.astro`, `src/components/pages/BlogIndexPage.astro`, `scripts/move-en-404.mjs`, `tests/unit/i18n.test.ts`, and the alternate-link and built-file readers in `tests/acceptance/`.
  - **TA-A1:** plan written (Plan, P1 to P9). The `@astrojs/rss` peer range and Cloudflare's `.xml` Content-Type are **not verified** (no registry or network access). The Plan gives the check command for each.
  - **TA-A2 decisions:** the `"feeds"` key (ASSUMPTION-9 confirmed). It is expand-only, `contracts.mjs` and `tests/unit/i18n.test.ts` read only `routes` and `posts`, so both stay green. An ADR is warranted (feed URLs are a lasting public commitment, and the dependency or fallback choice): ADR 0006.
  - **BLOCKED-1 (TA-A2 not applied):** the path guard (`harness/hooks/guard-paths.mjs`) takes the first feature with `status: in-progress` as the active work. On this branch that is still F-010 (T1, `phase: review`), because its close-out (PR #30) is not merged here. So writes to `contracts/` (a T2 trigger under a T1 feature) and `docs/adr/` (not writable in `review`) are refused. The architect did not work around the guard or edit F-010. The ready-to-apply files are drafts outside the tree: `contracts/routes.json` (adds `"feeds": { "es": "/rss.xml", "en": "/en/rss.xml" }` and updates `$comment`) and `docs/adr/0006-rss-feed-urls-and-generation.md`. To unblock: merge PR #30 into `main` and rebase `f011/rss` on it (F-010 then becomes `done`, and F-011 is the only open feature). Then the architect applies both files, runs `pnpm test` and `pnpm build && pnpm contracts`, and adds `../docs/adr/0006-rss-feed-urls-and-generation.md` to `links.adr`.
  - **Proposal for a person (protected, not a blocker):** (c) `harness/scripts/paths.mjs`, `activeFeatureLite`: when several features are open, prefer the one matching the branch prefix (`f011/` → F-011), so that a pending close-out PR does not lock the next feature's spec phase.
  - **Status:** left at `status: draft`, `phase: spec`. **Inbox:** plan awaiting Rodrigo's approval (decisions D1 to D3 in the Plan), and BLOCKED-1.
- 2026-12-21: **plan approved** (TA-A3). Rodrigo, in the session: "I approve the plan. use the astro library".
  - **D1:** option A, `@astrojs/rss` 4.0.20, pinned exactly. The coordinator ran `pnpm view`: no `peerDependencies`; dependencies `zod` ^4.6.7, `piccolore` and `fast-xml-parser`. The peer-range concern in P1 is resolved. Rodrigo's message is his explicit request for TI1, but the dependency is not installed yet (the coordinator installs it). Option B stays the fallback in ADR 0006.
  - **D2:** `/rss.xml` and `/en/rss.xml` confirmed (ASSUMPTION-1).
  - **D3:** defaults confirmed: channel title "Rodrigo Adones", the home lede as description (ASSUMPTION-4), no `atom:link rel="self"` (ASSUMPTION-11), description-only items (ASSUMPTION-2).
  - **BLOCKED-1 closed:** PR #30 is merged and `f011/rss` is rebased on `main`, so F-010 is `done` and F-011 is the only open feature. Applied `contracts/routes.json` (new `"feeds"` key) and `docs/adr/0006-rss-feed-urls-and-generation.md` (status accepted), and added the ADR to `links.adr`.
  - **State:** `status: in-progress`, `phase: tests`. It went through `in-progress` + `spec` first so the guard allowed the contract and ADR writes. The template's intermediate `approved` state was skipped, because the role moves straight to `in-progress` / `tests`.
  - **Checks** (run by the coordinator after the architect's edits): `pnpm features:check` OK; `pnpm test` 119/119; `pnpm build && pnpm contracts` OK; Prettier clean on the three changed files.
- 2026-12-21: test-author (TT1 to TT4; phase set to `implementing`).
  - **DSL and driver:** `driver/feeds.ts` (feed parsing with the browser's `DOMParser`, no new dependency; a body that is not XML comes back as `wellFormed: false`, never an exception; head reader for `link[type=application/rss+xml]`), `dsl/feeds.ts` (`Feeds`: request a feed, request a link target, read the production and empty-build files), `readEmptyBuildFile` in `driver/empty-site.ts`, and `description` in the content catalogue (`driver/content-sources.ts`, `dsl/content.ts`).
  - **Spec:** `tests/acceptance/F-011-rss-feed.spec.ts`, AC-011-1 to AC-011-7, plus the built-file test of the English not-found footer. AC-011-3 compares each item with the blog index entry at the same position and with the post's front matter; links are compared as resolved URLs (`new URL(path, origin).href`). AC-011-4 compares item links as a set against the real published posts and checks that dates do not increase (ties have no pinned order). AC-011-7 checks the footer at 1280px and 390px in both themes; "at the right of the footer" and hover are checked at 1280px only, as AC-010-11 does, and the feed request from the link target runs once per view (paper, 1280px).
  - **TT3:** AC-010-11 (both tests) re-expressed: the first two footer links are LinkedIn then GitHub; `#`, empty and placeholder targets are refused for every footer link; `https://` only for the two profile links; the RSS prohibition and the count of two are gone. AC-002-15 reads `role=navigation` links (the header), so the footer RSS link never reaches it: no change needed. AC-007-2 and the built-file readers: `postPageSlugs` only matches `<slug>/index.html`, `pages()` filters on `.html`, and `files()` is only filtered by prefix, so the `.xml` files break nothing. `linksToPaths` reads anchors and `link[href]`, and the new alternate link (own origin `https://rodrigoadones.com`) only adds an origin to its own-origin set. AC-004-3 reads every `link[rel=alternate]` and requires the custom domain over https, which the feed link must satisfy (AC-011-6).
  - **Red-first** (build of this branch, preview of the build under test): 8 new tests fail on assertions, none on an exception: AC-011-1 to AC-011-3 (status 404 instead of 200), AC-011-4 and AC-011-5 (feed file absent), AC-011-6 (no RSS link in the head), AC-011-7 both tests (footer has two links, not three). The other 94 pass, AC-010-11 included. The parser was checked once on a hand-written feed (channel, item, `content:encoded`, entity, and a non-XML body), so a correct feed can pass.
  - **Not testable here:** the `Content-Type` of the served feed (ASSUMPTION-12) and what Cloudflare serves for `.xml`; `pnpm contracts` coverage of the feeds (proposal (a)); a validator run on the feed (no network).
- 2026-12-21: implementer (TI2 to TI4).
  - **Done:** `FEEDS`/`feedPath` and `footer.rss` in `src/lib/i18n.ts` (unit test against `contract.feeds`); pure `buildFeed` in `src/lib/feed.ts` (reuses `publishedPosts`, `postPath`, `slugFromId`; unit tests, plus tests of the `@astrojs/rss` output: escaping once, empty channel, RFC 822 date, permalink guid); endpoints `src/pages/rss.xml.ts` and `src/pages/en/rss.xml.ts`; `Base.astro` autodiscovery link and third footer link (nav-link style, `footer-link` hook, no arrow).
  - **Decision:** the channel link is the blog index, but `@astrojs/rss` writes its `site` option as the channel link, so the endpoints pass `site: channel.link`. Item links are already absolute and are not touched by the library. The channel `language` goes through `customData`.
  - **Results:** `pnpm verify:quick` green (131 unit tests); `pnpm build` ok; `pnpm acceptance` 102/102; `pnpm mutation` 96.87% (`feed.ts` 100%). `dist/rss.xml` and `dist/en/rss.xml` read by eye: one real post each, no fixture, escaped apostrophes. `astro dev` serves `/rss.xml` and `/en/rss.xml` with 200 `application/xml`. Footer screenshots (home paper desktop, home ink mobile) opened: RSS third, same style as the profile links, no overflow.
  - No new ASSUMPTION. `pnpm verify` and the PR (TI5) are left to the coordinator.
- 2026-12-21: test-author (phase set to `tests` for this edit, back to `implementing`), Codex review of F-011. (1) AC-011-3 reworded and tested at whole-second precision. (2) AC-011-4 judges the order on the front-matter dates of the posts the items link to, with ties allowed, instead of the feed's own dates. (3) The English not-found built-file test resolves the RSS target against `http://built-site.test/en/404.html`, so a relative `en/rss.xml` fails. The forbidden-XML-character finding goes to the implementer.
- 2026-12-21: implementer, Codex finding (reports/review/F-011.md). `buildFeed` now removes the characters XML 1.0 forbids from item titles and descriptions through `xmlText` (plan P4): C0 controls except tab, newline and carriage return, lone surrogates, U+FFFE and U+FFFF. Unit tests cover vertical tab, NUL, other controls, lone surrogates, U+FFFE/U+FFFF removed and tab, newline, emoji, U+10FFFF kept.
- 2026-12-21: Codex review (`reports/review/F-011.md`, base origin/main af24f3d): **approve with changes**. Four findings, all fixed: XML-forbidden characters in item text (edf0107, plan P4); whole-second date precision in AC-011-3, item order checked against front-matter dates, and the English 404 RSS target resolved against the page URL (2c514b1).
- 2026-12-21: TI5. `pnpm verify` green on edf0107: unit 134/134, acceptance 102/102, contracts and traceability OK, mutation 97.14, `pnpm audit --audit-level high` passes (9 moderate, same as main). Phase set to `review`; PR opened from `f011/rss`. After deploy: `curl -sI https://rodrigoadones.com/rss.xml` to record the served Content-Type (ASSUMPTION-12).
- 2026-12-21: owner set F-011 to done after PR #31 (merge 92d8d38) was merged. Still open, none blocking: confirm the served Content-Type after deploy (`curl -sI https://rodrigoadones.com/rss.xml`, ASSUMPTION-12); the protected-file proposals in this Log (`contracts.mjs` checks the `feeds` paths, `paths.mjs` picks the active feature by branch, README rule that ↗ marks only links that leave the site), for Rodrigo to apply.
