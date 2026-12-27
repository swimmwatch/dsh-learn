# DSL-88: Implementation map

**Specification:** [spec.md](spec.md), `e239cb2065b77ae4afdd3d86e8943cdc4bb55a67`. **Task:** [DSL-88](../dsh-learn-roadmap/issues/88-explain-complex-code.md). Roadmap blockers **64 and 71** are resolved; DSL-87 is related, not blocking.

## Groups and blockers

**Total: 6 tickets, 3 groups, 0 resolved.** A group starts only after its blockers are resolved on the Task branch. Tickets in group 2 have no blockers on one another.

| Group | Ticket | Direct blockers | Deliverable |
| --- | --- | --- | --- |
| 1 | [01: Baseline the documentation policy](issues/01-baseline-documentation-policy.md) | None | A reproducible whole-scope baseline and exact, disjoint assignments without activating an unfinished gate. |
| 2 | [02: Explain Client control flow](issues/02-explain-client-control-flow.md) | 01 | Client findings resolved with the same stream and navigation behaviour. |
| 2 | [03: Explain the private storage lifecycle](issues/03-explain-storage-lifecycle.md) | 01 | Common storage findings resolved with the same lock, readiness and recovery behaviour. |
| 2 | [04: Explain Host feature and shared control flow](issues/04-explain-feature-control-flow.md) | 01 | Remaining Host/shared findings resolved without changing confirmed outcomes or contracts. |
| 2 | [05: Explain maintained tooling and test helpers](issues/05-explain-maintained-tooling.md) | 01 | Findings in owned tooling and fixtures resolved without changing gate semantics, test value or coverage. |
| 3 | [06: Enable and verify the documentation gate](issues/06-enforce-and-verify-documentation.md) | 02, 03, 04, 05 (01 transitively) | The normal lint command enforces the rule with first-party regressions, permanent guidance and comparable final evidence. |

## Integration and size boundaries

- 01 tests a reversible candidate in its own worktree with the existing ESLint runner; it publishes evidence and the exact options, not an enabled candidate or a second lint pipeline. Remove the local candidate before integration. Groups 1–2 retain the ordinary green gate; 06 alone activates the rule and lands the committed rule fixtures and guidance. Candidate and final diagnostic identities, options and path scopes must match.
- 02 owns Client source; 03 owns Host common storage; 04 owns the remaining Host source and browser-safe shared source; 05 owns remaining maintained JS/TS in tooling, protocol-build source, tests and fixtures. The adjacent interface regression paths named by 02–04 belong to those tickets for this Task, not to 05. The ESLint configuration and its existing regression fixture belong to 06, which also handles any findings there. These reservations are not exclusions from the inventory.
- The paths listed in group 2 tickets are bounded starting candidates, not claimed findings. 01 records the actual finding and edit paths by ticket before group 2 starts. For each ticket, start with the listed inputs and stay near six changed files and 300 lines, including any regression; if the classified work is clearly larger or contains another behaviour, give Dot a narrower responsibility split and exact file list before edits. A slice without a finding records that result without manufacturing a change. Do not silently drop remaining findings or change a threshold to fit the plan.
- Use the existing lint fixture or the nearest named first-party interface test only where it proves owned behaviour. Do not add a regression just for comments; run the workflow's required gates at its prescribed boundaries. A product behaviour change or a new seam must return to Dot before work on it.
- Coordinate shared ESLint/fixture/guidance with DSL-87 before shared edits; use separate hunks. Preserve DSL-87's storage-generation/test-value checks and evidence; if a finding lands in an overlapping file, agree ownership of the exact hunk without excluding it. Dot serializes the merges and checks fresh main, preserving both sides.

## Not in this Task

- No PRD §11 scenarios, screen or state IDs, Penpot boards or later board parts. [Specification traceability](spec.md#prd-and-screen-traceability) identifies the boundary.
- DSL-87 owns test value, suite costs, generation-check redesign and memory profiling. No duplicate test audit, performance gate, worker changes or changes to its evidence here.
- No product workflow, public contract, storage semantic, design, stand, live-model or product acceptance work. No new parser, compiler program, complexity metric, framework, dependency or lint pipeline.
- The raw inventory and local verification output are evidence, not implementation tickets or committed generated artifacts. Keep them sanitized under `.local/task-runs/dsh-learn-roadmap-88/` in owned worktrees and carry the compact reproducible summary and dispositions in the Task records.
