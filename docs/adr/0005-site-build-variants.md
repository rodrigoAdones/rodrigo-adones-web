# 0005. Site build variants: a fixture-free production build and a build under test

Date: 2026-12-16 · Status: proposed

## Context

Until F-007, `pnpm build` made one site in `dist/`. The acceptance suite ran against it, and CI deployed that same artifact. The suite named the four placeholder posts by slug, title and body, so real posts could not replace them without editing tests, and adding a Spanish post broke F-001's exact title list (PR #13).

F-007 moves the rendering checks onto fixture posts kept with the tests (`tests/acceptance/fixtures/blog/<lang>/`) and makes the rule checks content-agnostic. Fixtures must reach the site the suite tests and must never reach the deployed site. The suite also needs a site with no published post (AC-007-3).

Constraints: `.github/workflows/ci.yml`, `playwright.config.ts`, `eslint.config.js`, `tsconfig.json` and `harness/` are protected. `wrangler.jsonc` deploys `./dist`. Every build must run `scripts/move-en-404.mjs`.

## Decision

- One environment variable, `SITE_BUILD`, selects the variant: `production` (also when unset), `under-test` or `empty`. Any other value fails the build. The variant decides both the content sources and the output directory, so a build with fixtures cannot be written to `dist/`.
- `production`: content config and output exactly as before (`glob` over `./src/content/blog`, output `dist/`, Astro's default cache). This is what CI deploys.
- `under-test`: real posts and fixtures, from one `glob` loader rooted at the project with an explicit `generateId`. The id is `<lang>/<file name>`, the same as the default id for every conforming file. The id function rejects a source that would break that equality or collide with a fixture. Output `node_modules/.site-under-test/dist/`, cache `node_modules/.site-under-test/cache/`.
- `empty`: a loader that stores no entry. Output `node_modules/.site-empty/dist/`, cache `node_modules/.site-empty/cache/`.
- `pnpm build` makes the three variants in sequence, each followed by `scripts/move-en-404.mjs <outDir>`. `pnpm acceptance` sets `SITE_BUILD=under-test`. Playwright's web server inherits the variable, so `astro preview` serves the build under test. The tests read `dist/` as the production build and render `node_modules/.site-empty/dist/` from disk.

## Alternatives considered

- Copy fixtures into `src/content/blog/` before a build and remove them afterwards: an interrupted run leaves fixtures in the real content, one step away from a deploy.
- Build under test in `dist/` and production elsewhere: CI's upload and deploy steps and `wrangler.jsonc` would have to change (protected files and a trigger).
- Two collections (real and fixture): every page that lists posts would change, and fixtures would not use the same collection as real posts (REQ-007-1).
- Composing two `glob` loaders in one collection: each `glob` run deletes the entries it did not load, so the second erases the first.
- Top-level `dist-test/` and `dist-empty/`: clearer to browse, but they need new ignore entries in `eslint.config.js` and `tsconfig.json` (protected), `.prettierignore` and `.gitignore`. Under `node_modules/`, every tool already ignores them.
- A second Playwright web server for the empty site: it needs a change to `playwright.config.ts`, and under the red-first gate (which sets `BASE_URL` and starts no web server) it would fail as an unreachable site rather than on an assertion.

## Consequences

- The browser suite no longer runs on the deployed artifact. `dist/` is checked by its files: AC-007-2, `pnpm contracts`, the F-006 built-file tests, and CI's smoke test after the deploy. The two variants share all code and configuration except the loader's source list and id function, and the output and cache directories.
- `pnpm build` runs three Astro builds, so it takes about three times as long.
- `red-first.mjs` builds the base with `astro build`, which is the production variant once F-007 is on `main`. A later criterion that relies on a fixture would then fail on the base for lack of the fixture, not for lack of the feature. A harness change is proposed in F-007's Log.
- Reversal: drop the variant switch and the extra scripts. `dist/` and the deploy path never changed.
