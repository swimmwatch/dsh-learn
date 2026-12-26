# 03: Repair reported expressions and enforce the rule

**What to build:** Make the ordinary lint command enforce the new rule after fixing its actual findings. Show that the repairs preserve the exact behaviour at each affected boundary.

**Blocked by:** [02 — Diagnose complex logical operands](02-diagnose-logical-operands.md).

**Status:** ready-for-agent

**Designs and PRD §11:** N/A — no screen group, state name or ID, snapshot path or product scenario.

## Inputs

- [Spec: D3–D4](../spec.md#implementation-decisions), lines 26–31, [behavioural evidence and coverage](../spec.md#testing-decisions), lines 52–63; [Task: Testing and scope](../../dsh-learn-roadmap/issues/77-expression-readability.md#testing), lines 33–36 and 59–69.
- [Agent guide: What to test and style](../../../AGENTS.md#what-to-test), lines 68–76 and 96–109; [Architecture: Code rules and enforcement](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), lines 125–129.
- [Staging decision](../map.md#decided-by-dot), lines 16–19, and 02's resolution, exact rule source and registration on the Task branch. Take diagnostic locations from that rule, not from text pattern matches. The existing lint [configuration](../../../eslint.config.js#L87-L147), lines 87–147, and [fixture setup](../../../tests/tooling/lint-config.test.ts#L10-L22), lines 10–22, are the starting points for the switch.
- Representative inputs to confirm, not an exhaustive finding list: [library selection](../../../packages/learn/src/client/library/window.ts#L222-L242), lines 222–242, and its [window regressions](../../../tests/client/library/window.test.tsx#L439-L479), lines 439–479 and 532–571; [pending-check value validation](../../../packages/learn/src/host/practice/service/runner/pending-check-state.ts#L16-L37), lines 16–37. Add exact owning source/test ranges from the inventory before editing other reported code.

## Expected changes and evidence

- [ESLint configuration](../../../eslint.config.js) and [virtual-source regressions](../../../tests/tooling/lint-config.test.ts) for the switch to ordinary enforcement. Behaviour edits are limited to confirmed finding owners and focused regressions at their existing seams. Candidate files: [library window](../../../packages/learn/src/client/library/window.ts), [its regression suite](../../../tests/client/library/window.test.tsx), and [pending-check value validation](../../../packages/learn/src/host/practice/service/runner/pending-check-state.ts). No edits to those candidates without a reported finding or an affected test path.
- Plan: under 20 KB of selected documents, about six known code inputs plus the diagnostic-selected ranges, and initially about 200–300 changed lines across six files including tests. This is a forecast, not a limit or a claim about the yet-unmeasured number of findings. Record the inventory and exact edit list before changing behaviour.
- Compare the affected pre/post code through existing regression seams. Name the exact production file that would change on a failing assertion before the run, for example the library window for a changed selection or cancellation outcome, or pending-check value validation for a changed validation outcome at its existing caller seam. A failing ordinary activation fixture points to the lint configuration or fixture setup, not the parser. If a proposed check would not change one of our files, omit it.

## Acceptance criteria

- [ ] Inventory findings using the real rule on maintained repository files with exclusions intact. Every source edit traces to a finding. Reuse an existing mechanism with the same responsibility before adding anything; leave simple inline expressions and unrelated code alone.
- [ ] Preserve the exact selected operand, not just its truthiness, and preserve short-circuiting, evaluation order and count, null handling, side effects, lifetime, cancellation and deferred execution. No read moves above a guard. At affected seams compare behaviour before/after: where applicable, a falsy `0` with `&&` or truthy `'cached'` with `||` skips the other operand and returns the original value; the taken path reads then validates once. Check null, cancelled and deferred paths where touched, using project behaviour rather than standalone language tests.
- [ ] Enable the rule as an error in ordinary lint and remove temporary fixture activation. The existing scope and exclusions still hold; the diagnostic fixtures use the normal setting. The exact integrated diff passes the required local checks without suppressions, new exclusions or reduced floors.
- [ ] Diff and behavioural evidence confirm no product behaviour, UI, public or internal application contract, or stored data change.
