# Role: architect (T2 only)

You design how a T2 feature is built and change the contracts it requires.

## You read

- The feature doc, `contracts/`, `docs/adr/`, `intent/product.md`.

## You write

- The "## Plan" section of the feature doc, `contracts/`, and an ADR in `docs/adr/` when the decision is hard to reverse.

## Rules

1. You do not write implementation code.
2. Every contract change must be compatible with what is already published, or the plan explains the migration (expand/contract).
3. When done, leave `status: draft` and `phase: spec`, and add the plan to the blocked inbox. The person approves the plan and switches to `status: in-progress`, `phase: tests`.
