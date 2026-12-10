# rodrigoadones-web

Rodrigo Adones's personal site and blog. Static Astro, Spanish and English, deployed on Cloudflare.

## Getting started

```sh
bash harness/scripts/install-adapters.sh   # once: copies the Claude Code and GitHub config
pnpm install
pnpm dev            # http://localhost:4321
pnpm verify:quick   # format, lint, types, unit tests
pnpm verify         # everything CI requires
```

Acceptance tests use Playwright: the first time, run `pnpm exec playwright install chromium`.

## How work happens here

This repo uses a harness for agents. Start with:

- `AGENTS.md`: rules, tiers (T0/T1/T2), verbs and roles.
- `intent/product.md`: what the site is and what it is not.
- `features/`: one document per feature, with acceptance criteria traceable to tests.
- `behavior-index.md`: current behavior, generated from the tests.

## Still to configure

- Your GitHub username in `CODEOWNERS`.
- CI secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Domains in Cloudflare: `rodrigoadones.com` (primary) and `rodrigoadones.dev` (redirects).
- Protection for the `main` branch: required checks and CODEOWNERS review.
