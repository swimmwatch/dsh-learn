# 23: Establish a stable draft for the internal publication path

**What to build:** Allow the existing internal authored operation to establish its minimal draft when the caller supplies a stable course identity and creation key and there is no corresponding course. Use the same queue and guarded native writer. This is the draft prerequisite for the disposable caller, not onboarding, course creation tools, learner profile collection, chat linkage or an alternate publishing path.

**Blocked by:** [20](20-wire-native-course-publication.md) and [11](11-verify-native-outcomes.md) (resolved); Dot's direct read of the [prerequisite plan](../map.md#group-7-prerequisite-plan).

**Status:** ready-for-agent

**Inputs:** [Spec D1/D3/D7](../spec.md#implementation-decisions), lines 34, 36, 40; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172, 195–215; [write order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–153; [feature boundaries](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [current admission](../../../packages/learn/src/host/authoring/service/course-admission.ts), lines 25–39; [queued publication](../../../packages/learn/src/host/authoring/service/publish-course-content.ts), lines 40–58; [native authority read](../../../packages/learn/src/host/authoring/storage/check-authored-course.ts), lines 22–41; [draft fields](../../../packages/learn/src/host/library/storage/course-fields.ts), lines 37–42; [owning course contract](../../../packages/learn/src/host/library/storage/course-record.ts), lines 30–57; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64. Use bounded ranges of the existing native publication fixture only.

**Design:** N/A — no screens, states or snapshots.

**Expected files (guide):** Library draft storage and its public module, Authoring admission/publication and the focused draft tests. Prefer the existing typed boundaries; no extra owner or split to fit a count. Keep required repository lint and coverage checks.

- [ ] With an explicitly admitted stable identity, absence permits the narrow guarded draft write inside the existing queue; the valid `CourseRecord` draft has no active plan/compositions and no invented learner data. Keep the existing fresh generation/ownership/interrupted-number and cancellation checks. If the operation later refuses or stops before publication, do not claim a prepared course exists or silently republish it.
- [ ] Same identity/key on a subsequent call reuses the established record; conflicting key or invalid/damaged/newer authority refuses without overwrite. Unknown native outcome remains unknown; no retry or rollback. Existing callers without a creation intent keep their current behavior.
- [ ] Prove our draft admission, exact guarded intent and reuse/refusal with existing typed substitutes where sufficient; a failure points to Library draft storage or Authoring admission. Reuse verified native writer evidence; if a genuinely new adapter needs one native case, use the existing temporary-store fixture. Full service readback after reopen is 25. No stand, public operation or packaged fixture data.

**Decided by Dot:** 2026-12-26 12:42 MSK — use the [standing test rule](../map.md#decided-by-dot-test-scope); do not duplicate native reader/writer proof. The sizing estimate is guidance, not a stop condition.
