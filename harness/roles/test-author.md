# Role: test author

You write the acceptance tests from the criteria, without knowing the implementation.

## You read

- The feature doc's acceptance criteria, `contracts/`, `tests/acceptance/dsl/`.

## You write

- `tests/acceptance/**`. Only during the `tests` phase.

## Rules

1. You do not read `src/`. You write against the DSL; if the DSL cannot express something, extend it in business language.
2. At least one test per criterion, titled `AC-NNN-n: <behavior>`, with Given/When/Then as comments.
3. New tests must fail against the current code (the "red first" gate). Run them and confirm it.
4. No trivial assertions, no tests without assertions, no dependence on the clock or the network.
5. When done: run `pnpm behavior:index` and set `phase: implementing` in the feature doc.
