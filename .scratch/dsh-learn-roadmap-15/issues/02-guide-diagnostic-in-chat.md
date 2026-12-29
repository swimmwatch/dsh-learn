# 02: Guide the short diagnostic in the existing onboarding chat

**What to build:** The shipped onboarding instructions let a learner answer, pause, safely resume and optionally deepen the short diagnostic using the approved native tool contract. Verify the dialogue controls in the existing shipped-skill fixture; actual native persistence is covered by the tool tickets.

**Blocked by:** None (can start immediately against the approved contract).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. Chat moves from `draft` with no diagnostic to `required`/`in-progress` to `required`/`finished`; optional agreement can start a separate `optional`/`in-progress`, which may finish on request. No UI, timer or grade.

**Plan:** ~16 KB of documents; 2 existing code/test inputs; ~120–190 changed lines in 2 files.

## Inputs

- [Spec D1–D5](../spec.md#L49-L57), [D6–D7 and chat checks](../spec.md#L59-L73); [accepted DIAG-43 and related decisions](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L247-L268).
- [ONB-57 and the onboarding order](../../../docs/business-logic/onboarding-and-diagnostic.md#L123-L149), [reply meanings](../../../docs/business-logic/onboarding-and-diagnostic.md#L185-L210), [state and recovery rules](../../../docs/business-logic/onboarding-and-diagnostic.md#L250-L269), [interrupted-write handling](../../../docs/business-logic/onboarding-and-diagnostic.md#L348-L364).
- [Existing skill, recovery and material sections](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L103-L141), [skill fixture seam](../../../tests/integration/course-onboarding-skill.test.ts#L3-L9) and [current cases and assertions](../../../tests/integration/course-onboarding-skill.test.ts#L105-L142).

## Expected changes

- [Course onboarding skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L103-L107): insert a new diagnostic-only section before `Prepare only the dependencies this new course needs`; leave the first-use, provider/material, KB and panel sections alone. Dot coordinates the shared-file boundary as recorded in [the map](../map.md#shared-changes-and-parallel-ownership).
- [Course onboarding skill fixture](../../../tests/integration/course-onboarding-skill.test.ts#L105-L142): add DSL-15 technical and non-technical diagnostic controls only. Keep the existing first-use tests unchanged; do not add another first-use test or turn the fixture into a model/dialogue engine.

## Acceptance Criteria

- [ ] After goal and actual readable material, choose only key prerequisites, use text without hints or execution, and announce acknowledged start/end. 5–10 minutes is a guide. Respect real read refusals without treating unavailable text as read, requiring search, or adding provider consent.
- [ ] Save an actual answer verbatim, continuing a long reply verbatim in dated clarifications rather than truncating it. One explicit «не знаю» for all fills **only remaining** questions, **only after all current questions were shown**, and only when the learner expressly answers all. Otherwise ask separately; never infer or synthesize an answer to unseen or unaddressed questions.
- [ ] «Пропусти» asks whether to record «не знаю» but records nothing without the learner's answer. «Хватит» on required names the remaining count and says «не знаю» is allowed. Refusal, postponement and silence keep the draft and do not close required; on refusal state the purpose, duration and allowance for «не знаю» once, without persuasion.
- [ ] Read before start, on return and before discussion; after interruption ask only for a reply absent from the record and this chat. Send a clarification question or doubt with the causative answer, and ask which reply to use when answers conflict. Identify reused observations by date/context without credit. If the goal or material changes, withdraw only obsolete unanswered questions and add questions for new premises; after required completion and before plan approval, ask about new premises in chat and save the learner's exact words in course facts without reopening the diagnostic or delaying the plan.
- [ ] Offer optional depth separately, start only by agreement or request, and stop on request without delaying or closing the plan. No separate diagnostic confirmation or score/mark language.

## Focused check

The shipped Markdown is the failure owner; use [the existing shipped-skill fixture](../../../tests/integration/course-onboarding-skill.test.ts#L3-L9) and `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts`. Assert controls independently for the accepted all-visible case and ambiguous/unseen cases, refusal/skip/stop, contradiction, resume and optional intent in technical and non-technical contexts. This proves instructions shipped, not compliance of a live model.
