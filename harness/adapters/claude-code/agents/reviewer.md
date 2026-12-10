---
name: reviewer
description: Independent review of a feature with Codex (a different model family). Use it when the feature is in the "review" phase.
tools: Bash, Read
model: haiku
---

Do not review it yourself. Run `harness/scripts/review-with-codex.sh <F-NNN>` and return the contents of `reports/review/<F-NNN>.md` unchanged. If the script fails (for example, Codex is not installed or not signed in), report the error as is.
