# DSL-87 ticket map

[Task](../dsh-learn-roadmap/issues/87-test-suite-efficiency.md) · [Approved specification](spec.md), `aecb1d610cc690dcfa59ab709d8c4326333f73f6`. Eight tickets, four groups. All tickets use existing offline tooling or storage seams. PRD §11 scenarios, screen groups, state IDs, board paths and board details: none assigned ([traceability](spec.md#prd-and-screen-traceability), lines 65–70).

| Group | Ticket | Blocked by | Complete result | Expected code/doc change, excluding ticket bookkeeping |
| --- | --- | --- | --- | --- |
| 1 | [01 — Pin the comparable baseline](issues/01-pin-test-cost-baseline.md) | None | Comparable, bounded cost evidence on the unchanged test and tool code | No code |
| 2 | [02 — Expose canonical Reading record shapes](issues/02-expose-reading-record-shapes.md) | 01 | Actual schemas for the Reading cohort and the already exposed preservation input, with unchanged parser behavior and old digest | Up to four internal schema-owner modules; small exposure-only edits |
| 2 | [03 — Expose canonical Authoring, Library and Materials record shapes](issues/03-expose-feature-record-shapes.md) | 01 | Actual schemas for the remaining feature cohort, with unchanged parser behavior and old digest | Up to six internal schema-owner modules; small exposure-only edits |
| 2 | [04 — Reduce measured low-value test work](issues/04-reduce-measured-test-work.md) | 01 | Lower attributable cost where supported, with independent surviving evidence for every distinct obligation | One measured candidate group first; roughly up to six files and 300 lines |
| 2 | [05 — Diagnose memory after owned cleanup](issues/05-add-opt-in-memory-diagnostic.md) | 01 | Opt-in same-process diagnostic and an attributable finding or a bounded inconclusive/no-confirmed-leak result | One small developer script; no product edits |
| 3 | [06 — Switch the generation gate to live contracts](issues/06-switch-live-generation-gate.md) | 02, 03 | Complete compiler-program-free routine guard, with one-time cutover equivalence and preserved published evidence | Existing tooling test and at most one narrow test helper; roughly up to 300 lines |
| 3 | [07 — Document the durable testing rule](issues/07-document-testing-and-memory-guidance.md) | 04, 05 | The testing rule and its checklist agree; documented commands match the implemented tooling | Three documentation files |
| 4 | [08 — Verify the integrated result](issues/08-verify-comparable-results.md) | 06, 07 | Matched performance and memory evidence plus required integrated gates | No code |

Each group's tickets have no dependency on one another and disjoint expected writes; integrate and review the group before the next frontier. The schema exposures are split because the currently private declarations span ten feature owner modules. Agree the same internal exposure convention before either cohort starts; neither cohort changes the old collector or published evidence. Ticket 06 alone owns the routine cutover. Schedule timing and memory collection without overlapping another measured or build-heavy run; parallel source work is not a reason to compare noisy data. Reuse matching check output. Keep raw sanitized outputs local; record only the compact receipts and relevant decisions in the owning ticket.

Only a confirmed project-owned leak named by 05 opens a repair slice: give Dot the file, retention or missed-release witness, reproduction and focused regression seam, add a narrowly scoped ticket with 05 as its blocker, and add that ticket as a blocker of 08 before final verification. Record the decision even when none is confirmed. There is no speculative fix ticket or leak quota. If a repair overlaps another group or would change visible behavior, stop that part for Dot before any edit or product check. A second independently justified cost group that would exceed 04's scope likewise goes to Dot before expanding the plan.

## Shared Files and Merge Order

- **DSL-14:** Owns its new persisted records, the next generation number and the append-only entry. Before editing overlapping schema or evidence hunks, coordinate through Dot. If DSL-14 lands first, carry its actual contracts, row and digests into the cutover comparison and the final check. If DSL-87 lands first, hand DSL-14 the new evidence format for its own append. In both orders, verify the combined base and preserve all published digests and the exact older inventory.
- **DSL-88:** Owns the JSDoc rule, its fixtures, the matching guidance hunks and checklist item 18. Ticket 07 owns only the testing rule, the test checklist entries and command guidance. Ticket 04 does not edit the JSDoc fixtures or rule. Coordinate any exact shared lint/document hunk with Dot before editing. Dot serializes both merges and reconciles each on fresh `main`; no taking a whole side or reserving a stand.

## Not in this Task

- DSL-14's record implementation, generation number, history append and any migration; DSL-88's JSDoc rule, fixtures and checklist item 18.
- Product scenarios, design and Penpot, product or lasting stands, live models, browser acceptance and deployment. The existing offline stand-helper gate is not a product stand.
- A repeat of the DSL-71 survey or archive replay, vendor-only tests, default profiling, evidence duplication, an outcome quota or weaker checks.
