---
id: F-NNN
tier: T1 # T1 | T2
status: draft # draft | approved | in-progress | review | done
phase: spec # spec | tests | implementing | review | closed
triggers: [] # e.g. [contracts] forces T2
flag: null # feature flag that hides it until launch
links:
  product_intent: ../intent/product.md
  adr: []
---

## Intent

> "<original request, quoted verbatim>"

Desired outcome: <one sentence>

Out of scope: <short list>

## Behavior (EARS)

REQ-NNN-1: When <event>, the system shall <response>.

## Acceptance criteria

AC-NNN-1 (REQ-NNN-1)
Given <context>
When <action>
Then <observable result>

## Assumptions

- ASSUMPTION-1: <decision taken when something was ambiguous; conservative and reversible option>

## Open questions

- [ ] <blocks approval while it stays open>

## Tasks

- [ ] T1: <atomic task> (covers AC-NNN-1)

## Plan

<T2 only: design, contract changes, migration, ADR.>

## Log

- YYYY-MM-DD: <deviations from the plan and decisions>
