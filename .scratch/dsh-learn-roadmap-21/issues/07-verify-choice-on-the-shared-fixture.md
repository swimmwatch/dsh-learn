# 07: Verify choice on the shared Russian fixture

**What to build:** Make the agreed choice exercise states reproducible on the canonical Russian fixture, so the existing product check can compare the actual panel to the exact boards and verify scenario 7 through one real composed route.

**Blocked by:** 06, DSL-12.

**Status:** ready-for-agent

## Inputs and boards

- Wait for DSL-47 only for actual overlapping fixture/composition paths, not for unrelated work. The four originals below are required for their product comparisons, not for writing the fixture.
- [Spec G, acceptance trace and testing](../spec.md#L78-L102), [PRD scenario 7](../../dsh-learn/prd.md#L439), [Task criteria and tests](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L169-L184), [fixture ownership](../../dsh-learn-roadmap-79/spec.md#L26-L29), [design acceptance](../../../docs/agents/design-acceptance.md#L7-L49) and [disposable stand rules](../../../docs/agents/task-runs.md#L55-L68).
- [Exact archived state/width/path matrix](../map.md#design-evidence): 34 originals, C-03/C-13/C-16, and four missing 1440 `task-fetch` originals. S5 outline shown `78092807-2bb1-80e8-8008-f34737c9fbe3`, hidden `78092807-2bb1-80e8-8008-f34739555629`; S6 shown `78092807-2bb1-80e8-8008-f347352f1985`, hidden `78092807-2bb1-80e8-8008-f34736c24aad`. Use exact retained PNGs or the existing batch method for **only** these IDs. Preserve board composition, caption and action locations, not the prototype footer or the historic Send-button spinner. No redesign, substitute width or duplicate export.

## Expected file writes after the gate

- Extend the existing `tests/fixtures/sample-course/{reading-fixture.ts,russian-reading-data.ts}` owners after reconciling DSL-12, without changing production or existing unrelated fixture paths. Change the existing `scripts/stand/sample-course.ts` selection only if the confirmed fixture needs it; no separate fixture launcher or traffic simulator.
- Use the existing native fixture witness in `tests/integration/reading/sample-course.test.ts` and the established reading route in `tests/e2e/{russian-design-reading.ts,stand.spec.ts}` where the agreed scenario needs it. Exact artifact captures/logs stay in the ignored Task receipt directory, not in Git. The permanent batch exporter is separate maintenance, not a file write or dependency of this ticket.

## Acceptance criteria

- [ ] The existing fixture produces the agreed CHOICE and C-13 scenario data without changing unrelated cases, with real mounted choice flows and role-correct feedback available for product comparison. Test-only states never become a production API.
- [ ] The existing real product route observes correct/partial/wrong and zero-point success, known check failure, lost response and restart. The result is counted once; draft/order and prior best survive, and empty input leaves confirmed progress and Next unchanged.
- [ ] The final comparison uses the exact indexed width/state pairs including the four 1440 loading originals, or marks their exact witness as outstanding rather than substituting another state. Check short/long pending and retry, stable Next/selection, keyboard focus and disabled/error states in the prescribed Base and Claude Style Light/Dark; keep meaningful 3:1, existing axe and page-error requirements.

## Evidence

Use the existing focused fixture readback for the ticket and the [later standard product check](../../../WORKFLOW.md#product-check) for the actual mounted panel, paired originals, transitions, axe and output. The coordinator performs each corrected group's aggregate once under the [approved route](../../../WORKFLOW.md#required-checks); no duplicated live check in implementation and no extra suite. At the product step use only the assigned, verified disposable port. The four original IDs are still deferred at ticketing. Status: planned, not run.
