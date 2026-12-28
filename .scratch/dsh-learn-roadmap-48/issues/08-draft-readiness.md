# 08: Explain draft readiness in the existing onboarding chat

**What to build:** Keep the existing draft and goals, explain who may see the ready text and show whether a learner source or a gap decision is still needed before the first plan.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** `draft` versus active, ordered `goal`, `explanation-language`, `materials`, `gap-decision`; unknown provider/unreadable snapshot. No screen/state ID or board.

**Inputs:** [Spec D7](../spec.md#L63-L71) and stories 1, 15, 22 (17, 31, 38); [course view](../../../docs/contracts/creation-course.md#L200-L213), [Task preparation](../../dsh-learn-roadmap/issues/48-add-materials.md#L187-L188), [onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L34-L72), [draft projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L143-L148), [snapshot](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L241-L254) (also 271–314).

**Expected changes:** `packages/learn/src/host/authoring/agent/course-onboarding.ts`, `packages/learn/src/host/reading/{service/read-agent-course,storage/agent-course-snapshot}.ts`, `tests/host/reading/read-agent-course.test.ts`, `tests/integration/course-onboarding-skill.test.ts`. Plan: about 12 KB, 7 code inputs, 220–285 changed lines / 5 files.

## Acceptance criteria

- [ ] Extend the existing draft dialogue and preserve goal, scope and language; no second setup, plan flow or tool registration. Notice the provider or unknown before the first reading in each course and when it changes.
- [ ] Explain actual unread places and affected topics, and suggest another file, text or transcript. Never treat a notice as consent or suggest installing an environment in this flow.
- [ ] Project only ordered `materials` and `gap-decision` from the supplied course snapshot facts for drafts, preserving existing needs and distinguishing unreadable from empty. Agent candidates and an unresolved/sole wholly unread learner source do not make a draft ready; active output does not acquire draft needs.

**Verification:** Existing course projection and bundled skill tests with supplied snapshot facts; 19 supplies the persisted native facts without duplicating projection rules.

## Comments

- 2026-12-28 — Resolved in G2 at `e0496006`. Both axes reviewed draft facts/onboarding;
  no finding for this ticket. Native use of the reviewed `readDraftMaterials` seam stays in 19.

Implementer self-check. The existing course projection, snapshot binder and bundled skill are the seams. Ticket 19 supplies native material facts; this ticket adds no material tool registration, separate onboarding, plan flow or screen.

| Rule | Code | Test |
| --- | --- | --- |
| D7 and story 1: resume the same draft, preserving goal, scope and explanation language. | [Bundled onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts), [draft readiness](../../../packages/learn/src/host/reading/service/read-agent-course.ts) | [Bundled skill](../../../tests/integration/course-onboarding-skill.test.ts): `resuming and saving only known answers after an interruption`; `material readiness and unread places in the current draft`. |
| Story 15, MAT-102, course view: before the first reading in each course and when the provider changes, name the current provider or say it is unknown; tell who may see the ready text. | [Bundled onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts), [course provider projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts) | [Bundled skill](../../../tests/integration/course-onboarding-skill.test.ts): `first reading in a course or a change of chat provider`; [course projection](../../../tests/host/reading/read-agent-course.test.ts): provider label and `null` in course views. |
| Stories 15 and 17: the notice is not consent or evidence of local processing, and cannot replace server checks. | [Bundled onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts) | [Bundled skill](../../../tests/integration/course-onboarding-skill.test.ts): `first reading in a course or a change of chat provider`. Stored-text enforcement remains in the release tickets. |
| D7, MAT-58 and MAT-66: explain each real unread place, reason, available remedy and affected topics without inventing content; offer another file, text or transcript, not an installer. | [Bundled onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts) | [Bundled skill](../../../tests/integration/course-onboarding-skill.test.ts): `material readiness and unread places in the current draft`. |
| D7, course view and story 22: add only `materials` then `gap-decision` to the existing `goal`/`explanation-language` order, and only for a draft. | [`projectDraftReadiness`](../../../packages/learn/src/host/reading/service/read-agent-course.ts) | [Course projection](../../../tests/host/reading/read-agent-course.test.ts): `places the missing learner material after existing draft needs without exposing hidden fields`; `only a wholly unread learner candidate`; `projects one selected module and looks up only the requested conversation page`. |
| MAT-01/04/09/135 and story 22: an agent candidate, excluded source, recorded fact check or wholly unread source cannot satisfy the learner material requirement. Do not offer to skip the only learner source if wholly unread. | [`projectDraftReadiness`](../../../packages/learn/src/host/reading/service/read-agent-course.ts), [bundled onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts) | [Course projection](../../../tests/host/reading/read-agent-course.test.ts): `only an agent candidate with unresolved gaps`, `only an excluded learner source`, `only a recorded fact check`, `only a wholly unread learner candidate with continued gaps`; [bundled skill](../../../tests/integration/course-onboarding-skill.test.ts): `material readiness and unread places in the current draft`. |
| MAT-60/65 and story 22: a readable learner candidate with unresolved gaps still needs a decision; continued gaps clear that need without making a wholly unread source readable. Use the snapshot's `gapsDecided` instead of recomputing choice applicability. | [`projectDraftReadiness`](../../../packages/learn/src/host/reading/service/read-agent-course.ts) using the [G1 material snapshot](../../../packages/learn/src/host/materials/service/material-ports.ts) | [Course projection](../../../tests/host/reading/read-agent-course.test.ts): `a readable learner candidate with an unresolved gap`, `a readable learner candidate with continued gaps`, `only a wholly unread learner candidate with continued gaps`. |
| D7 and course view: distinguish an empty readable inventory from missing, damaged or newer snapshot evidence. Report unknown material readiness separately from the proved learner facts. Capture only for an admitted draft, before conversation lookup. | [`captureDraftFacts`](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts), [`projectDraftReadiness`](../../../packages/learn/src/host/reading/service/read-agent-course.ts) | [Course projection](../../../tests/host/reading/read-agent-course.test.ts): `leaves material needs unknown for an unreadable snapshot`; [snapshot binder](../../../tests/integration/agent-course-snapshot.test.ts): `uses the captured learner and material facts if they change during conversation lookup`. |
