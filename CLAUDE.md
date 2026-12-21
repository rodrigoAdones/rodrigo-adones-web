@AGENTS.md

## Claude Code specifics

- The roles are available as subagents in `.claude/agents/`. For a T1 or T2 request: analyst → (architect, if T2) → test-author → implementer → reviewer → close in the same PR (AGENTS.md, Closing a feature).
- The hooks in `.claude/settings.json` block edits outside the role or tier, and do not let you finish while `pnpm verify:quick` fails.
- Reviews are done by Codex, not Claude: the `reviewer` subagent only runs the script.
