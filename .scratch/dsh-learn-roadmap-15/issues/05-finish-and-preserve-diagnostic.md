# 05: Finish and preserve a diagnostic through competing replies

**What to build:** Save a learner's exact answer or dated clarification, and complete eligible blocks in the same deciding write as the final evidence. A subsequent chat or restart sees what really happened and can answer remaining questions without losing history. Deliver the update service/store path first; 07 exposes it on the existing native tool.

**Blocked by:** 03 (admitted course, diagnostic write/reopen boundary and start state).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. `required`/`in-progress` → `required`/`finished`; `optional`/`in-progress` → `optional`/`finished`; late replies leave `finished` unchanged except permitted clarifications/interpretations. Premise outcomes `observed` or `unverified`.

**Plan:** ~21 KB of documents; 7–9 code/fixture inputs including 03's outputs; ~280–330 changed lines in 4–5 files. Keep state transformation cohesive; do not make a second update algorithm to split the test cases.

## Inputs

- [Spec D3–D5 and D7](../spec.md#L53-L61), [lifecycle and recovery checks](../spec.md#L69-L76), [Task state table and edge cases](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L82-L110).
- [Update contract and exact errors](../../../docs/contracts/creation-course.md#L1063-L1105), [update DTO](../../../docs/contracts/tools.md#L506-L542), [premise/question/answer/clarification](../../../docs/contracts/entities/learner.md#L150-L198), [ordered diagnostic confirmation](../../../docs/contracts/entities/persistence.md#L186-L196), [concurrency and restart rules](../../../docs/business-logic/onboarding-and-diagnostic.md#L348-L364).
- [Strict stored-record invariants](../../../packages/learn/src/host/library/storage/diagnostic-record.ts#L47-L105), [native write scope](../../../packages/learn/src/host/storage/record-writer.ts#L211-L297), 03's `start-diagnostic.ts` and `diagnostic-writes.ts` (read their admitted-scope and write sections at the integrated head), and [temporary native store fixture](../../../tests/integration/fixtures/native-store.ts#L8-L49).

## Expected changes

- `packages/learn/src/host/authoring/service/update-diagnostic.ts` (planned) and the existing diagnostic storage adapter supplied by 03, only for the acknowledgement-aware addressed update. If the state transform warrants a separate pure owner, `packages/learn/src/host/authoring/model/diagnostic-update.ts` (planned). Add only its used export to [the Authoring boundary](../../../packages/learn/src/host/authoring/index.ts). Reuse 01's view result. No edits to the common observer, store generation, transport or readiness projection.
- `tests/integration/diagnostic-update.test.ts` (planned) at the service/store seam, using [the existing native fixture](../../../tests/integration/fixtures/native-store.ts#L8-L49). Do not add a separate restart harness, or test parsing already covered by the native shape tests.

## Acceptance Criteria

- [ ] In one admitted update withdraw only obsolete unanswered questions, add premises then questions, save answers then clarifications, and apply the doubt set before completion. A clarification targets an already answered question or one answered in this call. An omitted `doubtfulPremiseIds` preserves doubts; an empty set clears them. Drop orphaned premises; do not change any original answered question. An atomic call can add a follow-up or doubt with the causative last answer.
- [ ] Required finishes only when all remaining questions have answers and at least one answer remains. A premise is `observed` only with a non-`do-not-know` answer and no doubt; otherwise it is `unverified`. Optional finishes with all questions answered or `finishOptional: true`, including without any answers on request. Store final answer, outcomes and `finishedAt` together; no score, progress, event or course-number change.
- [ ] A repeat of the same evidence is a no-op; a different or late answer becomes a dated clarification. Preserve first answer, `answeredAt`, original question and settled outcomes/time; while the course is a draft its interpretation may change or clear. Active-course interpretations and disallowed finished-record changes yield `invalid-input` / `not-allowed-together`.
- [ ] Missing diagnostic, question or premise (including a reference to a withdrawn question) gives `entity-not-found`; conflicting reused names give `duplicate`, and attempting an empty required finish gives `empty`. Every rejected update leaves the prior record intact.
- [ ] Reopen a temporary store and continue from the first unanswered question in another chat. A lost acknowledgement is not proof of failure; read confirmed state before retrying and keep both differing replies without rewriting the result. Last-answer races settle as one finish.

## Focused check

The update service/transform and the diagnostic write adapter own failures. Check state transitions and error literals through a typed service/repository seam, and prove one real reopen with exactly preserved Unicode text and dates. Use the existing diagnostic read port to prove a provisional final answer is not returned as current or prior evidence. Use substitutes for uncertainty and timing that require a controlled race; do not duplicate 03's initial write cases, 04's continuation test, or the later real-model product check.
