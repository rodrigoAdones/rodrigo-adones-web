# 0004. Production hostname as a Worker Custom Domain declared in wrangler.jsonc

Date: 2026-12-11 · Status: accepted

## Context

ADR 0001 hosts the site on Cloudflare Workers with static assets, but nothing binds the production Worker `rodrigoadones-web` to `rodrigoadones.com`. The production smoke test fails because the hostname does not resolve. The `rodrigoadones.com` zone is already on Cloudflare. The owner chose to bind the hostname in versioned config rather than in the dashboard (F-004, option A).

## Decision

- `wrangler.jsonc` declares the apex `rodrigoadones.com` as the single Custom Domain of `rodrigoadones-web`: `"routes": [{ "pattern": "rodrigoadones.com", "custom_domain": true }]`.
- The entry has no zone fields. `wrangler deploy` in the `deploy` job attaches the domain, and Cloudflare creates the DNS record and certificate.
- The hostname must equal the host of `site` in `astro.config.mjs` (checked by F-004 AC-004-3).

## Alternatives considered

- Attach the domain by hand in the dashboard: works, but the choice is not versioned or reviewable, and the repo would not say where the site is served.
- A zone route (`rodrigoadones.com/*`) with a hand-made proxied DNS record: two moving parts instead of one. Custom Domains also manage the record and certificate.
- Also attach `www.rodrigoadones.com`: would serve duplicate pages with no redirect. Deferred to its own feature (F-004 ASSUMPTION-1).

## Consequences

- Every deploy from `main` (re)asserts the domain. In CI, wrangler overrides a conflicting DNS record or another Worker's claim on the hostname without asking (wrangler 4.171.1, non-TTY path). Zone hygiene is therefore an owner check before changing this entry.
- With `routes` present and `workers_dev` unset, wrangler disables the production Worker's `*.workers.dev` address by default. The site then has a single public hostname.
- `wrangler versions upload` (PR previews) ignores routes and custom domains. The preview Worker and its token never touch the zone.
- Reversing it takes two steps. First, remove the entry and deploy: this does **not** detach the domain, and it re-enables workers.dev by default. Then detach the domain in the dashboard. `wrangler rollback` does not affect domains.
