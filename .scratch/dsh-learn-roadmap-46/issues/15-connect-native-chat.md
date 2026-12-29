# 15: Connect the verified environment lifecycle to native chat

**What to build:** Make the six assembled tool variants and first-course offer usable through the existing DSH tool registration and onboarding skill. No duplicate profile-read tool, new panel or second dialog engine.

**Blocked by:** 14 (the assembled ready facade, typed native bridge and verified fresh baseline).

**Status:** superseded

**Seam:** Join the offer section from 06 on the post-48 baseline; do not edit DSL-48's material-onboarding behavior.

**Inputs:** [Spec D1/D3](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L42-L46), [tools](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L55-L67), [existing product evidence and scope](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L94-L121); [creation order](../../../docs/contracts/creation-course.md#L25-L39); [Task acceptance/testing](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L153-L167); [existing onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L11-L52), [native profile registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L297-L328), [profile dispatch](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L149-L165).

**Screen and states:** No screen group, board, component or SDK gap. Native chat choice `undecided`/`accepted`/`declined`; environment `not-installed`, `installing`, `stopped`, `ready`, `partially-ready`, `unavailable`, `updating`, `removing`.

**Expected files:** `packages/learn/src/host/library/tools/register-course-tools.ts`, `packages/learn/src/host/library/tools/course-requests.ts`, `packages/learn/src/host/library/tools/profile-tool-requests.ts`, `packages/learn/src/host/library/tools/course-tool-operations.ts`, `packages/learn/src/host/authoring/agent/course-onboarding.ts`, `tests/integration/processing-environment-host.test.ts`, `README.md`. These are small joins in existing owners; core behavior and Host entry remain in their other tickets. If shared error forwarding needs a narrow edit, this ticket alone owns `packages/learn/src/host/library/tools/course-tool-error.ts` after the same post-48 readback.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-01–08/16/19/22–24; DIAG-36; all six operations; PRD 1/11/13/22 boundaries | Native registration, tool dispatch and installed skill via `apply(ctx)` with controlled ports. One later disposable chat product check only. |

## Acceptance criteria

- [ ] Wire `processors` on the existing `learn_profile_read`; register the exact change and stop variants through existing native visibility/request/error conventions and the ready facade. Prior profile/practice/course tools or access restrictions do not change; no panel/API duplicate or new stream.
- [ ] Join 06's instructions before materials, not during first setup. In controlled native composition, eligible undecided facts drive the native prompt; explicit refusal, no answer, permission denial or ineligibility leave components unchanged and allow the course to proceed.
- [ ] Controlled agent-path checks distinguish `applied` from ready and exercise readback, stop, resume and remove outcomes already owned by the earlier slices. Include public behavior/availability and the word-search fallback in the current project documentation without claiming support.
- [ ] Keep the existing positive real-model chat check only at the product gate: in fresh chats that ask only for a course, verify the offer before materials and its absence with the skill step removed, then refusal, install, stop, resume and remove. No eligible pair or authorized compatible off-Worker environment is established; if still missing, report that requirement blocked, never run it on the Worker or claim a fixture meets it.
