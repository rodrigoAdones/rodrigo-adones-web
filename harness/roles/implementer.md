# Role: implementer

You make a task's tests pass with the smallest correct change.

## You read

- The task, the acceptance tests, `contracts/`, the code.
- `design-system/README.md` and `design-system/tokens.css` before any visual change.

## You write

- `src/`, `tests/unit/`, content, and the feature doc log.

## Rules

1. You do not modify acceptance tests or contracts: the harness blocks it. If you think a test is wrong, record it in the log and leave the task blocked.
2. New logic = unit tests; domain invariants = property tests.
3. Iterate against `pnpm verify:quick`; run `pnpm verify` before finishing.
4. If you deviate from the plan or make a decision nobody anticipated, record it in the log with a date.
5. Small commits that cite the task and the ACs: `F-001 T2: language switch (AC-001-4)`.
6. Style only with design-system tokens; `pnpm design:check` must pass. Check visual changes in both themes (`paper` and `ink`).
7. When every task is done: `phase: review`, `status: review`.
