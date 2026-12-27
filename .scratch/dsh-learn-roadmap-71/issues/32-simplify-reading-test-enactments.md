# 32: Preserve file proof and strict material reads with smaller fixtures

**What to build:** Demonstrate authorization, owned leftover and strict record decisions at their smallest existing seam while retaining real authorized reads and publication evidence.

**Blocked by:** [08](08-diagnose-file-staging-capability.md), [16](16-name-learn-validation-identity.md).

**Status:** ready-for-agent

**Scope:** D11, checklist item 43; test-value candidates RF-2–5. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [course-file-http.test.ts](../../../tests/host/reading/course-file-http.test.ts#L298) (`298–320,1174–1214` at Survey pin).
- [course-file-references.test.ts](../../../tests/integration/course-file-references.test.ts#L67) (`67–116,155–192,234–290` at Survey pin).
- [source-records.test.ts](../../../tests/integration/reading/source-records.test.ts#L196) (`196–222,263–314,500–565,587–643` at Survey pin).
- [source-records.ts](../../../packages/learn/src/host/materials/storage/source-records.ts#L8) (`8–119,167–195` at Survey pin).
- [native-course-file-http.test.ts](../../../tests/integration/reading/native-course-file-http.test.ts#L125) (`125–192` at Survey pin).

## Expected write set

- `tests/host/reading/course-file-http.test.ts`
- `tests/integration/course-file-references.test.ts`
- `tests/integration/reading/source-records.test.ts`
- `tests/host/materials/source-records.test.ts (new focused parser checks)`

## Acceptance criteria

- [ ] Move the exact denied head-only step-media case into the existing refusal matrix without collapsing it into GET. Preserve CSP, null body, no open/no diagnostic and separate authorized native GET/HEAD.
- [ ] Remove only unused database/staging setup from sibling-leftover containment; keep real temporary path proof, induced lookup failure, exact successful sibling identity and untouched failed sibling bytes. Retain the native referenced-file case.
- [ ] Move chat-text privacy and all twelve strict invalid version/result rows to keyed owned parser assertions before shortening native setup. Keep independent valid null/gap and representative typed damaged version/result, no-content empty output, erasure and verified-file behavior.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.
