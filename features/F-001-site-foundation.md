---
id: F-001
tier: T2
status: review
phase: review
triggers: [contracts, i18n-routing, hosting]
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0001-stack-and-hosting.md]
---

## Intent

> "Let's work on a website for my personal brand. I'll discard the one I was building, and let's think of a new one. The site will be frontend only, with React, using Astro."

> "The blog should be the main thing" · "Spanish and English" · "no form" · "Markdown is fine, no CMS" · "SSG"

Desired outcome: the navigable foundation of the site (home, about me and blog in two languages) with the harness working end to end.

Out of scope: visual identity, real content, the projects section, deployment configured on Cloudflare.

## Behavior (EARS)

REQ-001-1: When a visitor opens the home page of a language, the system shall render it in that language with a link to that language's blog.
REQ-001-2: When a visitor opens a blog index, the system shall list only published posts of that language, newest first.
REQ-001-3: When a visitor switches language on a post that has a published translation, the system shall take them to that translation.
REQ-001-4: If a post has no published translation, then the language switch shall take the visitor to the other language's home page.
REQ-001-5: If a visitor requests a route that does not exist, then the system shall respond with the not-found page and status 404.

## Acceptance criteria

AC-001-1 (REQ-001-1)
Given the published site
When a visitor opens the Spanish home page
Then the page is in Spanish and links to /blog/

AC-001-2 (REQ-001-1)
Given the published site
When a visitor opens the English home page
Then the page is in English and links to /en/blog/

AC-001-3 (REQ-001-2)
Given published posts and a draft in Spanish, and one post in English
When a visitor opens each language's blog
Then they see only that language's published posts, newest first

AC-001-4 (REQ-001-3)
Given a Spanish post with a published translation
When the visitor switches language
Then they land on the English translation

AC-001-5 (REQ-001-4)
Given a Spanish post without a translation
When the visitor switches language
Then they land on the English home page

AC-001-6 (REQ-001-5)
Given the published site
When a visitor opens a route that does not exist
Then they get the not-found page with status 404

## Assumptions

- ASSUMPTION-1: rodrigoadones.com is the primary domain and rodrigoadones.dev redirects to it. Reversible by changing `site` in astro.config.mjs.
- ASSUMPTION-2: Spanish is the default language and lives without a prefix (/); English lives under /en/.
- ASSUMPTION-3: the "about me" routes are translated (/sobre-mi/ and /en/about/); post slugs may differ between languages and are linked through `translationKey`.
- ASSUMPTION-4: pnpm is used instead of bun (see ADR 0001).

## Open questions

- [x] Contact form? No.
- [x] CMS? No, Markdown in the repo.

## Tasks

- [x] T1: content and routes contracts (covers AC-001-3, AC-001-4)
- [x] T2: pages per language and language switch (covers AC-001-1, AC-001-2, AC-001-4, AC-001-5)
- [x] T3: 404 page (covers AC-001-6)
- [x] T4: harness v0: verbs, hooks, roles, CI

## Plan

- Static Astro with native i18n: `defaultLocale: es`, `prefixDefaultLocale: false`.
- Living contracts: `contracts/content.ts` (frontmatter schema, used by the collection) and `contracts/routes.json` (public routes, checked against `dist/` by `pnpm contracts`).
- Pure logic in `src/lib/` (routes, translations, post filtering), covered by unit tests, property tests and mutation testing.
- Hosting: Cloudflare Workers with static assets, no adapter (ADR 0001).

## Log

- 2026-12-08: the Astro template generator was not reachable from the working environment; the base was written by hand (equivalent to the minimal template).
- 2026-12-08: `@astrojs/check` 0.9.12 requires TypeScript 5 or 6; TypeScript 6 was pinned even though 7 is available.
- 2026-12-08: mutation testing started at 92% with 6 surviving mutants; tests were strengthened and dead code removed until reaching 100%.
- 2026-12-08: all documentation translated to English at the person's request, including the quoted requests (originally in Spanish). Requests are written in English from now on.
