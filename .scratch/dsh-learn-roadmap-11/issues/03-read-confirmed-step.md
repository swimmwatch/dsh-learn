# 03: Read the confirmed mark for the exact step version

**What to build:** The existing native Client `getStep` route shows the saved mark for the
current step, while a former edition stays read-only and a removed step retains only permitted
historical content. A mounted reader can recheck the original addressed step without pinning
the clicked version. This is the authoritative read after an uncertain save.

**Blocked by:** 01 (the ready classified mark reader, including unsettled-slot protection).

**Status:** ready-for-agent

## Inputs and scope

- [Spec D1 and D3](../spec.md#L60-L82), [reading projection](../spec.md#L111-L134),
  [getStep inputs and cases](../../../docs/contracts/reading.md#L531-L565),
  [read/refresh refusal and side effects](../../../docs/contracts/reading.md#L599-L633),
  [Step and Studied views](../../../docs/contracts/entities/course.md#L815-L860).
- [Step snapshot binder](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L294-L418),
  [public step shape](../../../packages/learn/src/host/types.ts#L103-L124), and
  [read service tests](../../../tests/host/reading/step.test.ts#L172-L221).
  Only confirmed facts are captured along with the owning step; do not serialize raw storage
  details or widen native current content to video/exercise here.
- No screen edit. Contract underpinning for `STUDIED`/`REQ-STATUS` in 06; no independent screenshot.
  Plan ≈220–280 lines. Publish the exact browser-safe `MarkStudiedRequest`, `StudiedView` and
  `StudiedResult` **declarations** at the existing public types entry for 05 and 06. No runtime
  registration or fake success. The types describe one approved contract; no competing DTO.

## Expected file writes

```text
packages/learn/src/host/types.ts (getStep studied field and the study request/result declarations only)
packages/learn/src/host/reading/storage/step-snapshot.ts (confirmed mark fact for the addressed step)
packages/learn/src/host/reading/service/step.ts (current/history projection only)
tests/host/reading/step-snapshot.test.ts (typed confirmed or unavailable readbacks)
tests/host/reading/step.test.ts (observable current/old/removed response)
```

No changes to the store schema, program/list snapshots, source-file loading, real mark action or
stream. The mounted/transport write path is not a prerequisite for observing stored mark facts.

## Acceptance criteria

- [ ] Current unmarked theory has `studied: null`, `completed: false`; current marked theory returns the original `stepVersion` and `studiedAt`, `completed: true`, including after a new meaning, formatting edit or move without changing the address. It uses no provisional mark.
- [ ] A request with only course/step reads the effective published edition; explicitly requested read-only history never receives a current mark/action. A removed step without the historical version is not found; allowed removed history keeps no current lesson or position, with previous stored mark bytes untouched.
- [ ] Damaged/unknown/newer readback respects 01 and the typed read rules. Ordinary reading and recheck do not write marks, change last place, emit events or silently convert a refused read into confirmed absence.
- [ ] The approved request/result declarations are shared by Client and Host, with the exact field and type names and no partial runtime route. Existing non-theory read contracts stay unchanged.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-04/10/12/13; COURSE-28/31/79; STEP-31: step-snapshot, public types and step projection | [Snapshot seam](../../../tests/host/reading/step-snapshot.test.ts) tests classification of an existing stored mark; [service seam](../../../tests/host/reading/step.test.ts#L172-L221) asserts literal version, time and flags plus history/refusal, without another store, viewer or duplicate writer test. The generated Client path is checked once in 05. |
