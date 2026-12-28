# DSL-90 implementation map

**Plan:** Dot read and accepted the [specification](spec.md) at `753bce5a3798870d39b180a545d578406292f033` under [automatic specification approval](../../WORKFLOW.md#route-larger-task). [DSL-90](../dsh-learn-roadmap/issues/90-local-processing-plan.md) remains `claimed`. This map is for Dot's readback before implementation.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Deliverable |
| --- | --- | --- | --- |
| 1 | [01 — Pin the two local search parts](issues/01-local-search-pins.md) | None | Source-linked pin inventory for Qdrant and `llama-server` with Qwen; each recorded pin is independently comparable to its primary source. |
| 1 | [02 — Decide when the search pair can be offered](issues/02-paired-route-decisions.md) | None | Ready-to-integrate decision table and controlled checks for one eligible pair or a reason not to offer. |

**Totals:** 2 tickets in 1 parallel group; 2/2 resolved on the Task branch. Parent blockers [04](../dsh-learn-roadmap/issues/04-material-processing-design.md), [64](../dsh-learn-roadmap/issues/64-accept-reading.md) and [71](../dsh-learn-roadmap/issues/71-refactor-milestone-1.md) are resolved. Neither ticket waits for Task 14 or Task 46. The inputs shared by 01 and 02 were read-only; 02 used part and route roles and verified gap evidence, not names or rows assigned by 01.

## Group integration and handoff

After both ticket outputs are verified, the coordinator integrates them on the Task branch, before the group check, review and push. This is the end of group 1, not a third ticket or a second maintained artifact.

1. Ticket 01 owns the new `docs/contracts/local-search-installation-plan.md` pin section and its own tracker result. Ticket 02 writes the decision table and controlled cases under `Route section for integration` in its own ticket only. Neither ticket edits the other's file, the shared install contract, or the map.
2. The coordinator moves the reviewed route section and cases into the pin document. Replace the staged section in ticket 02 with a link to the canonical section and retain only the check outcome in the ticket. Verify each real eligible route references exact pinned assets for both parts, including the model file; an absent or unverified mapping remains no offer. Hypothetical cases use controlled facts, not production pin rows. Do not select or approve a new route during integration.
3. Link the finished artifact as the sole pin and route input for these two parts from the existing [Task 46 installation contract](../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing), lines 2354 and 2360 (**Каким способом**, **Откуда загрузка**). Reconcile the older pin-collection attribution for the pair only. Preserve the existing conditions, error and readiness meanings and the routes for documents and speech. Do not edit the Task 46 tracker file; its [contract summary](../dsh-learn-roadmap/issues/46-processing-environment.md#contract), lines 134–138, already delegates to Task 90.
4. On the integrated result, check the exact metadata and the independently expected table outcomes, confirm the handoff link targets the only pin and route artifact, and run the [existing roadmap tooling checks](../../tests/tooling/roadmap.test.ts#L249-L275) and the [required group checks](../../docs/agents/larger-task-texts.md#implement-spec-step-5). This proves DSL-90 documentation and decisions, not platform compatibility or installation success. The files that would change on a failure are the canonical artifact for pins and decisions, or the existing installation contract for the handoff. No new test harness is needed.

## Group 1 result

The [canonical installation plan](../../docs/contracts/local-search-installation-plan.md) and its [handoff](../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing) cover all four Task criteria. T1 compares the exact pin metadata with the publisher records; T2–T5 check the native-first and no-offer decisions. Positive container fallback is hypothetical only. The integrated group check and the check at the corrected commit passed; see `group-1-check.*` and `02-review-check.*` under `.local/task-runs/dsh-learn-roadmap-90/`.

The two review axes closed all four findings on `edd32167fbec7bdfb371b75f8f5ad49d3cd7f42d`; dispositions are in [01](issues/01-local-search-pins.md#comments) and [02](issues/02-paired-route-decisions.md#comments). Final scope against `origin/main` at `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b`: no new findings. Standards checklist A5, B6–7, B13, B42 and C18–19 are clean; other A–C items do not apply to the Markdown-only diff. No package contents changed and no product check applies.

## Not in this Task

- No owned PRD §11 scenario, screen or state IDs, board path, Penpot work, deferred board fragments, or SDK components. [Spec traceability](spec.md#prd-screen-and-contract-traceability) maps the boundaries; the later offer is Task 46 in chat.
- Task 46 owns host facts and exact resource thresholds, learner consent and permission, acquisition, integrity verification, installation, process lifecycle and real readiness. Task 14 owns onboarding, Task 47 the knowledge base and search, and Tasks 49 and 53 the document and speech parts. No changes to their tracker files, branches or cards.
- No runtime or weight downloads, package installation for the parts, vendor benchmarks, live or external product checks, stand, profile or persistence work, new dependency or provider, parser, standalone program, unused export or second manifest.
