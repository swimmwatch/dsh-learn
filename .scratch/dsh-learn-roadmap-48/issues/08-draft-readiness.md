# 08: Explain draft readiness in the existing onboarding chat

**What to build:** Keep the existing draft and goals, explain who may see the ready text and show whether a learner source or a gap decision is still needed before the first plan.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** `draft` versus active, ordered `goal`, `explanation-language`, `materials`, `gap-decision`; unknown provider/unreadable snapshot. No screen/state ID or board.

**Inputs:** [Spec D7](../spec.md#L63-L71) and stories 1, 15, 22 (17, 31, 38); [course view](../../../docs/contracts/creation-course.md#L200-L213), [Task preparation](../../dsh-learn-roadmap/issues/48-add-materials.md#L187-L188), [onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L34-L72), [draft projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L143-L148), [snapshot](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L241-L254) (also 271–314).

**Expected changes:** `packages/learn/src/host/authoring/agent/course-onboarding.ts`, `packages/learn/src/host/reading/{service/read-agent-course,storage/agent-course-snapshot}.ts`, `tests/host/reading/read-agent-course.test.ts`, `tests/integration/course-onboarding-skill.test.ts`. Plan: about 12 KB, 7 code inputs, 220–285 changed lines / 5 files.

## Acceptance criteria

- [ ] Extend the existing draft dialogue and preserve goal, scope and language; no second setup, plan flow or tool registration. Notice the provider or unknown before the first reading in each course and when it changes.
- [ ] Explain actual unread places and affected topics, and suggest another file, text or transcript. Never treat a notice as consent or suggest installing an environment in this flow.
- [ ] Project only ordered `materials` and `gap-decision` from the supplied course snapshot facts for drafts, preserving existing needs and distinguishing unreadable from empty. Agent candidates and an unresolved/sole wholly unread learner source do not make a draft ready; active output does not acquire draft needs.

**Verification:** Existing course projection and bundled skill tests with supplied snapshot facts; 19 supplies the persisted native facts without duplicating projection rules.
