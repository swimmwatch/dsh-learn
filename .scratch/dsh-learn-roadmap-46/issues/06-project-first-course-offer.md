# 06: Explain the processing choice before course materials

**What to build:** Project a safe profile-wide processors view and author the chat instructions that use it before materials; an ineligible or refused pair does not stop the course.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Seam:** The projection accepts classified profile and eligibility observations using D1/D2; use controlled values independent of 01 and 13. Only 15 joins the instructions into the shipped onboarding after DSL-48.

**Inputs:** [Spec D1](../spec.md#L42-L46), [scenario mapping](../spec.md#L108-L121); [creation order](../../../docs/contracts/creation-course.md#L25-L39); [processors contract](../../../docs/contracts/creation-materials.md#L20-L49); [environment and view shapes](../../../docs/contracts/entities/materials.md#L960-L1071), [processor view](../../../docs/contracts/entities/materials.md#L1263-L1319); [onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L5-L52).

**Screen and states:** No screen, board or component. `undecided`, `accepted`, `declined` are independent of `not-installed`, `ready`, `partially-ready`, `unavailable`; `documents`/`speech` are `not-supplied`.

**Expected files:** `packages/learn/src/host/materials/model/processors-view.ts`, `packages/learn/src/host/authoring/agent/processing-offer.ts`, `tests/host/materials/processors-view.test.ts`, `tests/integration/processing-offer-skill.test.ts`. No edit to the current onboarding source during this ticket.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-02–08/16/19/22; DIAG-36; MAT-27/29/51–53/57/130/131 | Profile view and exact first-course instruction behavior with controlled eligibility and saved choices. |

## Acceptance criteria

- [ ] Read-only projection reports the last check, choice, part state/route/version/progress/speed and reasons, sorted processors and newest-first consents. No record gives `not-installed`; absent selection rows preserve the local default, and neither endpoints nor keys are exposed.
- [ ] Unsupplied document and speech processing is explicit, does not block `ready` for a checked pair, and a later supplied-but-missing part is distinguishable. No course input or cloud management action is added.
- [ ] The instruction puts the processors read before materials in a new course, not first profile setup: offer once eligible and `undecided`, remember `declined`, do not infer refusal on silence/text, and explain an ineligible pair once with ready-text and word-search behavior.
- [ ] Focused projection and instruction assertions use the same style as existing onboarding checks; the live chat check is at 15's existing product gate, not a new stand run here.
