# 01: Resolve the published step and Next

**What to build:** Read the exact current or earlier published text step, and tell the learner where the current step leads, without changing progress or position.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D1–D2 and service tests](../spec.md#L52-L53), [test cases](../spec.md#L60-L63); [`getStep` input/result](../../../docs/contracts/reading.md#L529-L568) and [Next/refusals](../../../docs/contracts/reading.md#L608-L629); [published change](../../../docs/contracts/entities/changes.md#L190-L216); STEP-05/19/24, COURSE-25/45/101, NAV-21–24/30/34/48 in the [Task rule table](../../dsh-learn-roadmap/issues/08-text-step.md#L46-L75).
- Reuse [ordered published metadata](../../../packages/learn/src/host/library/storage/course-list.ts#L64-L106), [07 snapshot and diagnostic facts](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L24-L122), [step content definition](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L19-L49), and [full StoredText read](../../../packages/learn/src/host/reading/storage/stored-text.ts#L52-L64). Capture one ready profile snapshot with no async gap in the deciding metadata. `ProgramView` is not proof of publication; do not change the existing 07/13 projection.
- Supply the authoritative ordered published pairs, current lesson/step facts and eligible historical references through the boundary in the [map](../map.md#groups-and-blocking-edges). Consume typed source-chip and file-link projections at later composition; use substitutes in this ticket. Do not mount Remote, introduce a public DTO or make shared record/manifest edits.

## Screens and snapshot paths

None built; server read feeds the `TEXT-STEP` frame assigned to [08](08-text-material.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/reading/service/step.ts`, `packages/learn/src/host/reading/storage/step-snapshot.ts` and, if needed to keep the rule cohesive, `packages/learn/src/host/reading/model/step-navigation.ts`; new `tests/host/reading/step.test.ts` and `tests/host/reading/step-snapshot.test.ts`. Existing narrow fact substitution and temp records; no shared snapshots, facade or generated artifacts. Estimate: ~24–30 KB input, 8 code references, ~300 changed lines across up to 5 files.

## Acceptance criteria

- [ ] Validating IDs and the two revision axes yields the declared result or typed issue; a revision without a version identifies `stepVersion` / `required`.
- [ ] Current, published historical (last or exact revision) and explicitly requested removed steps resolve from deciding authority; rejected/uncommitted or other-course candidates do not. Removed history has null lesson/place and a `program` target, with no current-step action.
- [ ] Active/diagnostic access precedes content; absent/draft/deleting, unprepared, missing version, store failure, empty/damaged/newer content and missing/altered text remain distinguishable. Full text is read rather than the stored prefix; a missing image body does not fail the whole step.
- [ ] Next follows current lesson/module order, explains skipped unprepared modules and ends at the program; no read writes progress, attempts or last place. Typed service and existing snapshot seams demonstrate normal and refusal cases.
