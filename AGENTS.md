# AGENTS.md

Rules for any agent working in this repository (Claude Code, Codex or another).
Rodrigo Adones's personal site: static Astro, React only as islands, Spanish and English, Markdown blog.

All documentation, code comments and commit messages are written in English. Site content (posts, UI strings, Spanish routes) stays in its own language.

This file holds what the code cannot tell you. Anything a tool checks (format, lint, types, design tokens, protected paths) is left to the tool; procedures live in skills under `.claude/skills/`.

## Before you start

1. Read `intent/product.md`: what the product is and what it is **not**.
2. If a feature doc in `features/` has `status: in-progress`, that is the current work.
3. When the work changes behavior, read `behavior-index.md` (the current behavior).
4. When the work touches anything visual (layout, styles, components, images, diagrams, charts) or written content, read `design-system/README.md`.

## Work tiers

Classify every request before touching anything, and justify it in one line. The tier decides how much has to be written down so that someone else can pick the work up and review it.

| Tier | When                                                                                                    | What gets created                                                            |
| ---- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| T0   | Could be resumed tomorrow from just the request and the `git diff`; well understood; touches no trigger | Nothing: a commit that quotes the request                                    |
| T1   | Fails the test above, or needs more than one session                                                    | One feature doc (`harness/templates/feature.md`)                             |
| T2   | Touches a trigger                                                                                       | Feature doc + plan + contracts; **stops** until the person approves the plan |

### T2 triggers

These change what visitors, search engines or the hosting see, or cannot be cleanly undone, so a person approves the plan first.

- `contracts/` (content schema, public routes)
- `src/content.config.ts`, `astro.config.mjs` (routing and languages), `wrangler.jsonc` (hosting)
- Personal data, authentication, payments, or any irreversible change
- A form, or any data sent from the site

If you hit a trigger in the middle of T0 or T1 work, **stop**: record the reason in the feature doc and leave the task blocked.

## Verbs

Use these commands rather than the tools directly: they are what CI and the hooks run, so a local pass means the same as a CI pass.

| Verb                  | What it does                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `pnpm verify:quick`   | format, lint, types, design system and unit tests (the hook requires it before finishing)            |
| `pnpm verify`         | everything: the above + feature docs, build, contracts, traceability, acceptance, mutation, security |
| `pnpm acceptance`     | acceptance tests against the build under test (run `pnpm build` first)                               |
| `pnpm mutation`       | mutation testing of `src/lib/`                                                                       |
| `pnpm design:check`   | design system rules: tokens only, no shadows, gradients, banned fonts or emoji                       |
| `pnpm behavior:index` | regenerates `behavior-index.md`                                                                      |

To run acceptance tests with an already installed Chrome: `CHROME_PATH=/path/to/chrome pnpm acceptance`.

To see a change in the real site, in both themes, follow the `verify` skill (`.claude/skills/verify/SKILL.md`).

## Roles

Definitions live in `harness/roles/`; the model for each role, in `harness/models.yaml`. Tool-specific adapters (Claude Code, GitHub) live in `harness/adapters/` and are installed with `harness/scripts/install-adapters.sh`.

- **analyst** → feature doc. **architect** → plan and contracts (T2 only).
- **test-author** → `tests/acceptance/`, without reading `src/`, during the `tests` phase. It writes against the behavior, not the code, so the tests define "done" rather than describe the implementation.
- **implementer** → `src/`, during the `implementing` phase. Does not touch acceptance tests or contracts.
- **reviewer** → independent report by a Claude agent with a clean context and read-only tools, before the PR opens. Whoever calls it first writes the diff (`mkdir -p reports/review && git diff origin/main...HEAD > reports/review/F-NNN.diff`), passes only the feature ID, and saves the report to `reports/review/F-NNN.md`.
- **second opinion** (T2 only) → Codex, addressed before closing the feature. A different model family makes errors less correlated with the implementer's. On a person's machine: `harness/scripts/review-with-codex.sh F-NNN`, before the PR opens (it also works for any other feature on request). In the cloud the script refuses to run: comment `@codex review` on the open PR, which needs Codex code review enabled for the repository. If Codex does not answer, tell the person and do not close the feature.

The feature doc's `phase` decides what may be edited; the hooks enforce it.

## Closing a feature

A feature PR closes its own feature: there is no separate close-out PR. Once the review is addressed, `pnpm verify` passes and the PR is open, the last commit on the branch sets `status: done` and `phase: closed` and logs `YYYY-MM-DD: closed by the merge of PR #N.`, with the message `F-NNN Tn: close the feature`. Main sees `done` only when the PR merges; an abandoned PR leaves it untouched.

On that branch, `closed` leaves only the feature doc writable among the phase-scoped paths. If the PR needs another change, set the phase back (`implementing` or `tests`) and `status: in-progress`, log why, fix it, and close again as the last commit.

## Unattended work

When no person is watching the session (a scheduled or cloud run, or a subagent):

- Do not ask questions: when something is ambiguous, pick the most conservative, reversible option and record it as `ASSUMPTION-n` in the feature doc.
- If any option could be wrong, leave the task blocked with the reason and move on to another.
- Per-task limits: `harness/models.yaml` → `limits`.

In an interactive session, ask when the answer changes what you do next.

Never deploy, in any session: CI deploys from `main` through the protected `production` environment, after the full `verify`.

## Visual design

`design-system/` is the single source of truth for every graphic and editorial decision: colour, typography, spacing, rules, code blocks, diagrams, charts, imagery and tone. Only a person changes it.

- Follow its principles over your own taste.
- `signal` red is a budget: one red element per view, so it always marks the one thing that matters. Links in running text are exempt; a link counts only when it stands alone, as `design-system/README.md` (Links and focus) defines. If a design needs a second highlight, it needs a different design.
- Both themes (`paper` and `ink`) must work: check every visual change in light and dark.
- If the design system does not cover a case, choose the most restrained option, record it as an `ASSUMPTION-n`, and propose the rule in the log; do not invent new tokens.

## Conventions

- Spanish routes without a prefix (`/`, `/sobre-mi/`, `/blog/`); English under `/en/`. The routes are a public contract (`contracts/routes.json`): a changed URL breaks links and search results.
- Posts in `src/content/blog/<language>/<slug>.md`; translations are linked through `translationKey`.
- UI strings in `src/lib/i18n.ts`, never hardcoded in components, so both languages stay complete and testable in one place.
- Logic in `src/lib/` (pure and testable, and covered by mutation testing); `.astro` components only present.
- Acceptance tests go through the DSL (`tests/acceptance/dsl/`), never through raw selectors, so a markup change breaks one DSL method, not every test.
- Acceptance tests never name real posts (slug, title, date or text): posts are edited and removed, and a test must not fail because content changed. They find posts from the blog indexes and check them against their front matter. Markdown a test needs goes in a fixture post in `tests/acceptance/fixtures/blog/<language>/`; the `fixture-` prefix (file name and `translationKey`) is reserved for fixtures, which never reach production (ADR 0005).
- Commits: `F-NNN Tn: <what> (AC-NNN-n)` or `T0: <what>`.

## Protected files

`harness/`, `design-system/`, `.github/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `CODEOWNERS` and the quality configuration are only changed by a person: they are the checks on the agents' work, so an agent changing them would be grading itself. If you think they should change, propose it in the log.
