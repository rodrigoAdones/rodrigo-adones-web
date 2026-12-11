---
id: F-004
tier: T2
status: done
phase: closed
triggers: [hosting]
flag: null
links:
  product_intent: ../intent/product.md
  adr: [../docs/adr/0001-stack-and-hosting.md, ../docs/adr/0004-production-custom-domain.md]
---

## Intent

> "move forward with option A"

Context for the quote (owner's decision, 2026-12-11). The production deploy fails its smoke test because nothing answers at https://rodrigoadones.com. Option A was presented to the owner and chosen on 2026-12-11. It attaches `rodrigoadones.com` to the Cloudflare Worker `rodrigoadones-web` as a custom domain, declared in `wrangler.jsonc` so the choice is versioned in the repo:

```jsonc
"routes": [{ "pattern": "rodrigoadones.com", "custom_domain": true }]
```

`www.rodrigoadones.com` could optionally be added as well (settled in ASSUMPTION-1).

Desired outcome: every deploy from `main` publishes the site at https://rodrigoadones.com, and the existing production smoke test in CI passes. The custom domain is declared in `wrangler.jsonc` rather than set up by hand in the dashboard.

Tier: T2. It edits `wrangler.jsonc`, a hosting trigger in AGENTS.md. It also changes what is reachable on the public internet, and it depends on Cloudflare account permissions that only the owner controls.

Out of scope:

- `www.rodrigoadones.com`, whether served or redirected (ASSUMPTION-1).
- `rodrigoadones.dev` and its redirect to `.com` (F-001 ASSUMPTION-1; still an open bet in `intent/product.md`).
- Redirect rules, Worker code, or any other runtime script. The site stays assets only, with no SSR (ADR 0001).
- Changing `workers_dev`, `preview_urls` or the preview Worker `rodrigoadones-web-preview` (ASSUMPTION-2, ASSUMPTION-4).
- Changes to `.github/workflows/ci.yml`. The file is protected. Proposals are in the Log.
- Changes to `astro.config.mjs`: `site` is already `https://rodrigoadones.com`.
- Security headers, HSTS, cache rules, analytics.

## Behavior (EARS)

REQ-004-1: The system shall declare `rodrigoadones.com` (apex, no scheme, path or wildcard) as a custom domain of the Worker `rodrigoadones-web` in `wrangler.jsonc`, so that `wrangler deploy` attaches the Worker to that hostname.

REQ-004-2: The system shall declare no other hostname as a route or custom domain in `wrangler.jsonc` (ASSUMPTION-1).

REQ-004-3: The hostname declared as the custom domain shall be the same as the host of the site's canonical origin (`site` in `astro.config.mjs`, which the built pages use in their `hreflang` alternate links). This keeps the address the site is served from and the address it advertises in step.

REQ-004-4: While the custom domain is added, the system shall keep the existing Worker configuration unchanged: Worker name `rodrigoadones-web`, assets served from `./dist`, `not_found_handling: "404-page"`, and no `main` script. Verified together with REQ-004-1 by AC-004-1 (DECISION-4).

REQ-004-5 (production; verified after deploy, see "Production verification"): When the `deploy` job on `main` has run `wrangler deploy`, the system shall answer `https://rodrigoadones.com/`, `/en/`, `/blog/` and `/en/blog/` with status 200, and a route that does not exist with the not-found page and status 404.

## Acceptance criteria

AC-004-1 to AC-004-3 are checked in the repo, before deploy, by acceptance tests that `pnpm verify` runs. The tests read `wrangler.jsonc` as JSONC, so comments and trailing commas are allowed, and they read the built site. REQ-004-5 cannot be observed before a deploy. It has no AC of its own, because every AC needs a test that `pnpm verify` runs (`harness/scripts/trace.mjs`). It is covered by the PV items below and by the existing smoke test in CI.

AC-004-1 (REQ-004-1)
Given `wrangler.jsonc` in the repo
When its `routes` are read
Then there is exactly one entry with `pattern` equal to `rodrigoadones.com` and `custom_domain` equal to `true` (exact equality with the apex already rules out a scheme, path, port or wildcard)
And the entry has no `zone_id` or `zone_name` key (a custom domain resolves its zone from the hostname)
And the entry has no `enabled` key (the Plan specifies none; `"enabled": false` would leave the hostname declared but the production binding off)
And the rest of the Worker configuration stays as it was (REQ-004-4): `name` is `rodrigoadones-web`, `assets.directory` is `./dist`, `assets.not_found_handling` is `404-page`, and there is no `main` key

AC-004-2 (REQ-004-2)
Given `wrangler.jsonc` in the repo
When its top-level `routes` and `route` keys are read
Then `routes` holds exactly one entry, the one in AC-004-1, and there is no singular `route` key
And no entry mentions `www.rodrigoadones.com`, `rodrigoadones.dev` or any other hostname

AC-004-3 (REQ-004-3)
Given the built site (`pnpm build`) and `wrangler.jsonc`
When the Spanish home page `/` and the English home page `/en/` are opened
Then the host of each `link rel="alternate"` `href` equals the custom-domain pattern declared in `wrangler.jsonc`, and the scheme of each is `https`

### Production verification (not ACs; checked after merge)

These items are not traced to tests, and they cannot be checked before deploy. The reviewer records them in the Log after the first deploy from `main`.

- PV-004-1 (REQ-004-5, REQ-004-1): the output of `wrangler deploy` in the `deploy` job lists `rodrigoadones.com (custom domain)` among the triggers it deployed.
- PV-004-2 (REQ-004-5): the existing "Production smoke test" step in `.github/workflows/ci.yml` prints `-> 200 (ok: yes)` for `/`, `/en/`, `/blog/` and `/en/blog/`, and the `deploy` job is green.
- PV-004-3 (REQ-004-5): a request for a route that does not exist on `https://rodrigoadones.com` returns status 404 **and** the site's own not-found page, not a generic Cloudflare 404. The Spanish not-found page (`dist/404.html`, built from `src/pages/404.astro`) has the heading `<h1 class="h1" data-testid="not-found">Página no encontrada`. The CI smoke test does not cover this. The owner checks both by hand, or the smoke test is extended (proposal in the Log):

  ```sh
  curl -s -o 404-body.html -w '%{http_code}\n' https://rodrigoadones.com/does-not-exist/   # expect 404
  grep -c 'data-testid="not-found">Página no encontrada' 404-body.html                    # expect 1
  ```

- PV-004-4: `https://rodrigoadones.com` serves a valid TLS certificate. The smoke test implies this, since curl fails on an invalid certificate.

## Assumptions

- ASSUMPTION-1 (www): only the apex `rodrigoadones.com` is attached. `www.rodrigoadones.com` is not added, as a custom domain or in any other form. Reasons:
  1. It is the smallest change that fixes the failing deploy. www does not resolve today, so leaving it out loses nothing.
  2. Serving the same pages on two hostnames, with no redirect, would publish duplicate URLs, and the site advertises only the apex (`site`, `hreflang`).
  3. A www-to-apex redirect cannot be done in the wrangler assets config. It needs a Cloudflare redirect rule (dashboard, not versioned here) or Worker code (a runtime script, against ADR 0001's "no script").

  This is reversible: www can be added later as its own feature, together with its redirect. It is still raised as an open question, because the owner offered www as optional.

- ASSUMPTION-2 (`workers_dev` / `preview_urls`): these keys are left as they are (absent). Adding a custom domain does not require changing them. Whether the `*.workers.dev` address of the production Worker should be disabled explicitly is a separate hardening decision for the architect or the owner, not part of option A.
- ASSUMPTION-3 (contracts): `contracts/routes.json` lists public **paths**, not hosts, and those paths do not change, so it needs no change. `contracts/content.ts` (content schema) is unaffected. No hosting contract exists today. AC-004-1 to AC-004-4 act as the hosting check. The architect may decide instead to record the canonical origin in a contract, for example `"origin": "https://rodrigoadones.com"` in `contracts/routes.json` checked by `pnpm contracts`. That change is allowed in this T2 feature but not required by it.
- ASSUMPTION-4 (preview isolation): previews run `wrangler versions upload --name rodrigoadones-web-preview` with the same `wrangler.jsonc`. To my knowledge, `versions upload` uploads a version without deploying routes or custom domains, so the preview token, which has no zone access, does not try to claim `rodrigoadones.com`. The architect should confirm this against the installed wrangler 4 before approval. If it does not hold, the plan must keep the custom domain out of the preview upload.
- ASSUMPTION-5 (smoke test as production gate): the existing smoke test in CI is enough as the production check for this feature. Proposed improvements to it are only recorded in the Log, because `ci.yml` is protected.

Owner decisions (plan approval, 2026-12-11):

- DECISION-1 (confirms ASSUMPTION-1 / open question 1; owner, 2026-12-11): apex only. Only `rodrigoadones.com` is attached. `www.rodrigoadones.com` is deferred to a later feature, which also decides how www redirects. AC-004-1 and AC-004-2 are unchanged.
- DECISION-2 (plan D1, confirms ASSUMPTION-2; owner, 2026-12-11): `workers_dev` and `preview_urls` stay out of `wrangler.jsonc`. This is the default: once `routes` is declared, workers.dev is disabled implicitly, and the deploy log prints a warning (Plan, V4). The explicit `"workers_dev": false` alternative was not chosen. AC-004-4 is unchanged.
- DECISION-3 (open question 2 and plan D2; owner, 2026-12-11): the owner will do the prerequisites O1 to O3 before merge. These are token permissions, no conflicting apex records, no other Worker holding the domain, and the zone in the same account. Because wrangler overrides conflicts silently in CI (Plan, V5), O2 is checked before merge, not left for a failed deploy to reveal. O1 to O3 are owner tasks and gate the merge only. They do not block the `tests` or `implementing` phases.

Owner decision after the tests phase started (2026-12-11):

- DECISION-4 (red-first; owner, 2026-12-11): the old AC-004-4 is merged into AC-004-1 and retired. AC-004-1 now also requires that the rest of the Worker configuration stays as it was (`name` `rodrigoadones-web`, `assets.directory` `./dist`, `assets.not_found_handling` `404-page`, no `main`). REQ-004-4 is unchanged in substance and now traces to AC-004-1. **AC-004-4 is retired; the ID is not reused.**
  - Reason: the old AC-004-4 passes on the base checkout, because it only asserts what already exists. CI's red-first gate (`harness/scripts/red-first.mjs`) therefore rejects it as "PASS without the implementation". This was confirmed locally. Merged into AC-004-1, the same assertions run in a test that fails on the base (no `routes` entry yet), so the test is red first and still guards against collateral changes to the Worker configuration.
  - Rejected alternative: exempting the test from red-first. That needs a change to `harness/` (protected) and opens an escape hatch in the gate.

## Open questions

None. Both questions were resolved at plan approval and are kept for the record.

- [x] Owner: confirm apex only (ASSUMPTION-1), with `www.rodrigoadones.com` deferred to a later feature that also decides how it redirects. Answering "also attach www now" adds a second route entry and changes AC-004-1 and AC-004-2, and www would serve duplicate pages until a redirect exists. **Resolved: apex only (DECISION-1).**
- [x] Owner: confirm the owner prerequisites O1 to O3 below are done, or will be done before merge. Without them, `wrangler deploy` will fail when it tries to attach the domain, and the deploy stays red as it is today. **Resolved: the owner will do them before merge, with O2 as a hard pre-merge check (DECISION-3).**

## Tasks

Owner-only prerequisites. These are done in the Cloudflare dashboard and in GitHub; no agent can do them.

- [ ] O1: give the production API token (GitHub environment `production`, secret `CLOUDFLARE_API_TOKEN`) these permissions:
  - Account: Workers Scripts Edit
  - Zone `rodrigoadones.com`: Workers Routes Edit, DNS Edit and Zone Read (SSL and Certificates Edit if Cloudflare asks for it when it issues the certificate)

  Keep the scope to that single zone.

- [ ] O2: check that the `rodrigoadones.com` zone has no record on the apex that would conflict (A, AAAA or CNAME at `rodrigoadones.com`), and that no other Worker already holds a route or custom domain on `rodrigoadones.com`. The deploy will **not** fail on a conflict: in CI (no TTY) wrangler silently overwrites a conflicting A, AAAA or CNAME record and reassigns a custom domain held by another Worker (Plan, V5). Nothing catches a conflict except this check. As of 2026-12-11 there are no A or AAAA records.

**Merge hold:** the PR is not merged until the owner confirms O1 (production token permissions), O2 (no conflicting apex records and no other Worker bound to `rodrigoadones.com`) and O3 (zone in the same account). O1 to O4 are owner tasks and stay unticked until the owner confirms them.

- [ ] O3: check that the zone `rodrigoadones.com` belongs to the same Cloudflare account as `CLOUDFLARE_ACCOUNT_ID` in the `production` environment.
- [ ] O4: keep the preview token (`CLOUDFLARE_PREVIEW_API_TOKEN`) without any permission on the `rodrigoadones.com` zone.
- [x] O5: after merge, watch the `deploy` job and record PV-004-1 to PV-004-4. The first certificate can take longer than the smoke test's retry window (6 attempts, 5 s apart, per path). If the only failure is TLS or DNS right after the first attach, re-run the job once before rolling back.

Repo tasks:

- [x] T1 (test-author, phase `tests`): `tests/acceptance/F-004-custom-domain.spec.ts`, plus any DSL helpers needed to read `wrangler.jsonc` and the home pages' alternate links (covers AC-004-1, AC-004-2, AC-004-3, AC-004-4).
- [x] T2 (implementer, phase `implementing`): add the `routes` entry for `rodrigoadones.com` with `custom_domain: true` to `wrangler.jsonc`, with a short comment, leaving every other key as it is (covers AC-004-1, AC-004-2; AC-004-3 holds through the existing `site`).
- [x] T4 (test-author, phase `tests`; DECISION-4): in `tests/acceptance/F-004-custom-domain.spec.ts`, move the assertions of the old AC-004-4 test (`name`, `assets.directory`, `assets.not_found_handling`, no `main`) into the AC-004-1 test, delete the AC-004-4 test, and run `pnpm behavior:index` to regenerate `behavior-index.md`. No reference to AC-004-4 may remain in tests or the index. The AC-004-1 test must still fail on the base checkout (covers AC-004-1).
- [x] T5 (test-author, phase `tests`; Codex review fix round): in the AC-004-1 test of `tests/acceptance/F-004-custom-domain.spec.ts`, assert that the route entry has no `enabled` key, through the DSL. The four punctuation assertions (no scheme, path, port or wildcard) may be removed, since exact equality with `rodrigoadones.com` already implies them. The AC-004-1 test must still fail on the base checkout (covers AC-004-1).
- [x] T3 (reviewer): Codex review, then record PV-004-1 to PV-004-4 in the Log after the first deploy from `main`.

Rollback (for the plan to confirm):

1. Remove the `routes` entry from `wrangler.jsonc` and merge.
2. Detach the custom domain from the Worker if `wrangler deploy` leaves it in place. Use Workers & Pages, `rodrigoadones-web`, Settings, Domains & Routes. To my knowledge `wrangler deploy` does not always remove a custom domain that is missing from the config, so the architect should confirm this.
3. When the custom domain is detached, Cloudflare deletes the DNS record and certificate it created for it.

`wrangler rollback` restores Worker code versions only, not routes or domains.

## Plan

Architect, 2026-12-11. The decision is recorded in ADR 0004 (`docs/adr/0004-production-custom-domain.md`; written as proposed, accepted by the owner on 2026-12-11).

### Design

The whole repo change is one key in `wrangler.jsonc`. Every existing key stays as it is:

```jsonc
// Production hostname: wrangler deploy attaches it as a Custom Domain (DNS record + certificate). See ADR 0004.
"routes": [{ "pattern": "rodrigoadones.com", "custom_domain": true }],
```

- No `zone_id` or `zone_name`, and no `enabled` or `previews_enabled`. The defaults apply (production on, previews off).
- No `workers_dev` and no `preview_urls` key (ASSUMPTION-2, kept). The effect of leaving them out changes; see V4 and D1.
- No change to `astro.config.mjs`, `contracts/`, `src/` or `.github/`.
- Tests: AC-004-1 to AC-004-4, as the analyst wrote them, with no AC changes. A suggestion for the test-author: wrangler exports `experimental_readRawConfig` and `unstable_readConfig` (`wrangler-dist/cli.d.ts`, line 5009). The DSL helper can read `wrangler.jsonc` with wrangler's own JSONC reader, which avoids a new dependency. A small local parser that strips comments and trailing commas also works. Either is fine, as long as it goes through `tests/acceptance/dsl/`.

### What I verified in the installed wrangler

Version checked: wrangler **4.171.1** (`node_modules/.pnpm/wrangler@4.171.1_…/node_modules/wrangler/`). I read `config-schema.json` and `wrangler-dist/cli.js` statically and ran nothing. "cli.js:N" below means a line in that file.

- **V1. ASSUMPTION-4 holds. `wrangler versions upload` never touches routes or custom domains.**
  - `versionsUploadHandler` (cli.js:209355) calls `versionsUpload`, then `uploadWorkerVersion` (cli.js:70896). That function only syncs assets and POSTs to `…/scripts/<name>/versions` (cli.js:71013).
  - It never calls `triggersDeploy` (the function that publishes routes, custom domains and workers.dev; cli.js:60729). Its own output says so: "Changes to triggers (routes, custom domains, cron schedules, etc) must be applied with the command wrangler triggers deploy" (cli.js:71115).
  - Route validation (`validateRoutes`) runs only when `props.command === "deploy"` (cli.js:70247-70250).
  - The pre-upload check passes an empty route list for any command other than `deploy` (cli.js:70297).
  - Result: the preview job (`versions upload --name rodrigoadones-web-preview`) makes no zone call and does not try to claim `rodrigoadones.com`. O4 (the preview token has no zone permission) stays correct, and it acts as a second safeguard.
- **V2. Rollback: removing the `routes` entry does NOT detach the custom domain.**
  - `triggersDeploy` calls `publishCustomDomains` only `if (customDomainsOnly.length > 0)` (cli.js:60845).
  - With no custom-domain entries, no domain API call is made, so the domain stays attached to `rodrigoadones-web`.
  - wrangler 4.171.1 has no command that deletes a custom domain (I searched for a DELETE on `workers/domains`).
  - So rollback step 2 is **required**, not conditional. The owner detaches the domain in the dashboard (Workers & Pages, `rodrigoadones-web`, Settings, Domains & Routes).
  - A side effect of step 1: once `routes` is empty again, the default `workers_dev` goes back to `true` (V4), so the `*.workers.dev` address is re-enabled, with a warning.
  - `wrangler rollback` only changes versions. The Tasks section already says this.
- **V3. `zone_name` and `zone_id` are not needed for a custom domain, so AC-004-1 is right as written.**
  - In `config-schema.json`, `CustomDomainRoute` requires only `pattern` and `custom_domain`, and its optional properties are `enabled` and `previews_enabled`. `ZoneIdRoute` and `ZoneNameRoute` are separate variants.
  - `publishCustomDomains` (cli.js:60368-60382) sends `zone_id: undefined` and `zone_name: undefined` when the config leaves them out. The API resolves the zone from the hostname.
  - The zone lookup (`getZoneForRoute`) runs only for ordinary routes (`routesOnly`, cli.js:60788-60816), not for custom domains.
  - `validateRoutes` rejects `*` and `/` in a custom-domain pattern (cli.js:70179-70187). AC-004-1 forbids both, so it is consistent with wrangler.
  - Forbidding `zone_name` and `zone_id` has a benefit: the entry cannot point at a zone that does not match the hostname. **I propose no AC change.**
- **V4. Adding `routes` changes the default for workers.dev. ASSUMPTION-2's premise needs a correction; its decision (no key) stands.**
  - `getSubdomainValues` (cli.js:61107-61112) computes `workers_dev: config.workers_dev ?? (routes.length === 0)` and `preview_urls: config.preview_urls ?? undefined`.
  - Today (no routes), workers.dev is **on** by default.
  - With the custom domain declared, it turns **off**, and the deploy POSTs `{ enabled: false }` to `…/subdomain` (cli.js:61169-61179).
  - The production Worker's `rodrigoadones-web.<subdomain>.workers.dev` address therefore stops answering.
  - This is not a first deploy and the key is absent, so `wrangler deploy` prints a warning (cli.js:61180, text from cli.js:61135): "Because 'workers_dev' is not in your wrangler.jsonc, it will be disabled for this deployment by default. To override this setting, you can enable workers.dev by explicitly setting '…' in your wrangler.jsonc."
  - A second warning appears if the server's `previews_enabled` changes as a result (cli.js:61181-61186). Whether it changes depends on the Cloudflare API when `previews_enabled` is omitted, and I cannot check that statically.
  - The prompt about a mixed workers.dev and Preview URLs state is skipped in CI (`isNonInteractiveOrCI`, cli.js:61140).
  - None of this touches the preview Worker. `versions upload` only _reads_ the subdomain, to print a preview URL (cli.js:71098).
  - A factual correction to the Log: "Deployed rodrigoadones-web triggers" is printed only when at least one target exists (cli.js:60959-60962). With no routes, that target can only be the workers.dev hostname (cli.js:61165-61167). So the earlier deploys most likely did publish `https://rodrigoadones-web.<subdomain>.workers.dev`. The owner can confirm this in the old job logs. Nothing in this plan depends on it.
- **V5. In CI, wrangler overrides conflicts silently. This makes O2 a hard pre-merge check.**
  - When stdout is not a TTY (GitHub Actions), `publishCustomDomains` sets `override_existing_origin = true` and `override_existing_dns_record = true` without asking (cli.js:60417-60419). It also swallows a failed changeset preview (cli.js:60390-60398).
  - So an existing A, AAAA or CNAME record on the apex is **replaced**, and a custom domain held by another Worker in the account is **reassigned**, with no error.
  - O2 says "fails if one exists". That is true only in an interactive terminal. In CI the conflict is overwritten.
  - Permission errors still fail loudly. The final PUT to `…/domains/records` throws, `triggersDeploy` raises "Trigger configuration … was only partially updated" (cli.js:60997), and the job turns red before the smoke test runs.
- **Not verifiable from wrangler: O1's exact token permissions.** wrangler only shows which endpoints it calls: account-scoped `…/workers/scripts/<name>/domains/changeset` and `…/domains/records`, plus `…/subdomain`. The zone permissions in O1 come from Cloudflare's documentation, not from this code. If the first deploy fails with an authorization error, the error names the endpoint that failed.

### Contracts

**No change (ASSUMPTION-3 confirmed).** Reasons:

1. `pnpm contracts` (`harness/scripts/contracts.mjs`) only checks that the public paths in `routes.json` and the post patterns exist in `dist/`, plus `404.html`. An `origin` key would not be read by anything, so it would be a third, unchecked copy of the host, next to `astro.config.mjs` `site` and `wrangler.jsonc`.
2. `harness/` is protected, so I cannot make the checker read the key.
3. AC-004-3 already ties the wrangler pattern to the host of `site`, through the built `hreflang` links. That is the drift check the analyst asked about, and it already exists.

There is a proposal for a person in the Log. `contracts/content.ts` is unaffected. No migration is needed: the public paths do not change.

### Rollback (confirmed, with the V2 and V5 corrections)

1. Remove the `routes` entry from `wrangler.jsonc` (T2 change), then merge. The next deploy re-enables workers.dev by default (V4).
2. **Always** detach `rodrigoadones.com` in the dashboard (Workers & Pages, `rodrigoadones-web`, Settings, Domains & Routes). wrangler does not do it (V2).
3. Cloudflare then removes the DNS record and certificate it created. This is Cloudflare's documented behaviour, not verified here.

### Decisions for the owner (defaults apply unless the owner says otherwise at approval)

- **D1 (workers.dev):** default: leave `workers_dev` out, as in ASSUMPTION-2. workers.dev becomes disabled implicitly, with the V4 warning in the deploy log. That is also the restrained outcome: one public hostname for the site. The alternative is an explicit `"workers_dev": false`: same effect, no warning, and a rollback would not re-expose workers.dev. It would widen the scope and change AC-004-4. Say so if you prefer it.
- **D2 (O2 is a hard gate):** because of V5, check O2 _before_ merge. Do not rely on a failed deploy to reveal a conflict.

### Production verification additions (for the reviewer, with PV-004-1 to PV-004-4)

- Record any workers.dev or Preview URLs warning that `wrangler deploy` prints (V4). The expected one is "workers_dev … disabled for this deployment by default".
- PV-004-1 expects the target line `rodrigoadones.com (custom domain)`. That matches `renderRoute` exactly (cli.js:60276). After this change, no workers.dev URL should appear among the targets.

## Log

- 2026-12-11: facts at the time of writing:
  - The `deploy` job (`pnpm exec wrangler deploy`, then the smoke test with curl against https://rodrigoadones.com) fails with `/ -> 000`. It also failed on F-002's merge.
  - `wrangler deploy` itself succeeds ("Uploaded rodrigoadones-web", "Deployed rodrigoadones-web triggers") but lists no URL, because `wrangler.jsonc` declares no route or custom domain and workers.dev does not seem to be in use.
  - `rodrigoadones.com` has Cloudflare nameservers (anuj/clarissa.ns.cloudflare.com) but no A or AAAA records, and `curl` reports "Could not resolve host". The same holds for www.
  - The permissions of the production API token are unknown.
- 2026-12-11: the owner chose option A (quoted under Intent). The feature doc was written by the analyst on branch `f004/custom-domain` and left at `status: draft`, `phase: spec` for the architect.
- 2026-12-11: `contracts/` reviewed. `routes.json` (paths) and `content.ts` (schema) need no change (ASSUMPTION-3).
- 2026-12-11 (proposal for a person; `.github/workflows/ci.yml` is protected):
  1. Add a 404 check to the production smoke test, for example `/does-not-exist/` expecting 404, so PV-004-3 is automated.
  2. Consider a longer retry window on the first deploy after a domain change, for certificate issuance.
  3. Consider making the smoke-test host a single variable, shared with `wrangler.jsonc`.
- 2026-12-11 (architect): Plan written. ADR 0004 created (proposed). No contract change. Checked statically against wrangler 4.171.1:
  - ASSUMPTION-4 holds (V1).
  - Rollback always needs a manual detach in the dashboard (V2).
  - AC-004-1 is right to forbid `zone_id` and `zone_name` (V3).
  - Adding `routes` turns workers.dev off by default and prints a warning (V4).
  - In CI, wrangler silently overrides conflicting DNS records and other Workers' domains (V5), so O2 must be checked before merge.
  - Corrections to analyst text are recorded in the Plan only, not edited in place: O2's "fails if one exists" holds only in an interactive terminal, and the earlier deploy most likely listed a workers.dev URL.
- 2026-12-11 (architect; proposal for a person, `harness/` is protected): if a contract for the canonical origin is wanted later, extend `harness/scripts/contracts.mjs` to read an `origin` key in `contracts/routes.json` and compare it with `site` and with the `wrangler.jsonc` custom-domain pattern. Until a checker reads it, adding the key would be an unchecked third copy, so this plan does not add it.
- 2026-12-11: ~~BLOCKED: waiting for the person's approval of the plan~~ (T2 rule). **Resolved by the approval entry below.** The original block asked Rodrigo to:
  - answer both open questions (www; O1 to O3);
  - accept or override D1 (workers.dev) and D2 (O2 before merge);
  - set `status: in-progress`, `phase: tests`.
- 2026-12-11 (analyst): **Plan approved by the owner.** The orchestrator relayed the owner's answers, and the analyst recorded them:
  - www: apex only; www is deferred to a later feature that also decides the redirect (DECISION-1).
  - D1: `workers_dev` and `preview_urls` stay out of `wrangler.jsonc` (DECISION-2).
  - O1 to O3: the owner does them before merge. Conflicts are checked before merge, per V5 and D2 (DECISION-3).
  - Both open questions are ticked. No AC changed. The doc moves to `status: in-progress`, `phase: tests`, and the test-author takes T1 next.
  - O1 to O5 stay unticked: they are owner tasks, and O1 to O3 gate the merge only.
- 2026-12-11 (analyst; for a person or the architect): ADR 0004 (`docs/adr/0004-production-custom-domain.md`) still says `status: proposed`. The analyst role may only write the feature doc, so the ADR was not edited. With the plan approved, the ADR's status should be set to `accepted`. The Plan's line "status proposed" is the architect's text and was left as it is.
- 2026-12-11 (red-first finding): after T1, CI's red-first gate (`harness/scripts/red-first.mjs`, which runs the new acceptance tests against the base checkout exposed as `RED_FIRST_BASE_DIR`) rejected the AC-004-4 test as "PASS without the implementation". The finding was confirmed locally. The cause is in the criterion, not the test: AC-004-4 asserted only keys that already exist on the base, so it could never be red first.
- 2026-12-11 (analyst): **owner decision recorded as DECISION-4.** AC-004-4 is folded into AC-004-1 and retired (ID not reused); REQ-004-4 now traces to AC-004-1. Exempting the test from red-first was rejected (harness change, escape hatch). Doc changes:
  - AC-004-1 gains the Worker-configuration clause; the AC-004-4 block is removed from Acceptance criteria; the section's intro now says AC-004-1 to AC-004-3.
  - REQ-004-4 notes that AC-004-1 verifies it.
  - Task T2's coverage list drops AC-004-4. Task T4 is added for the test-author (merge the assertions, delete the old test, regenerate the behavior index). T1 stays ticked as a record of the original work.
  - Mentions of AC-004-4 in DECISION-2 and the earlier Log are historical and were left as written.
  - Status stays `in-progress`, phase stays `tests`.
- 2026-12-11: T2 done by the owner (the implementer launch was blocked by the session's safety check). `wrangler.jsonc` gains `"routes": [{ "pattern": "rodrigoadones.com", "custom_domain": true }]`. `pnpm verify` green (43/43 acceptance, mutation 96.23); red-first against origin/main OK.
- 2026-12-11: Codex review (`reports/review/F-004.md`): **approve with changes**. The owner approved a fix round and accepted ADR 0004 the same day (the ADR's status line now says `accepted`; the Plan's reference was updated to say so; earlier Log mentions of "proposed" are historical and left as written).
- 2026-12-11 (analyst; fix round, doc changes):
  - [high] O2 rewritten: a conflict does not make the deploy fail; in CI wrangler silently overwrites a conflicting A/AAAA/CNAME record or reassigns a domain held by another Worker (V5). A **merge hold** is stated under O2: no merge until the owner confirms O1 to O3. O1 to O4 stay unticked (owner tasks).
  - [medium] PV-004-3 now checks both the 404 status and the not-found heading `Página no encontrada` (`data-testid="not-found"`, taken from the built `dist/404.html`), so a generic Cloudflare 404 no longer passes.
  - [medium] AC-004-1 gains "the entry has no `enabled` key" to match the Plan (ID kept). Its punctuation clause is folded into the equality clause, since exact equality with the apex implies it. Task T5 is added for the test-author.
  - Status `in-progress`, phase `tests`.
- 2026-12-11 (harness changes on this branch; answers the review's red-first finding): the `harness/scripts/red-first.mjs` change on this branch (commit a198c61, "red-first exposes the base checkout as RED_FIRST_BASE_DIR") was made by the owner, who ran the drafted apply script personally on 2026-12-11. The earlier ANSI fix to the same script is already on `main`. No agent edited `harness/`.
- 2026-12-11 (owner follow-ups from the review's assumptions to confirm):
  - O4 / ASSUMPTION-4: wrangler's preview behaviour was checked statically (V1), but the owner still has to confirm that `CLOUDFLARE_PREVIEW_API_TOKEN` has no access to the `rodrigoadones.com` zone.
  - PV-004-3 / ASSUMPTION-5: the smoke test covers TLS and the four 200 responses only. Before F-004 is closed, the owner (or reviewer, T3) runs the PV-004-3 status-and-content check after the first production deploy and records the result here.
- 2026-12-11: production verification after merging PR #6 (merge b5eb108, CI run 48857580527, Worker version ed679a32-7dfb-4d75-90f6-afdaf6290b76). The owner confirmed the deploy.
  - PV-004-1: passed. `wrangler deploy` printed `rodrigoadones.com (custom domain)` under "Deployed rodrigoadones-web triggers". It also printed the two expected warnings (DECISION-2): workers.dev is disabled, and so are Preview URLs, because `preview_urls` is not set. Both apply to the production Worker only; PR previews upload to `rodrigoadones-web-preview`.
  - PV-004-2: passed. The smoke test printed `200 (ok: yes)` for `/`, `/en/`, `/blog/` and `/en/blog/`.
  - PV-004-3: passed. `https://rodrigoadones.com/does-not-exist/` returned 404, and the body contains `data-testid="not-found">Página no encontrada` (1 match).
  - PV-004-4: passed. The certificate has `CN=rodrigoadones.com`, is issued by Google Trust Services (WE1), verifies, and expires on 9 Feb 2027.
  - `www.rodrigoadones.com` still does not resolve, as DECISION-1 intends.
  - Still open for the owner: confirm that the preview token has no access to the `rodrigoadones.com` zone (O4, ASSUMPTION-4).
  - F-004 is set to done.
