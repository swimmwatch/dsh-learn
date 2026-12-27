# 08: Verify the integrated result

**What to build:** A compact, reproducible before/after result on the final integrated code, with the generation, test-value and memory outcomes and actual required gate results.

**Blocked by:** [06 — Switch the generation gate to live contracts](06-switch-live-generation-gate.md) and [07 — Document the durable testing rule](07-document-testing-and-memory-guidance.md). If 05 confirms a leak, add the actual repair ticket as a direct blocker before starting; no placeholder or repair is required without attribution.

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 25–30, 34–40, 48–54 and 72–76. Read the compact receipts for 01, 04–07 and any confirmed repair.
- [Root scripts](../../../package.json), lines 8–27; [Vitest selection and floors](../../../vitest.config.ts), lines 4–14 and 33–39; [required gates](../../../WORKFLOW.md#required-checks), lines 153–155; [serial merge and current CI rule](../../../WORKFLOW.md#pull-request-and-merge), lines 186–197; [local check procedure](../../../docs/agents/task-runs.md#checks-while-ci-is-off), lines 69–93.

## Expected changes and verification seam

- Update this ticket's Comments with code/base SHAs, matched commands and metrics, independent witnesses, outcomes and actual gate receipts. Keep full sanitized output in the ignored local evidence directory. No source or check changes in this ticket.
- Compare the existing focused and routine commands on the final integrated code with 01 on the same measurement scope. If intervening work changes measured inputs, record the confounder and repeat only the affected matched comparison on the reconciled base. Keep any later required PR/merge checks at the workflow step where they apply; do not duplicate identical successful work just to attach another record.

## Acceptance criteria

- [ ] Record matched elapsed time, peak memory scope, exit status and changed/retained case counts for the generation group, other changed cost groups and routine suite. Keep the declared budget and report failures, missing comparison data, worker or cache differences and uncertain findings without inferring improvements from them.
- [ ] Show that the routine generation check no longer builds the full program, while canonical drift, inventory and append-only history are still enforced. Preserve DSL-14's append if it has landed, and the final guidance from both DSL-87 and DSL-88 without rewriting either Task's evidence.
- [ ] Carry forward 05's bounded synthetic diagnostic result and the limits of attribution. If an actual repair affects that flow, add the focused cleanup proof and matching post-fix observation, not an extra broad profiling run. No stand, browser or model check.
- [ ] Record actual required local gates on the final integrated code, with unchanged floors, skips and timeouts. Reuse matching results and run the applicable local PR/merge checks when that step is reached. The offline stand-helper project may run only as part of the existing offline verification, not against a product stand.
