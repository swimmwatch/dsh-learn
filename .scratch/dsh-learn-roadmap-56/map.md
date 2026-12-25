# Task 56: Ticket plan

**Automatic specification approval:** 2026-12-25 UTC — Dot read and accepted [spec.md](spec.md) at `996f026`, including its 14 stories, seven decisions, all five Task criteria, runner portions of PRD scenarios 23 and 30, and existing test seams. No owner question. Publication of this plan does not authorize implementation; wait for Dot's approval of the tickets.

**Scope:** [Task 56](../dsh-learn-roadmap/issues/56-closed-container.md#scope) and [specification](spec.md). No owned screen group, state IDs, components or snapshots. The Task stays `claimed`. No shared permission mechanism, new isolation layer, learner execution, new public operation, installer, browser or model. Only ordinary local Docker and the shipped Exercism pins.

**Automatic ticket-plan approval:** 2026-12-25 UTC — Dot read the full plan and all 12 individual tickets at `9ea0e02f3987964912a52a7655164c219a90ed25` and approved them. This instruction authorizes implementation of group 1 only.

## Groups in execution order

Run only the named group after its predecessors have been merged into the Task branch. Tickets in a group have no dependency on each other and use distinct planned write sets. Each ticket follows the published contract and contributes one independently testable behaviour to the same runner/client; do not build substitute production paths for parallel work.

| Group | Tickets | Behaviour available after this group |
| --- | --- | --- |
| 1 | [01 Authenticate local status](issues/01-local-status.md), [02 Classify archived outcomes](issues/02-runner-outcomes.md), [03 Clean up owned objects](issues/03-owned-cleanup.md) | Typed authenticated status round trip, offline report outcomes and exact-ownership cleanup are independently testable. |
| 2 | [04 Report Engine and pin availability](issues/04-engine-profile-status.md), [05 Track one profile change](issues/05-change-protocol.md) | A profile-independent status read and typed change acceptance, observation and stop through native IPC. |
| 3 | [06 Own one restricted container](issues/06-container-lifecycle.md) | One pinned, limited container completes or is stopped and removed through the substituted Docker boundary. |
| 4 | [07 Return a bounded check result](issues/07-check-result.md) | A harmless case makes the full files-in, report-out, classified-outcome round trip with substituted Docker. |
| 5 | [08 Check the container boundary](issues/08-boundary-proof.md), [09 Check the resource limits](issues/09-resource-proof.md) | The same check lifecycle can report the boundary and resource observations separately. |
| 6 | [10 Prepare and qualify one profile](issues/10-profile-readiness.md) | One typed install change drives first-image proof and all six controls, or stops with the failed step and reason. |
| 7 | [11 Renew an invalidated proof](issues/11-renew-proof.md), [12 Recover and remove owned profiles](issues/12-recover-and-remove.md) | Typed verification and owned removal/recovery complete the internal contract. |

## Coverage and evidence

| Task criterion | Tickets and accepted seam | Evidence at the later product check |
| --- | --- | --- |
| 1 — Profile readiness | 04, 05, 10; native IPC with substituted Docker tests per-profile results and independence. | Six controls for Python, six for Go, six for TypeScript; 18 expected outcomes total. |
| 2 — First-language proof | 06–10; same restricted lifecycle, boundary and resource observations, first failure stops the sequence. | Start with each language first; all 13 restrictions before controls, one controlled unmet restriction stops the flow, shared-memory and message-queue operations refused in all three images. |
| 3 — Report and limit classification | 02, 07, 10; table-driven archived fixtures plus the bounded runner path. | Control outcomes include timeout and OOM; the cached Go check with files older than two seconds succeeds. |
| 4 — Availability and access | 01, 04–06, 10–11; native IPC with fake credentials and substituted Docker. | Evidence for the actual OS, architecture and Docker version only; no real learner code, network listener or DSH-facing operation. |
| 5 — Lifecycle and ownership | 03, 05–07, 10, 12; substituted Docker and profile-change persistence. | Interrupt a download and reuse finished layers; verify `remove-all` beside a foreign container and image. Confirm exact ownership and no residual check resources. |

PRD 23 maps to tickets 01, 04, 06–11 (optional local runner and readiness). PRD 30 maps to tickets 01–12 (runner portion only). Preserve the distinct roles of Tasks 31, 32, 33, 35, 37, 51 and 57. Evidence does not extend to an untested OS/CPU pair or to the learner-release gate.

The Task estimate of about five tickets is not a size exemption: keep native transport, check lifetime, bounded transfer, boundary/resource observations and profile changes independently verifiable rather than merging their production files and tests into oversized slices. The numbers in each ticket are planning ceilings for the implementation diff, including tests and deletions. The coordinator records ticket status separately. Read only the cited excerpts, the common [architecture rules](../../docs/ARCHITECTURE.md#folder-map-and-imports) (lines 7–29, 58–62) and relevant code (no more than ten code files in full); include newly needed inputs in the same budget. If an estimate no longer fits, split before proceeding under [task-size.md](../../docs/agents/task-size.md#size). During implementation use offline Vitest, native IPC and substituted Docker; do not start a stand or Docker. The physical checks above belong to product check only.
