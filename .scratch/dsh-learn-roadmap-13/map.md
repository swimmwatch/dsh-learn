# Task 13 implementation map

**Plan:** [Approved specification](spec.md), `e20dca555b5fd5d084a6b938382077c1d3758b73`; [Task and preparation](../dsh-learn-roadmap/issues/13-agent-course-tools.md#preparation). Task 13 stays `claimed`. This plan does not authorize implementation.

## Groups and blocking edges

Each group is the next independent frontier, with only direct dependencies shown. Finish and review it before the next group. Validate each slice at its real workflow, storage or adapter boundary; do not install a stub tool, provision another stand or create a new seam to make an intermediate slice visible.

| Group | Ticket | Direct prerequisites | Delivered behavior and edit ownership |
| --- | --- | --- | --- |
| 1 | [01 — Reject invalid tool requests](issues/01-validate-tool-requests.md) | — | Closed request forms and aggregated field errors before dispatch. |
| 1 | [02 — Frame and continue tool answers](issues/02-frame-tool-answers.md) | — | Bounded safe results and errors; conversation-scoped `more` snapshots. |
| 1 | [03 — Store course links, overrides and answers](issues/03-store-course-agent-records.md) | — | Strict records, native address/ownership, generation history and classified inventory. |
| 1 | [08 — Interpret the native question answer](issues/08-interpret-native-answer.md) | — | Native question payload, unique option binding and exact consent; no storage effect from the adapter. |
| 2 | [04 — Find courses in the current profile](issues/04-find-profile-courses.md) | 03 | Agent list backed by a profile snapshot, with search, order, paging and unreadable distinctions. |
| 2 | [05 — Read course program and points](issues/05-read-course-detail.md) | 03 | Addressed course read and shared `ModuleView` over the authoritative plan and composition. |
| 2 | [07 — Link a conversation explicitly](issues/07-link-course-conversation.md) | 03 | Profile-wide main-role uniqueness, link/view behavior and native conversation metadata access. |
| 2 | [09 — Prove deletion scope before asking](issues/09-prove-deletion-scope.md) | 03 | Classified exact inventory and previews with no question or mutation on unproved scope; current-course and archive eligibility. |
| 2 | [12 — Deliver tools and the bundled skill](issues/12-deliver-native-course-tools.md) | 01, 02 | Native registration against approved typed operation callbacks, skill discovery, visibility and disposal. |
| 3 | [06 — Change exact course details](issues/06-update-course-details.md) | 05 | Authorized icon/text/preference update to acknowledged authority and canonical readback. |
| 3 | [10 — Decide a course deletion once](issues/10-decide-course-deletion.md) | 08, 09 | Recheck after the native answer; record the ordinary or damaged decision and expose pending state without pretending rollback. |
| 4 | [11 — Finish only confirmed course cleanup](issues/11-recover-course-cleanup.md) | 10 | Owned cleanup and restart recovery through Task 60, including explicitly selected non-escalating archive. |
| 5 | [13 — Compose the course tools and refresh the library](issues/13-compose-course-tools.md) | 04, 06, 07, 11, 12 | Bind the complete native path once and feed acknowledged changes to Task 05's existing window. |

Paths in the tickets are forecasts from the checked base, not requirements to create every listed file. `packages/learn/src/host/` is the prefix for paths marked `host/`; other paths are repository-relative. Only 03 edits common table definitions, key formats, generation history and the classified publication inventory. Only 04 owns the library snapshot/selector changes; 05 owns the shared reading projection and detail; 07 owns native conversation metadata and link write behavior, not the detail or discard workflows. Read and deletion workflows accept conversation facts through narrow typed ports, not a dependency on the link workflow. Interactive question mapping stays in 08; proof is in 09, deciding writes and pending authority in 10, destructive effects and startup step 1 in 11. Only 12 owns tool registration/skill and its package inputs, and only 13 edits the Host composition root and wires the existing window. Do not have parallel tickets modify shared barrels, tests or manifests; each owner exports the narrow boundary its consumer needs.

## Implementation and review handoff

- Start only when Dot authorizes the group. The planning fetch observed `origin/main` at `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5`. Recheck the relevant rules and inventory on the then-current base; 07 is related, not blocking. Whichever of 07 and 13 merges second reuses the first `ModuleView` projection. At merge reconcile all newly owned rows/files and the generation entry with the actual base; later Tasks extend this inventory themselves.
- All tickets are nonvisual: [Task 13](../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13 and [screen index](../dsh-learn-roadmap/screens.md#screen-groups) lines 14–62 assign **no** screen/state IDs, components or snapshots. The named chat/record states are observable behavior, not design boards. No need to open a screenshot for a different Task.
- Estimates follow [Task size](../../docs/agents/task-size.md#size) (lines 5–13). Narrow splits are for independently observable behaviors with separate owners, not mechanical layers or a cap after implementation starts. Review with the ticket's source ranges and self-check; use the approved local gates in [Workflow](../../WORKFLOW.md#required-checks) and [Task run commands](../../docs/agents/task-runs.md#checks-while-ci-is-off) at their applicable step. No GitHub check wait. A future mount change gets the route's ordinary activation smoke only at its authorized step.
- Use only the seams in [spec Testing Decisions](spec.md#testing-decisions) (lines 86–97). Each ticket names the production file that would change for a failed check. Use one normal real route per native adapter; the ordinary product run is the one real native question proof. Use typed substitutes and temporary stores for answer/failure/restart matrices; do not test DSH, SQLite, the OS or model providers themselves. Preserve the first failure and rerun separately as the route requires.
- In the later product step, use the existing Playwright route and only authored synthetic fixtures. A proposed product case belongs at `tests/e2e/course-agent.spec.ts`; failures route to 12's `host/library/tools/register-course-tools.ts` for visibility/discovery, 05's `host/reading/service/read-agent-course.ts` for course read, 06's `host/authoring/service/update-course.ts` for rename, 08's `host/authoring/tools/course-question.ts` for the native consent call, 11's `host/authoring/service/finish-course-deletion.ts` for archive/recovery, or 13's `host/index.ts` for dispatch/invalidation. Reserve the port only on first actual start; Dot asks for level and goal only at the applicable first model gate. Only the approved stand script handles the key. Never access or mutate owner data or the owner's DSH. No model, reservation, stand or product check is part of this planning step.

## Acceptance trace

| Task criterion | Tickets and approved checks |
| --- | --- |
| 1 — course discovery, full skill, module/points, framed data | 01, 02, 04, 05, 12, 13; spec T1/T2/T6 |
| 2 — exact edit, field errors, panel reread with lost notice | 01, 03, 06, 13; spec T2/T3/T5/T6 |
| 3 — exact native consent, no change from other answers | 01, 08, 09, 10, 13; spec T2/T4/T6 |
| 4 — shown effects, owned removal, restart without resurrection | 03, 09, 10, 11, 13; spec T4/T5/T6 |
| 5 — one main role and disable without loss | 03, 07, 12, 13; spec T1/T3/T6 |

[PRD §11 scenario 13](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (line 441) maps to chat operation and panel reread in the trace above. [Spec state trace](spec.md#prd-and-state-coverage) (lines 107–114) records the existing panel boundary and the `draft`, `active`, `deleting`, absent and native question outcomes.

## Not in this Task

- No editor, new panel screen/markup/control, visual design review, automatic chat switch, `getCourse` (06), `getProgram` (07), lesson/step bodies (08/17), AGENT-32 sidebar notice or course creation/profile onboarding (14), plans and proposal confirmation (16), module preparation (17+), teacher-help workflow (20), attempts, marks, grades, solutions, transfer, external processing or later tool variants.
- No separate store, new SQL transaction, duplicate loader/dispatcher, custom question UI, standalone event journal, hidden write, direct host-path read, conversation-history deletion, archive escalation or generic dependency replay. Do not invent inactive-operation tables just to populate the deletion preview. Preserve all out-of-scope data and previously exported packages.
- No model/stand, release, owner deployment, merge or living-data test during this step. No evidence-only implementation ticket or dependency capacity benchmark. The ordinary disposable product check and accepted local PR gates remain later steps.

## Group 1 outcome

- 2026-12-26 — Resolved [01](issues/01-validate-tool-requests.md#comments), [02](issues/02-frame-tool-answers.md#comments), [03](issues/03-store-course-agent-records.md#comments) and [08](issues/08-interpret-native-answer.md#comments). Only these four tickets changed status; Task 13 stays claimed. The independent review compared `4d52a3160a9be99ba20bc072f56c2d9397da6779` with `77697c809a2491b68f497db0ae1ae6cde87c93c5`. Standards: two major and two minor initially; one additional major regression in the correction was closed. Spec: three major and one minor initially; all major and critical findings are closed. The same reviewers checked the corrected lines at `636b69113f69a432cf15afca8ba7ba4b84bb8491` and then only the remaining storage findings at `094d04fdf67933542036a2046f1b5f32e8c798ef`. Remaining minor findings: confidential unknown field names share a wildcard (the error can undercount their multiplicity), and the tool and storage still declare the same lowercase UUID rule separately. Neither allows an invalid dispatch.
- The first integrated check failed at the existing 5-second strict-shape discovery timeout with 1,429 tests passed; the unchanged serial rerun passed 1,430 tests (three skipped), all branches and 47 offline stand regressions. Intermediate correction attempts and their failures are retained. The final code at `094d04fdf67933542036a2046f1b5f32e8c798ef` passed `VITEST_MAX_WORKERS=1 pnpm run check` (1,435 tests passed, three skipped, 2,776/2,776 branches and 47 offline stand regressions), `pnpm run check:package`, message lint and whitespace verification. Integrated and package logs are under `.local/task-runs/dsh-learn-roadmap-13/group-1-*` in the Task worktree; the final full gate with exact checked HEAD is `group-1-fixes/recheck-final.*` under the correction worktree's task-run logs.
- No mount wiring, dependencies or Host entry changed. No activation smoke, live native question, product/model check, PR, lasting stand or GitHub CI ran. The group ends here; further work requires Dot's next instruction.

### Group 1 interface handoff

- 12 uses `courseRequests.{read,write,discard}` model-schema projections and the pre-dispatch `execute` helper before the SDK's generic branch error path. Do not parse native error prose or pass caller-provided identity to any cursor. `CourseToolAnswers` owns the bounded result lifetime; use `discard(conversation, answer)` for a discard outcome and `write` for update/link. Long discard reports are read-only same-conversation results through the existing `learn_course_read:more`, never a retry. The checked tag predicate is shared by tool and storage.
- 04/05/07/09 consume classified link/profile/confirmation facts from `bindCourseAgentRecords`; 09/10/11 must still prove generation, exact scope and durable authority independently. A recognizable stored shape or canonical key never authorizes deletion. `askCourseDeletion` returns only the native answer binding and verified offered archive selections; it holds no queue, writes nothing, and is not the final post-answer recheck.
