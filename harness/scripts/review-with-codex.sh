#!/usr/bin/env bash
# Independent review with Codex (a different model family), in a read-only sandbox.
# Usage: harness/scripts/review-with-codex.sh F-001 [base-ref]
# Output: reports/review/<feature>.md
set -euo pipefail

FEATURE="${1:?Pass the feature, e.g. F-001}"
BASE="${2:-origin/main}"
DOC="$(ls features/"${FEATURE}"-*.md 2>/dev/null | head -1)"
[ -n "$DOC" ] || { echo "No feature doc found for ${FEATURE}" >&2; exit 1; }
command -v codex >/dev/null || { echo "Codex CLI is not installed" >&2; exit 1; }

read -r PROVIDER MODEL < <(node harness/scripts/model-for.mjs reviewer; echo)
[ "$PROVIDER" = "codex" ] || { echo "models.yaml assigns the reviewer to ${PROVIDER}, not codex" >&2; exit 1; }

mkdir -p reports/review
git diff "${BASE}...HEAD" > "reports/review/${FEATURE}.diff"

PROMPT="$(cat harness/roles/reviewer.md)

---
Feature doc: ${DOC}
Product intent: intent/product.md
Diff to review: reports/review/${FEATURE}.diff
Behavior index: behavior-index.md
Do not modify any files. Reply only with the report, in the format defined by the role."

ARGS=(exec --sandbox read-only --output-last-message "reports/review/${FEATURE}.md")
[ -n "${MODEL:-}" ] && ARGS+=(--model "$MODEL")
codex "${ARGS[@]}" "$PROMPT" > /dev/null
echo "Review written to reports/review/${FEATURE}.md"
