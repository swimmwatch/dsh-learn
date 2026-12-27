# 07: Document the durable testing rule

**What to build:** Consistent, short contributor guidance for choosing the smallest owned test and running or interpreting the opt-in memory diagnostic.

**Blocked by:** [04 — Reduce measured low-value test work](04-reduce-measured-test-work.md) and [05 — Diagnose memory after owned cleanup](05-add-opt-in-memory-diagnostic.md), for the settled test commands, evidence boundaries and actual diagnostic invocation.

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 23–29, 36–39, 44–54 and 72–76; read the command and disposition receipts from 04 and 05.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [test checklist](../../../docs/agents/refactoring-checklist.md#g-tests), lines 77–84 and [parallel item 18](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names), line 43; [README commands and tests](../../../README.md#commands), lines 10–36.

## Expected changes and verification seam

- Change only the What to test hunk in `AGENTS.md`, the corresponding test entries in `docs/agents/refactoring-checklist.md`, and the Commands/Tests guidance in `README.md`. This ticket does not need `docs/LINTING.md`, ESLint config or JSDoc fixture edits. If a shared hunk becomes necessary, coordinate its exact ownership with DSL-88 through Dot before editing.
- Verify links, whitespace and agreement between the guides and the actual commands and receipts; no new build or test just for doc wording. The guide and checklist are the owned files to correct if they disagree.

## Acceptance criteria

- [ ] The rule and checklist retain one ordinary real adapter path and independent expected results; they prefer observable behavior, require the owned file and surviving witness, and reject vendor-only, duplicate and self-fulfilling cases without a quota.
- [ ] The guide gives the minimal usable existing test command and the actual opt-in diagnostic command, comparing heap used, external memory and RSS as separate scoped observations; it explains when not to call growth a leak.
- [ ] Instructions use only synthetic data and leave profiling out of default checks. Keep DSL-88's JSDoc rule, its fixtures and item 18 unchanged and preserve both sets of guidance when merging fresh `main`.
