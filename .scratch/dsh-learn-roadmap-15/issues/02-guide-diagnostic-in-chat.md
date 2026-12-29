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

## Comments

- 2026-12-29 — Ticket self-check. The failure owner is the shipped onboarding Markdown in every behavioral row. The existing fixture reads the registered `courseOnboarding.content` and checks independent controls through that seam. Native validation, atomic writes, retries, bounded history selection and readiness projection belong to the other diagnostic tickets; these cases only prove what the skill tells the agent to do.

| Rule | Owned instruction | Focused evidence |
| --- | --- | --- |
| D1, ONB-45/57, onboarding order: after saved goal and actual material in the addressed draft, before plan approval | [Start context](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L107-L120) | [Programming diagnostic](../../../tests/integration/course-onboarding-skill.test.ts#L140-L158) checks the required inputs, key prerequisites and current chat. Inspection confirms the saved learner profile and subject-selected format. |
| D1, material refusal, gap decisions, no search/KB or extra provider gate | [Start context](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L109-L114) | The same programming case checks authorization, honored gap decisions, unavailable text not treated as read, and no new gate. |
| D1, DIAG-25/26: text-only even for code, no hints or deadline; discuss afterwards on request | [Question and discussion rules](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L116-L124) | Programming and [diagnostic return](../../../tests/integration/course-onboarding-skill.test.ts#L187-L200) distinguish answering from later discussion; inspection confirms no execution and 5–10 minutes is guidance. |
| D2, D4, ONB-57/48, DIAG-31: start with first question, resume an existing block, announce acknowledged start/end, no second required block or confirmation | [Lifecycle](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L129-L144) | Programming case checks transition, acknowledgement, no second start, no confirmation or score/mark language. Inspection checks start fields, per-premise questions, identifier limits and completion with at least one answer. Combined plan confirmation remains DSL-16. |
| D3, DIAG-12/13/43, question 27: exact answer, dated overflow, explicit all-visible and all-addressed unknown only to remaining questions | [Answer rules](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L140-L151) | [History diagnostic](../../../tests/integration/course-onboarding-skill.test.ts#L159-L168) checks one question versus all and the literal reply, not synthesized text. Inspection checks answer outcomes, text limits and preservation of existing answers. |
| D3, DIAG-43/28: unseen or ambiguous blanket reply and self-description are not answers | [Answer exclusions](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L146-L154) | [Unseen or vague replies](../../../tests/integration/course-onboarding-skill.test.ts#L169-L176) requires separate answers and no inference. |
| D2–D3, DIAG-28–31: skip requires actual answer, stop names remaining count, refusal or pause/silence preserves draft and does not finish | [Stop and refusal](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L152-L158) | [Skip, stop, refusal and pause](../../../tests/integration/course-onboarding-skill.test.ts#L177-L186) distinguishes the branch controls, including explanation once without persuasion and no write on a bare skip. |
| D4, DIAG-14/42: same update contains the answer and any follow-up/doubt before completion | [Contradiction and doubt](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L160-L166) | [Doubt or competing answer](../../../tests/integration/course-onboarding-skill.test.ts#L201-L209) checks the same-update control and whole doubt-set replacement. Inspection checks omit/clear and unverified outcomes. |
| D5, ONB-59, DIAG-48 and edge cases: preserve the first answer and settled outcomes, keep a different later reply beside it with date and resolve conflicts with the learner | [Later answer](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L164-L166) | Doubt/competing-answer case distinguishes a dated clarification from replacement and checks the conflict question. |
| D5–D6, diagnostic states and interrupted-write handling: read before start, return and discussion; retry only missing exact reply from this chat, re-ask only if absent both places | [Read](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L122-L127) and [retry](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L169-L172) | Diagnostic return case checks read order, first unanswered question, missing-only retry, no fabricated answer on failure and acknowledgement. Inspection confirms unreadable is not absent and the read can continue with `more`. |
| D6, DIAG-20/21/24: identify relevant reused observations by date/context without credit; recheck prerequisites, no transcript scan | [Past observations](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L125-L131) | Diagnostic return case checks attribution and rechecking, and inspection confirms only eligible tool results are used, with an empty list if no observation applies. The existing skill treats framed data as data. |
| D5, DIAG-37/45 and state rules: withdraw only obsolete unanswered questions, preserve existing answers, new premises after completion go to course facts without reopening or blocking | [Changed input](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L174-L178) | [New prerequisites](../../../tests/integration/course-onboarding-skill.test.ts#L210-L218) checks both sides of completion, including removed material and exact learner words. |
| D7, DIAG-38/44 and state rules: optional intent, separate evidence, stop on request, never block or close a plan | [Optional depth](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L178-L184) | [Optional intent](../../../tests/integration/course-onboarding-skill.test.ts#L219-L227) checks the two entry states, agreement or request, the literal `finishOptional: true` even without answers, and no plan/evidence effects. |
| Map shared reservation, existing fixture, acceptance scope | [Single insertion](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#L105-L187) | Byte comparison after excluding the diagnostic insertion matches the base skill exactly, including materials/provider, first use and panel. The same comparison verifies the original fixture is intact. No new seam, first-use case, screen, model or vendor test. |

Focused command: `pnpm exec vitest run --project node tests/integration/course-onboarding-skill.test.ts`. Red/green working-tree runs started at `7b37cc4cee3f5cac77db2299ea8117e3a07beab1`; each receipt has its exact patch, head, stdout, stderr and exit under ignored `.local/task-runs/dsh-learn-roadmap-15/ticket-02/`.

| Receipt prefix | Red (expected absent control) | Green |
| --- | --- | --- |
| `red-start` / `green-start` | Exit 1, 1 failed / 11 passed | Exit 0, 12 passed |
| `red-answers` / `green-answers` | Exit 1, 3 failed / 12 passed | Exit 0, 15 passed |
| `red-resume` / `green-resume` | Exit 1, 4 failed / 15 passed | Exit 0, 19 passed |
| `red-guards` / `green-guards` | Exit 1, 1 failed / 18 passed | Exit 0, 19 passed |

Committed focused check (`committed.*`): head `a5b8986b18bed96e65140002b41da97a731a2ed`, base `7b37cc4cee3f5cac77db2299ea8117e3a07beab1`, exit 0, 19 tests passed (11 existing, 8 diagnostic). Byte comparison (`scope.*`), fixture formatting and ESLint (`format.*`, `lint.*`), implementation commit-message lint and `git diff --check` all exited 0. Stand, live model, package and full aggregate checks were not run in this ticket.
