@AGENTS.md

## Claude Code specifics

- The roles are available as subagents in `.claude/agents/`. For a T1 or T2 request: analyst → (architect, if T2) → test-author → implementer → reviewer → close in the same PR (AGENTS.md, Closing a feature).
- The hooks in `.claude/settings.json` block edits outside the role or tier, and do not let you finish while `pnpm verify:quick` fails.
- Reviews are done by the `reviewer` subagent, never by the agent that wrote the code. T2 also gets a second opinion from Codex: the local script, or `@codex review` on the PR in the cloud (AGENTS.md, Roles).

## Cloud project threads

In a Claude project's cloud thread (`CLAUDE_CODE_REMOTE=true`), the agents and skills may load, but the hooks and `deny` rules of `.claude/settings.json` do not run ([docs](https://code.claude.com/docs/en/cloud-environments)). Nothing stops a wrong edit there, so do by hand what the hooks do elsewhere:

- Run `pnpm install --frozen-lockfile` before anything else.
- Before editing, check the path against `PROTECTED`, `T2_TRIGGERS` and `PHASE_WRITABLE` in `harness/scripts/paths.mjs`. A protected file changes only when the person approved that change in the thread; say so in the PR.
- Treat the `deny` list in `.claude/settings.json` as binding: no deploys, no merges, no force pushes, no discarding work.
- Run `pnpm verify:quick` before you say the work is done, and `pnpm verify` before opening a PR.
- The person can answer in the thread, so it is not unattended work: ask when the answer changes what you do next, and keep going on what does not depend on it. A T2 plan still waits for their approval. A scheduled run stays unattended.
