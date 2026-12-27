# 01: Resolve the published step and Next

**What to build:** Read the exact current or earlier published text step, and tell the learner where the current step leads, without changing progress or position.

**Blocked by:** None (can start immediately).

**Status:** resolved

## Inputs and boundaries

- [Spec D1–D2 and service tests](../spec.md#L52-L53), [test cases](../spec.md#L60-L63); [`getStep` input/result](../../../docs/contracts/reading.md#L529-L568) and [Next/refusals](../../../docs/contracts/reading.md#L608-L629); [published change](../../../docs/contracts/entities/changes.md#L190-L216); STEP-05/19/24, COURSE-25/45/101, NAV-21–24/30/34/48 in the [Task rule table](../../dsh-learn-roadmap/issues/08-text-step.md#L46-L75).
- Reuse [ordered published metadata](../../../packages/learn/src/host/library/storage/course-list.ts#L64-L106), [07 snapshot and diagnostic facts](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L24-L122), [step content definition](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L19-L49), and [full StoredText read](../../../packages/learn/src/host/reading/storage/stored-text.ts#L52-L64). Capture one ready profile snapshot with no async gap in the deciding metadata. `ProgramView` is not proof of publication; do not change the existing 07/13 projection.
- Supply the authoritative ordered published pairs, current lesson/step facts and eligible historical references through the boundary in the [map](../map.md#groups-and-blocking-edges). Consume typed source-chip and file-link projections at later composition; use substitutes in this ticket. Do not mount Remote, introduce a public DTO or make shared record/manifest edits.

## Screens and snapshot paths

None built; server read feeds the `TEXT-STEP` frame assigned to [08](08-text-material.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/reading/service/step.ts`, `packages/learn/src/host/reading/storage/step-snapshot.ts` and, if needed to keep the rule cohesive, `packages/learn/src/host/reading/model/step-navigation.ts`; new `tests/host/reading/step.test.ts` and `tests/host/reading/step-snapshot.test.ts`. Existing narrow fact substitution and temp records; no shared snapshots, facade or generated artifacts. Estimate: ~24–30 KB input, 8 code references, ~300 changed lines across up to 5 files.

## Acceptance criteria

- [x] Validating IDs and the two revision axes yields the declared result or typed issue; a revision without a version identifies `stepVersion` / `required`.
- [x] Current, published historical (last or exact revision) and explicitly requested removed steps resolve from deciding authority; rejected/uncommitted or other-course candidates do not. Removed history has null lesson/place and a `program` target, with no current-step action.
- [x] Active/diagnostic access precedes content; absent/draft/deleting, unprepared, missing version, store failure, empty/damaged/newer content and missing/altered text remain distinguishable. Full text is read rather than the stored prefix; a missing image body does not fail the whole step.
- [x] Next follows current lesson/module order, explains skipped unprepared modules and ends at the program; no read writes progress, attempts or last place. Typed service and existing snapshot seams demonstrate normal and refusal cases.

## Comments

### Implementer self-check

| Rule | Code | Test |
| --- | --- | --- |
| D1, getStep input: canonical IDs; both revision counters have distinct lower bounds; supplying a revision without its version identifies `stepVersion` / `required`. | `validate`, `checkNumber`, `createStepService` in [step.ts](../../../packages/learn/src/host/reading/service/step.ts). | `rejects invalid step request … before touching the store` in [step.test.ts](../../../tests/host/reading/step.test.ts). |
| STEP-24, COURSE-25, D1, CourseChangeRecord: current uses the exact acting pair; explicit history uses committed same-course composition pointers no newer than the deciding change, not stored content, another course or an unconfirmed revision. Do not substitute another pair for unreadable publication evidence. | `takeSnapshot`, `history`, `select` in [step-snapshot.ts](../../../packages/learn/src/host/reading/storage/step-snapshot.ts). Reuses Task 07 ordered metadata, not its panel result. | `reads only acting and committed revisions and follows the current published order`; `does not silently replace an older edition when its publication proof cannot be read` in [step-snapshot.test.ts](../../../tests/host/reading/step-snapshot.test.ts), using temporary native storage. |
| NAV-34, D1, getStep result: distinguish missing step and revision; removed history requires a version and has no current location or action. An older presentation does not change `isCurrentVersion`. | `select`, `readStep` and `projectStep`. The Client owns refresh and its notice. | `reads only acting and committed revisions and follows the current published order`; `withholds current navigation from older formatting of the same version`. |
| NAV-48, D2: classify missing, draft, deleting, waiting for diagnostics, known unfinished preparation and backend refusal before serving content. Keep the 07 program response and the 03 file-check order. | `courseGate` uses `readCourseState` and `readCourseDiagnostic` in [course-read-facts.ts](../../../packages/learn/src/host/reading/storage/course-read-facts.ts); `unprepared`, `capture` and `readStep` retain their outcomes. | `refuses missing, draft, deleting and diagnostic courses before reading content`; `distinguishes known unfinished preparation from an absent step and store failure`; existing [program snapshot](../../../tests/host/reading/program-snapshot.test.ts) tests. |
| COURSE-45, COURSE-101, D2: empty, damaged or newer records cannot produce an empty success; full file-backed text is read rather than its excerpt, with missing, altered and unreadable text failures preserved. | `content`, `readBlocks`; the injected reader is the existing `createStoredText.read` contract. | `distinguishes unreadable records and text failures without replacing the requested pair`; existing [StoredText integration](../../../tests/integration/stored-text.test.ts) verifies full text and checksum/length. |
| STEP-19, D2: no material-dependent actions are returned on error; a recorded image retains a link even if its body is lost, while an explicitly absent file is `null`. Source chips and links are supplied by later composition. | `createStepService`, `projectStep`. The Client owns loading and local image retry. | `projects full material and keeps a recorded image distinct from an absent image`; `stops an aborted read before calling the projections`. |
| NAV-21, NAV-22, NAV-23, NAV-24, D2: ordered position and Next use the current lesson and module composition, list skipped unprepared module titles, and end at the program. | `locateStep` and `nextTarget` in [step-navigation.ts](../../../packages/learn/src/host/reading/model/step-navigation.ts). | `reads only acting and committed revisions and follows the current published order`. |
| STEP-05, NAV-30, D1–D2: no progress, attempt, last place or course change writes; text-only outputs have no studied, video or exercise variant. | `bindStepSnapshot` and `createStepService` are read-only; `projectStep` returns the text-only result. | `reads only acting and committed revisions and follows the current published order` checks unchanged stored state; `projects full material and keeps a recorded image distinct from an absent image` checks text-only result. |
| D1/D3, persistence 82–84: prove an exact source for this course/step with no snapshot gap. Prefer the acting pair; stop at proof; consult committed history only as needed. If no match can be established, retain classified evidence failures rather than calling an unreadable candidate absent. | `findPublishedSource`, `proveSource`, and Authoring's `readPublishedChanges` reuse the deciding number and canonical keys. The matcher belongs to 02; no new publication authority or wire DTO. | `reads only acting and committed revisions and follows the current published order`; `proves the acting source without needing unreadable history`; `proves a historical source without reading older content or substituting a broken candidate`; `does not silently replace an older edition when its publication proof cannot be read` also checks an exact removed-step ref that has separate readable evidence. |
| D2, full `StoredText`: failure leaves no sibling read pending beyond the snapshot; do not start a later read when the current one fails. | `readBlocks` awaits each owned full read, in order, and checks cancellation before the next read. | `stops full text reads at the first owned failure`. |

- 2026-12-27 — Group 1 standards/spec recheck closed all findings for 01. Acting proof takes precedence over unrelated unreadable history, full text reads finish inside the existing lifetime, and Program keeps its result with the shared course facts. `findPublishedSource` supplies the exact proved reference to 02. The full corrected [group check](../map.md#group-1-outcome) passed; 06 owns runtime composition.

| Final review rule | Code | Test |
| --- | --- | --- |
| STEP-21/25 and `getStep`: missing image metadata or unavailable proof does not hide readable material or invent a link; omitted images, unreadable full text, and storage failures remain distinct. | `projectBlock` preserves the block, alternatives and sources; only a recorded image with no approved link has `fileUnavailable: true`. | `preserves readable step material when an image has no verifiable link` at the composed owned service/file binding; existing full-text refusal and omission tests. |
