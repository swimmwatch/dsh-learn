# 23: Establish a stable draft for the internal publication path

**What to build:** Allow the existing internal authored operation to establish its minimal draft when the caller supplies a stable course identity and creation key and there is no corresponding course. Use the same queue and guarded native writer. This is the draft prerequisite for the disposable caller, not onboarding, course creation tools, learner profile collection, chat linkage or an alternate publishing path.

**Blocked by:** [20](20-wire-native-course-publication.md) and [11](11-verify-native-outcomes.md) (resolved); Dot's direct read of the [prerequisite plan](../map.md#group-7-prerequisite-plan).

**Status:** resolved

**Inputs:** [Spec D1/D3/D7](../spec.md#implementation-decisions), lines 34, 36, 40; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172, 195–215; [write order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–153; [feature boundaries](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [current admission](../../../packages/learn/src/host/authoring/service/course-admission.ts), lines 25–39; [queued publication](../../../packages/learn/src/host/authoring/service/publish-course-content.ts), lines 40–58; [native authority read](../../../packages/learn/src/host/authoring/storage/check-authored-course.ts), lines 22–41; [draft fields](../../../packages/learn/src/host/library/storage/course-fields.ts), lines 37–42; [owning course contract](../../../packages/learn/src/host/library/storage/course-record.ts), lines 30–57; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64. Use bounded ranges of the existing native publication fixture only.

**Design:** N/A — no screens, states or snapshots.

**Expected files (guide):** Library draft storage and its public module, Authoring admission/publication and the focused draft tests. Prefer the existing typed boundaries; no extra owner or split to fit a count. Keep required repository lint and coverage checks.

- [x] With an explicitly admitted stable identity, absence permits the narrow guarded draft write inside the existing queue; the valid `CourseRecord` draft has no active plan/compositions and no invented learner data. Keep the existing fresh generation/ownership/interrupted-number and cancellation checks. If the operation later refuses or stops before publication, do not claim a prepared course exists or silently republish it.
- [x] Same identity/key on a subsequent call reuses the established record; conflicting key or invalid/damaged/newer authority refuses without overwrite. Unknown native outcome remains unknown; no retry or rollback. Existing callers without a creation intent keep their current behavior.
- [x] Prove our draft admission, exact guarded intent and reuse/refusal with existing typed substitutes where sufficient; a failure points to Library draft storage or Authoring admission. Reuse verified native writer evidence; if a genuinely new adapter needs one native case, use the existing temporary-store fixture. Full service readback after reopen is 25. No stand, public operation or packaged fixture data.

**Decided by Dot:** 2026-12-26 12:42 MSK — use the [standing test rule](../map.md#decided-by-dot-test-scope); do not duplicate native reader/writer proof. The sizing estimate is guidance, not a stop condition.

## Comments

- 2026-12-26 (UTC) — Resolved with exact `4709589f1123173b9352d8da4b6c1936e420878e` via `6a67e907b498f06c13a09292793cb97616011b76`, which merged the approved docs without changing the implementation or tests. The guarded draft and reuse/refusal cases passed 7/7 focused; full 586 node/client + 31 offline, 766/766 branches, exit 0. Earlier cancellation red and type, lint and unused-export failures remain recorded separately. Draft-policy placement and changing the already passing native cases to substitutes were deferred, not changed. See the [Group 7 outcome](../map.md#group-7-outcome).

Whole-Task correction B — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D5/COURSE-103: numbered recovery and the guarded writer classify the same fresh owned records, including last places and preservation; inventory includes owners without readable authority | `publication-inventory.ts`, `bind-authored-publication.ts`, `recover-course-changes.ts` reuse Library, Reading and preservation readers; `record-reader.ts` derives course IDs from classified owners | `course-metadata-publication.test.ts`: `shares the fresh draft and numbered-recovery fences and reports newer content` includes orphan last-place and preservation owners in step 2 |
| 23 draft acceptance and COURSE-103: absence of authority does not permit a draft over newer data or unknown ownership; do not change an existing authority | `bind-authored-publication.ts`: inspect the full course scope in the existing writer before `establish`; `course-publication.ts` keeps mutation refusal nonwriting | The same case substitutes preparation and asserts newer last-place, newer preservation and unknown owner refusal with zero mutations; a readable authority with a newer step survives unchanged. Existing guarded draft replay still succeeds with compatible inventory |
