# Milestone 2 parallel delivery rollout

This rollout defines two separate Tasks, not their implementation. Keep [PR #155](https://github.com/swimmwatch/dsh-learn/pull/155) unmerged until Dot verifies its exact head, queue and handoff. No claim follows from publication of this PR.

## Observed baseline

`origin/main` was `d7f0ba459c21e9a9139f102109ed08d15b2f730f`; the complete [Project 13](https://github.com/users/swimmwatch/projects/13) had 88 cards, 64 queued, 22 done and two in work. Tasks 79 (#137) and 14 (#23) were the only active runs. No queued Task had all blockers closed. Task 83 was done. Current queue ahead of these additions: 80 → 81 → 82 → 11; 48 and 46 wait for 14. [WORKFLOW.md: readiness and ordering](../../WORKFLOW.md#tasks-and-the-tracker) and the [milestone table](../../.scratch/dsh-learn-roadmap/map.md#order-of-work) stay in force. Do not edit the branches or ticket groups of 79 or 14.

## The two starts

| Order | Task and issue | Verified input and independent deliverable | Exclusive early scope |
| --- | --- | --- | --- |
| 1 | [89: confirmed progress core](../../.scratch/dsh-learn-roadmap/issues/89-confirmed-progress-core.md) ([#156](https://github.com/swimmwatch/dsh-learn/issues/156)) | 08, 64 and 71 are resolved. Existing [`getProgram`](../contracts/reading.md#getprogram) already uses confirmed program facts, counts completed markers and rounds exact weighted fractions. Factor that calculation into a callable used by the current production projection. Reuse committed [native fixture evidence](../../tests/integration/reading/sample-course.test.ts#L172-L187) and controlled completion facts; the latter prove math, not a stored mark. | Reading model, the current program projection and focused evidence only. No UI, mark write, schema or generation, shared fixture or production data change. |
| 2 | [90: local processing plan](../../.scratch/dsh-learn-roadmap/issues/90-local-processing-plan.md) ([#157](https://github.com/swimmwatch/dsh-learn/issues/157)) | 04, 64 and 71 are resolved. Use the existing [material processing decisions](../../.scratch/dsh-learn/technical-design.md#12-обработка-учебных-материалов) and the [processing contract](../contracts/creation-materials.md#изменения-среды-обработки) to deliver one source-verified pin and paired route decision artifact that 46 consumes. It is not a fake installer API or a runtime readiness claim. | The pinned input contract, route table and its own evidence only. No profile writes, runtime installation, process launch, new public tool or unused production export. |

Both can start from closed prerequisites once the exact rollout is merged and reconciliation is verified. Place them in the queue after 82, in order 89 then 90, ahead of 11. No existing card is moved relative to another. If 79 and 14 are still the only active runs, claiming both gives **4/5**, not five. The normal limit, milestones, acceptance and serialized merge/lasting rules stay unchanged.

## Exact graph and native reconciliation

`A blocked by B` always means B must finish first. In Markdown this PR adds only the following edges; all existing edges remain:

| Task / issue that waits | New blocker(s) | When to set the native edge |
| --- | --- | --- |
| 89 / #156 | 08 / #18, 64 / #100, 71 / #115 | During setup, on the new issue only. |
| 90 / #157 | 04 / #24, 64 / #100, 71 / #115 | During setup, on the new issue only. |
| 11 / #19 | 89 / #156 | After exact merge, add only this edge. |
| 46 / #26 | 90 / #157 | After exact merge, add only this edge. |
| 65 / #101 and 72 / #116 | 89 / #156 and 90 / #157, on each | After exact merge, add these edges and retain every previous blocker. |

- Before merge, verify both new cards are open in Queue, their input issues are closed, and no claim branch exists. The new Task records are not authoritative before they reach `origin/main`; do not claim early. The four existing native blocker sets intentionally remain untouched in setup.
- After merge, ensure GitHub reports the reviewed head merged into `main` and its roadmap files agree with the intended delta. Re-read the four complete existing blocker lists and compare with the baseline before adding anything. Add only the six named edges, without duplicates; on drift, stop and reconcile with Dot rather than overwriting. Re-read and compare each full blocker set with Markdown and confirm card order before claims.
- [Task 11](../../.scratch/dsh-learn-roadmap/issues/11-mark-studied-progress.md) keeps `markStudied`, the queue/generation changes, confirmation and unknown-outcome readback, wiring to other reads, and integration into the corrected 80–82 surfaces. [Task 46](../../.scratch/dsh-learn-roadmap/issues/46-processing-environment.md) still waits for 14 and owns the offer, consent, permissions, installation and real readiness. Task 12/21 still wait for 11, 47 still waits for 46 and 48, and 15 still waits for 14 and 48, not for 47. No other dependency changes.

## Why there is no third start

- **Ready text:** [Task 48's contract](../../.scratch/dsh-learn-roadmap/issues/48-add-materials.md#contract) separates local extraction from chat disclosure and course publication. There is no verified standalone consumer on current main for a new ready-text reader; the correct publishing path still needs 14's draft and goal. Do not create a dead export, a placeholder route or another Task for this split. Keep 48's blockers and let its approved ticket plan isolate parsing when its consumer is real.
- **Pager:** [Task 80's existing first ticket](../../.scratch/dsh-learn-roadmap/issues/80-polish-course-library.md#scope) authorizes only moving the pager on eight live boards (Courses and «Моё обучение», each at 300, 480, 640 and 1440 px). The exact live IDs, editor availability and approval of the exports were not established in this rollout. Do not add a card or edit Penpot. Keep 79 as dependency for 80's product integration and get a separate explicit owner response to the eight exported images before code. The [screen index](../../.scratch/dsh-learn-roadmap/screens.md#where-the-designs-are) locates candidates; it does not replace live identity verification.
- [81](../../.scratch/dsh-learn-roadmap/issues/81-polish-about-program.md) and [82](../../.scratch/dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md) need 79's frame and read regions. [84](../../.scratch/dsh-learn-roadmap/issues/84-native-panel-motion.md) and [85](../../.scratch/dsh-learn-roadmap/issues/85-panel-transitions.md) need the corrected surfaces and keep separate native-control and route-motion work. No new edge between them, no early start.

## Ownership, evidence and resource limits

- Keep 79's frame, sample fixture and existing design evidence unchanged. Keep 14's course/draft, Host wiring, course write queue and generation work unchanged. Before any later implementation merge that changes generation or shared composition, integrate the preceding merge on fresh `main`; keep all history and tests. Do not allocate a generation number before the other writes land. Neither 89 nor 90 changes generation.
- Neither new Task needs a live model, stand, browser or Penpot editor. No use of ports reserved by earlier Tasks, the lasting stand or the acceptance stand. Merge/lasting remains one sequence at a time.
- Use the existing [roadmap test](../../tests/tooling/roadmap.test.ts) on this change; no new validator. For the later implementation, keep owned checks and the normal review and check gates, without repeating vendor checks or counting synthetic inputs as an installed integration. Existing Task groups run in parallel only where concrete write sets do not overlap; this rollout does not regroup 79 or 14.
