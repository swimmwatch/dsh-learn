# 03: Explain the private storage lifecycle

**What to build:** Make confirmed common-storage decisions readable without altering lock ownership, generation gating, readiness or recovery order.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** resolved

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D3–D4 and interface tests, lines 35–36 and 51–52; [shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms), lines 74–86; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; 01's `host/storage` path/range assignment.
- Starting source candidates and expected edits only for confirmed findings: [profile store lock](../../../packages/learn/src/host/storage/profile-store-lock.ts), lines 20–69, [private store](../../../packages/learn/src/host/storage/private-store.ts), lines 31–83, and [startup recovery](../../../packages/learn/src/host/storage/startup-recovery.ts), lines 30–87. Existing comments/JSDoc are evidence, not findings just because a function is long.
- Use the existing owned seam nearest a changed responsibility: [profile-lock regression](../../../tests/integration/profile-lock.test.ts), lines 31–51 and 87–90, or [startup recovery regression](../../../tests/integration/startup-recovery.test.ts), lines 8–66. Expected test edits only if a real preservation risk is uncovered, plus this ticket's outcome. Planning budget: under 12 KB of documents, about 5 code inputs, 120–240 lines across at most 6 files.

## Acceptance criteria

- [x] Assigned common-storage findings are resolved or individually justified, without extra abstractions, placeholder JSDoc or blanket disables.
- [x] A touched flow preserves the lock lifetime, cancellation and generation/readiness ordering, including cleanup and failure outcomes; do not move responsibilities to a feature owner.
- [x] Use a focused first-party regression if a change touches observable behaviour; do not test runtime locking, SQLite or a library for its own sake.
- [x] Record the disposition per path; do not change storage schemas, DSL-87's generation-check design or its evidence.

## Comments

- 2026-12-28 — Resolved 03. Standards and Spec accepted the two descriptor/stream explanations with no correction in 03. The initial check timeout and passing corrected group checks are recorded in the [group 2 handoff](../map.md#group-2-completion-and-handoff); no tests or storage rules changed.

Both assignments in [map row 03](../map.md#baseline-assignments-for-dot) received useful JSDoc, with no executable changes and no exceptions. Original locations are for the [01 baseline](01-baseline-documentation-policy.md#baseline-evidence); both reports are `jsdoc-length/require-jsdoc` errors (`missingJsDoc`).

| Original finding | Disposition and reason |
| --- | --- |
| `packages/learn/src/host/storage/stream-course-file.ts:15`, `fileBody` | Useful explanation: prefix inspection and body delivery share the verified descriptor to avoid reopening a path that may now identify a different file. The tags identify ownership transfer, bounds, failure attribution, pre-selection cancellation and why `closed` still resolves if closing fails. |
| `packages/learn/src/host/storage/stream-course-file.ts:76`, `stream` | Useful explanation: the last chunk waits for the close attempt and the abort check so failure cannot appear as successful completion. The tags clarify the independent selection bounds, empty selection retirement and transfer of descriptor retirement to the body. |

Ticket self-check (read-only interface evidence; the full gate includes the existing suite):

| Rule | Code or decision | Test or evidence |
| --- | --- | --- |
| D1: keep both presence policies, existing tags and independent complexity checking; D5: keep governance in its assigned owner. | Only add two descriptive JSDoc blocks in `stream-course-file.ts`; leave the public block on `openCourseFile` and tools, fixtures and guidance untouched. | Existing ESLint gate validates the tags and complexity. Candidate activation, its configuration regressions and guidance remain with 06. |
| D2 / D4: keep the exact 24-physical-line scope and account for each finding without omitting paths or changing the baseline. | The two original location and rule dispositions above match map row 03. No scope or threshold changes. | Compare with the 01 baseline and map; the final comparable inventory belongs to 06. |
| D3 / criterion 1: prefer real simplification; do not split, squeeze, pad, suppress or add boilerplate. | `fileBody` already owns one close operation for the prefix, body, request and disposal; `stream` owns one selection and its terminal ordering. Keep these boundaries, the local no-read-ahead comment and the existing public contract. | Comment-only source diff: no new layer, tag requirement, suppression or exception. |
| D3 / shared mechanisms / criterion 2: preserve descriptor ownership and admission, including refused inputs and changed evidence. | `openCourseFile` still verifies placement and size before handing over the same descriptor and closes it on failed handoff. No path, feature or storage responsibilities moved. | `course-file-stream.test.ts`: bounded prefix and exact selected bytes; invalid bounds and invalid recorded size; foreign opening, missing and wrong-size files rejected. |
| D3 / criterion 2: preserve cleanup, cancellation, failure precedence and repeated-call behavior. | `fileBody` shares the close attempt; `stream` still waits for close and checks abort before enqueuing the final chunk. No changes to positional reads or cancellation checkpoints. | `course-file-stream.test.ts`: disconnect while paused, consumer cancellation before first read, premature EOF, empty file retirement, repeated disposal and refusal of a second selection. The close/abort ordering is unchanged by source diff. |
| Shared mechanisms / criteria 2 and 4 / D5: keep profile lock, generation, readiness and recovery ordering with their existing owners; preserve DSL-87 work. | No findings or edits in `profile-store-lock.ts`, `private-store.ts` or `startup-recovery.ts`. No schema, generation, evidence or shared-file changes. | Changed-path review against the map; no observed overlapping edits. |
| Spec interface tests / What to test / criterion 3: test only owned behavior at its existing seam, not Node or SQLite. | `stream-course-file.ts` changes only in comments; no new application tests or seam. | Existing `course-file-stream.test.ts` is read-only and part of the one full check. |
| Spec traceability: no scenarios, screen states or boards. | No learner-facing or UI changes. | Comment-only source diff; no product acceptance or stand operation. |
