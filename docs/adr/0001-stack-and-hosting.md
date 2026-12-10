# 0001. Site stack and hosting

Date: 2026-12-08 · Status: proposed

## Context

A static, bilingual personal site centered on a Markdown blog, with no backend. It must fit the harness: single verbs, browser acceptance tests, mutation testing and per-PR previews.

## Decision

- **Astro 7 in static mode**, with native i18n and React islands only where interactivity is needed.
- **Node 22 + pnpm 12** as runtime and package manager. pnpm 12's default minimum release age policy is kept as a supply-chain safeguard.
- **TypeScript 6**: `@astrojs/check` 0.9.12 does not support TypeScript 7 yet.
- **Tests:** Vitest (unit), fast-check (properties), Playwright (acceptance), Stryker with the Vitest runner (mutation).
- **Hosting:** Cloudflare Workers with static assets, without the Astro adapter (no SSR). Deploy with `wrangler deploy`; previews with `wrangler versions upload`.

## Alternatives considered

- **Bun instead of pnpm:** Stryker has no official runner for `bun test`. Tests would still run in Vitest on Node, so bun would only replace the package manager at the cost of two runtimes. Can be revisited if Stryker adds official support.
- **Cloudflare Pages:** Cloudflare points new projects to Workers with static assets, which covers this case (static site, custom 404, previews).
- **SSR:** unnecessary for a blog without dynamic content; it would add a runtime in production.

## Consequences

- All content is generated at build time: publishing a post requires a deploy (automatic on merge).
- Moving to SSR later is a T2 change (add the Cloudflare adapter and a Worker script).
