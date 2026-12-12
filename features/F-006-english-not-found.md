---
id: F-006
tier: T1
status: review
phase: review
triggers: []
flag: null
links:
  product_intent: ../intent/product.md
  adr: []
---

## Intent

> "The not found page currently only has spanish version. Add a english version for the site"

Desired outcome: a visitor who requests a missing page under `/en/` gets an English not-found page with status 404, a mirror of the Spanish one, while missing pages elsewhere keep getting the Spanish page.

Tier: **T1**. It adds a page, changes the build output and needs new acceptance tests, so it fails the T0 test. It touches no T2 trigger: no `contracts/` change (not-found pages are not public routes), no `src/content.config.ts`, no `astro.config.mjs`, no `wrangler.jsonc` (its `404-page` handling already serves the nearest `404.html`), no personal data and nothing sent from the site. The only build change is the `build` script in `package.json`, which is neither protected nor a trigger.

Out of scope:

- Language detection (for example by `Accept-Language`) and redirects of any kind.
- Any change to the Spanish not-found page (`src/pages/404.astro`).
- Design changes: the English page mirrors the Spanish one exactly (same components, layout and styles).
- New i18n strings, unless one turns out to be needed (none is expected: `notFound.title`, `kicker.site` and `nav.home` already exist in both locales).
- Changes to `astro.config.mjs`, `wrangler.jsonc`, `contracts/` or `playwright.config.ts` (protected).

## Behavior (EARS)

REQ-006-1: The build shall produce an English not-found page at `en/404.html` in the build output (`dist/`). It mirrors the Spanish not-found page with locale `en`: the `notFound.title` and `kicker.site` strings in English, the not-found title with `data-testid="not-found"`, and in its running text a link to the English home `/en/` followed by a link to the Spanish home `/` marked `lang="es"`.

REQ-006-2: The build output shall not contain `en/404/index.html` nor an `en/404/` directory, so `/en/404/` is not served as a public page.

REQ-006-3: When a visitor requests a missing route outside `/en/`, the system shall keep responding with the Spanish not-found page and status 404.

REQ-006-4: When a visitor requests a missing route under `/en/` on the hosting, the system shall respond with the English not-found page and status 404, through the hosting's `404-page` handling (nearest `404.html` up the requested path).

## Acceptance criteria

Common ground: "the built site" is the output of `pnpm build` (`dist/`), read through the DSL. Reading built files is acceptable in the DSL in the same way `hosting.ts` reads repository files. Tests never read `src/`.

AC-006-1 (REQ-006-1)
Given the built site
When its file `en/404.html` is read
Then it exists and is an HTML document whose `<html>` has `lang="en"`
And its not-found title (`data-testid="not-found"`) reads exactly "Page not found", and its document title starts with "Page not found"
And its kicker reads "rodrigoadones.com"
And its running text contains a link with `href="/en/"` and text "Home", followed by a link with `href="/"`, `lang="es"` and text "Inicio"
And its header language switch (`data-testid="lang-switch"`) points to `/`
(Source: AGENTS.md, Conventions: "English under `/en/`" and "UI strings in `src/lib/i18n.ts`"; mirror of the Spanish not-found page.)

AC-006-2 (REQ-006-2)
Given the built site
When its file tree is inspected
Then it contains neither `en/404/index.html` nor an `en/404/` directory, nor an `en/404.html/` directory
And the root `404.html` still exists
(Source: ASSUMPTION-1.)

AC-006-3 (REQ-006-3)
Given the published site (served by `astro preview` in the acceptance run)
When a visitor opens a route that does not exist outside `/en/`, such as `/no-existe/`
Then they get status 404 and the Spanish not-found page: `<html lang="es">` and a not-found title that reads exactly "Página no encontrada"
(Source: F-001's missing-route behaviour, kept unchanged.)

AC-006-4 (REQ-006-4)
Given the hosting configuration (`wrangler.jsonc`)
When it is read
Then its assets `not_found_handling` is `"404-page"`
(Source: Cloudflare's `404-page` handling serves the nearest `404.html`, so with AC-006-1 a missing `/en/...` route gets `en/404.html`. Real serving is an owner check on a Cloudflare preview deploy; see ASSUMPTION-4.)

## Assumptions

- ASSUMPTION-1 (build output): Astro builds `src/pages/en/404.astro` to `dist/en/404/index.html`, which Cloudflare's `404-page` handling does not pick up. The `build` script in `package.json` runs, after `astro build`, a small dependency-free, cross-platform Node step (a script under `scripts/` or inline `node -e`) that moves `dist/en/404/index.html` to `dist/en/404.html` and removes the then-empty `dist/en/404/` directory. Owner's choice, recorded 2026-12-12. Reversible: one page file and one script line.
- ASSUMPTION-2 (fail loudly): if `dist/en/404/index.html` is missing after `astro build`, or `dist/en/404/` holds anything else, the step exits with a non-zero code and a clear message instead of silently skipping. A broken build is safer than a site without the English page or with a stray public `/en/404/`.
- ASSUMPTION-3 (mirror): the English page is `src/pages/en/404.astro`, the Spanish page with locale `en`, English strings, the same `PageHeader` and `Base` (no `alternatePath`, no `section`, so the language switch goes to the Spanish home and no nav item is current), and the running-text links in mirrored order: own-language home first (`/en/`, "Home"), then the other (`/`, "Inicio", `lang="es"`). The two homes are links in running text, so they do not count against the `signal` budget (`design-system/README.md`, Links and focus).
- ASSUMPTION-4 (testing limit): acceptance runs on `astro preview`, which serves only the root `404.html` for any missing path. So no AC requests `/en/<missing>/` through the server; the ACs check the built file, the build tree, the Spanish behaviour and the hosting configuration instead. Real serving on Cloudflare is an owner check after CI (see the Log).
- ASSUMPTION-5 (shared view lists): the English not-found page is not added to the DSL's list of site views served by preview (it cannot be reached there), so earlier features' cross-view tests are unchanged.

## Open questions

None.

## Tasks

Every task must leave `pnpm verify:quick` green. Earlier features' acceptance tests must keep passing without edits.

- [x] T1: English not-found page and build step: add `src/pages/en/404.astro` (ASSUMPTION-3) and the post-build move in the `build` script (ASSUMPTION-1, ASSUMPTION-2). Check the page in both themes (covers AC-006-1, AC-006-2)
- [x] T2: regression guards: confirm the Spanish missing-route behaviour and the hosting `404-page` handling still hold with the new build (covers AC-006-3, AC-006-4)

## Plan

Not needed (T1).

## Log

- 2026-12-12: analysis. Proposed T1: a new page, a build-script change and new acceptance tests, so it fails the T0 test. Checked every T2 trigger: none applies. Facts verified today on a scratch build: Astro 7.4 (`build.format` `directory`, `trailingSlash` `always`) emits `src/pages/en/404.astro` as `dist/en/404/index.html` (and `404.html.astro` as `dist/en/404.html/index.html`), so neither is found by Cloudflare's `404-page` handling as-is; hence the post-build move chosen by the owner (ASSUMPTION-1).
- 2026-12-12: owner check, not an AC: after CI deploys a Cloudflare preview, open `/en/no-existe/` and confirm status 404 with the English page, open `/no-existe/` and confirm the Spanish page, and open `/en/404/` and confirm it is not a 200 page.
- 2026-12-12: note, not a blocker: `Base` emits `<link rel="alternate" hreflang>` with the page's own build path, so the English not-found page will point to `/en/404/`, which no longer exists after the move (the Spanish page has the same kind of self-reference). Not-found pages are not indexed routes, so it is left as is (mirror of the Spanish page).
- 2026-12-12: implemented. Added `src/pages/en/404.astro` (mirror of the Spanish page, ASSUMPTION-3) and `scripts/move-en-404.mjs` (dependency-free, exits 1 with a message if `dist/en/404/index.html` is missing or the directory holds other entries, ASSUMPTION-2); the `build` script is now `astro build && node scripts/move-en-404.mjs`. The script is not extracted to `src/lib/` or unit tested: it is a thin filesystem step, covered by AC-006-1 and AC-006-2. `scripts/` is a new top-level directory (the repo had none). `pnpm build && pnpm acceptance`: 56 passed. T2 needed no code change: AC-006-3 and AC-006-4 pass.
