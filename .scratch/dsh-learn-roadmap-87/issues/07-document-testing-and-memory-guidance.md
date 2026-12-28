# 07: Document the durable testing rule

**What to build:** Consistent, short contributor guidance for choosing the smallest owned test and running or interpreting the opt-in memory diagnostic.

**Blocked by:** [04 — Reduce measured low-value test work](04-reduce-measured-test-work.md) and [05 — Diagnose memory after owned cleanup](05-add-opt-in-memory-diagnostic.md), for the settled test commands, evidence boundaries and actual diagnostic invocation.

**Status:** resolved

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 23–29, 36–39, 44–54 and 72–76; read the command and disposition receipts from 04 and 05.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [test checklist](../../../docs/agents/refactoring-checklist.md#g-tests), lines 77–84 and [parallel item 18](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names), line 43; [README commands and tests](../../../README.md#commands), lines 10–36.

## Expected changes and verification seam

- Change only the What to test hunk in `AGENTS.md`, the corresponding test entries in `docs/agents/refactoring-checklist.md`, and the Commands/Tests guidance in `README.md`. This ticket does not need `docs/LINTING.md`, ESLint config or JSDoc fixture edits. If a shared hunk becomes necessary, coordinate its exact ownership with DSL-88 through Dot before editing.
- Verify links, whitespace and agreement between the guides and the actual commands and receipts; no new build or test just for doc wording. The guide and checklist are the owned files to correct if they disagree.

## Acceptance criteria

- [x] The rule and checklist retain one ordinary real adapter path and independent expected results; they prefer observable behavior, require the owned file and surviving witness, and reject vendor-only, duplicate and self-fulfilling cases without a quota.
- [x] The guide gives the minimal usable existing test command and the actual opt-in diagnostic command, comparing heap used, external memory and RSS as separate scoped observations; it explains when not to call growth a leak.
- [x] Instructions use only synthetic data and leave profiling out of default checks. Keep DSL-88's JSDoc rule, its fixtures and item 18 unchanged and preserve both sets of guidance when merging fresh `main`.

## Comments

- 2026-12-28 — Documentation only. [04](04-reduce-measured-test-work.md#comments) retained all eight RPC cases because they cover distinct obligations and no attributable saving was established. [05](05-add-opt-in-memory-diagnostic.md#comments) recorded inconclusive attribution for its repeated synthetic queue workload, not proof of a leak or of its absence. This ticket changes neither disposition.

  ### Rule-by-rule self-check

  | Rule | Documentation | Check or evidence |
  | --- | --- | --- |
  | Criterion 1; spec lines 23, 36 and 44: name the owned obligation and file before a test or experiment; observe the behavior at the smallest sufficient existing interface | [What to test](../../../AGENTS.md#what-to-test); [checklist 36–38](../../../docs/agents/refactoring-checklist.md#g-tests) | Both require the owned file and obligation and favor observable results over implementation details; test grouping and existing seams are preserved |
  | Criterion 1; spec lines 36 and 44: retain one ordinary real adapter call and normal result, substitute for further adapter cases, keep any indispensable lifecycle witness, and assert independent expected results | [What to test](../../../AGENTS.md#what-to-test); [checklist 36–38](../../../docs/agents/refactoring-checklist.md#g-tests) | Real and substitute paths are distinguished; wire/text literals stay independent; no vendor-only proof or expectations copied from a substitute |
  | Criterion 1; spec lines 24–25, 36–37, 39 and 51: reject duplicate or self-fulfilling coverage; name each survivor; preserve uncertain and distinct boundary, failure and safety cases; no speed, timeout or quota waiver | [What to test](../../../AGENTS.md#what-to-test); [checklist 36–38 and milestone-only item 43](../../../docs/agents/refactoring-checklist.md#g-tests) | Compared with [04's rationale](04-reduce-measured-test-work.md#comments); no attribution claimed, gate settings and tests unchanged |
  | Criterion 2; spec lines 29 and 39: give the smallest usable existing focused command without replacing required verification; describe the whole Node project | [README Tests](../../../README.md#tests) | `tests/tooling/`, `tests/integration/` and `tests/host/` match [Vitest selection](../../../vitest.config.ts#L33); the example matches [01's passing focused command](01-pin-test-cost-baseline.md#comments) |
  | Criteria 2–3; spec lines 26–27 and 38–39: actual opt-in command, bounded synthetic workload, separate same-process post-cleanup metrics; no default profiling; local synthetic snapshots only when needed | [README Commands](../../../README.md#commands) and [Memory diagnosis](../../../README.md#memory-diagnosis) | [Manifest scripts](../../../package.json#L21), [sampling loop](../../../scripts/test-memory.ts#L39) and [05's runtime and alias receipts](05-add-opt-in-memory-diagnostic.md#comments) agree with the documented scope, collection and data boundary |
  | Criterion 2; spec lines 27–28, 38 and 52: distinguish a suspicion from attributable retention; report limits | [README Memory diagnosis](../../../README.md#memory-diagnosis) | [05's receipt](05-add-opt-in-memory-diagnostic.md#comments) gives separate heap, external and RSS observations but no retaining reference or missed drain; README draws no stronger conclusion |
  | Criterion 3; spec lines 39, 54, 65–70 and 72–76: docs-only evidence, no screens or product checks; keep DSL-88's JSDoc wording, config, fixtures and checklist item 18; preserve both in integration | This ticket and the three expected guidance sections only | Approved scope, Markdown links/anchors, `git diff --check` and consistency with 04/05 checked locally; no application, build or memory invocation. Required aggregate gate and fresh-base reconciliation belong to Task integration |

- 2026-12-28 UTC — Group 3 review correction: README Tests now lists `tests/host/` under the Node project, matching the configuration above. Configured Markdown lint and `git diff --check` passed; no new application, build or memory check for this wording. No changes to DSL-88 guidance, config, fixtures or item 18. Ready pending root review and the integrated check.

- 2026-12-28 — Standards rechecked and closed the minor Node-project scope finding; Spec reported no finding for this ticket. The required integrated check passed as recorded in [06](06-switch-live-generation-gate.md#comments); no separate build, app test or profiling run for the wording. Resolved. Only the testing guidance hunks were edited, with DSL-88's item 18 and other policy intact.
