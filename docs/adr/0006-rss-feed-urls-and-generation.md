# 0006. RSS feeds: one per language at /rss.xml and /en/rss.xml

Date: 2026-12-21 · Status: accepted

## Context

F-011 adds an RSS 2.0 feed of published posts per language. Feed readers keep the URL they subscribed to and rarely follow a moved feed, so the path is a lasting public commitment (`contracts/routes.json`). The site is static (`output: 'static'`, `trailingSlash: 'always'`) and served from `./dist` by Cloudflare static assets. ADR 0005 builds three variants, and only `production` reaches the host. The request names `@astrojs/rss`. Every new dependency adds supply-chain surface and must accept the pinned Astro major (7.4.14).

## Decision

- Paths: `/rss.xml` (Spanish) and `/en/rss.xml` (English), recorded under `"feeds"` in `contracts/routes.json`. They follow the routing rule (Spanish unprefixed, English under `/en/`) and the path readers try first.
- Generation: two prerendered endpoints (`src/pages/rss.xml.ts`, `src/pages/en/rss.xml.ts`) that call one pure builder in `src/lib/feed.ts`. The builder maps `publishedPosts` (the blog index's own ordering) to channel and item data. `@astrojs/rss` 4.0.20 (exact pin) serialises the feed. It declares no peer dependencies, and its dependencies are `zod`, `piccolore` and `fast-xml-parser`.
- Content: title, absolute link, guid (= link, permalink), RFC 822 `pubDate` and the front-matter description as plain text. No full content and no `atom:link rel="self"`.

## Alternatives considered

- `/blog/rss.xml` and `/en/blog/rss.xml`: ties the feed to the blog section, but it is less discoverable, and the blog index is already the channel link.
- One combined feed for both languages: subscribers would get posts in a language they may not read, and the channel `language` element could not be right.
- `/feed.xml` or `/atom.xml` (Atom): no reader needs them, and the request asks for RSS.
- Hand-written XML in `src/lib/` with no dependency: fully mutation-tested and no supply-chain surface, but it reimplements escaping that a maintained library already gets right. It stays the fallback if the library ever blocks an Astro upgrade or gets a high advisory. The output contract does not change either way.

## Consequences

- Two URLs that must keep working for as long as the site exists. Moving them later needs a permanent redirect (for example `public/_redirects` in Cloudflare static assets) and stays imperfect for readers that ignore redirects.
- `harness/scripts/contracts.mjs` only checks `"routes"` and `"posts"`. Until a person extends it, the feeds' presence in `dist/` is checked by AC-011-1 and AC-011-4.
- Description-only items keep the feed small and avoid rendering Markdown into XML. Full content can be added later without changing a URL.
- Reversal before launch: revert the PR. After launch: keep serving the files (an empty channel is acceptable) rather than removing them.
