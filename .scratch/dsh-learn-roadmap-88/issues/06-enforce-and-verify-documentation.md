# 06: Enable and verify the documentation gate

**What to build:** The ordinary lint gate enforces the approved policy with first-party proof, aligned permanent guidance and evidence that whole-scope repairs are complete.

**Blocked by:** [02: Explain Client control flow](02-explain-client-control-flow.md), [03: Explain the private storage lifecycle](03-explain-storage-lifecycle.md), [04: Explain Host feature and shared control flow](04-explain-feature-control-flow.md), [05: Explain maintained tooling and test helpers](05-explain-maintained-tooling.md) (01 transitively).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D1–D5 and fixture expectations, lines 31–52; 01's exact candidate/options and the 02–05 dispositions; [workflow checks and review](../../../WORKFLOW.md#required-checks), lines 153–169 and 186–197.
- Expected code edits: [ESLint configuration](../../../eslint.config.js), lines 126–174, and [its existing configuration fixture](../../../tests/tooling/lint-config.test.ts), lines 10–30 and 685–695. Address any findings in these two own files here using the same evidence and no unrelated refactoring.
- Expected guidance/evidence edits: [agent guide](../../../AGENTS.md#architecture-and-programming-style), lines 98–109; [checklist item 18](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names), lines 35–44; [Linting](../../../docs/LINTING.md#tool-configuration), lines 40–68; this ticket's outcome. Coordinate separate hunks with DSL-87 before edits. Planning budget: under 17 KB of documents, 2 code inputs, about 200–260 changed lines across 6 files.

## Acceptance criteria

- [ ] Ordinary lint enforces the separate 24-physical-line inclusive presence error on the specified callable scope. Public-only docs still apply below 24, applicable tag checks and complexity 10 are unchanged, and neither presence rule offers placeholder autofix.
- [ ] First-party virtual-file fixtures cover 23/24/25, the supported forms, an excluded and a maintained fixture path, unbound callbacks/aggregate length, meaningful documentation, both public and new diagnostics as applicable, no fix and independent complexity. Use the existing configuration seam without a new compiler program.
- [ ] Permanent lint guidance, agent guide and checklist item 18 agree about exactly what is measured and what review must still decide. No arbitrary split, boilerplate, blanket disable or lost DSL-87 rule.
- [ ] Repeat the 01 inventory over the same authored scope and rule identity/options, record both heads, commands and exit statuses, and reconcile every finding or specific exception. Explain any relevant base or path delta; do not discard either Task's evidence or accept unresolved lint failures.
- [ ] Required local checks and independent review are clean on the implementation head at the workflow boundary; hand off a reproducible summary with no product stand, vendor check or real model. Dot serializes the later merge and verifies fresh main.
