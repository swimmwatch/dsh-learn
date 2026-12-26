# 06: Change exact course details

**What to build:** Apply the learner's exact metadata correction, including an optional authorized icon copy or a course preference override, and return the saved view. Invalid input or an unreadable icon must not change anything.

**Blocked by:** 05 — Read course program and points (canonical saved readback, with 03's stored overrides).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. An existing panel row may reread the saved title; no editor or design is added. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) lines 13, 129.

## Inputs

- [Spec D4 and T3](../spec.md#d4-metadata-updates-and-main-conversation-assignment), lines 61–66, 94; [Task update and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 101–111, 145–146.
- [Update](../../../docs/contracts/creation-course.md#learn_course_writeupdate), lines 417–457; [file input boundary](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента), lines 183–190; [course field and preference rules](../../../docs/business-logic/onboarding-and-diagnostic.md#общий-контекст-и-профиль-ученика), lines 75–95, 125–132; [native write scope](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 131–135; [publication](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление), lines 5–11.
- Code inputs: `host/authoring/storage/course-publication.ts:17–68`, `host/authoring/storage/course-rename-records.ts`, `host/authoring/service/change-course.ts`, `host/storage/stage-course-file.ts`, `host/storage/course-write-queue.ts:15–34` and 05's detail read port.

## Expected changes and tests

- `host/authoring/service/update-course.ts`, `host/authoring/storage/course-update.ts`, `host/authoring/storage/course-rename-records.ts` (extend its existing change-record owner if needed), and `host/authoring/tools/read-course-icon.ts` for the one authorized DSH file read. Do not edit the common store or create a second ordered-write owner. Publish a typed acknowledged outcome to 13, not a Client event inside the course queue.
- `tests/host/authoring/update-course.test.ts` uses typed substitutes for operation and file failures; mismatched persistence order/readback changes `update-course.ts` or `course-update.ts`. `tests/integration/course-agent-update.test.ts` covers a normal stored change and one ordinary DSH authorized icon read; bad path/caller/version handling changes `read-course-icon.ts`. Run further file results through its substitute, not another native probe.
- Estimate: 22–30 KB of documents, 6–8 code inputs; 285–350 lines across about 6 files, using the existing publication and file code.

## Acceptance criteria

- [ ] Allow only the six named metadata fields with their exact presence/null/limit rules, require at least one, preserve omitted fields and do not write for equal values. Never alter plan, ready lessons, shared preferences, marks, points or attempts.
- [ ] `iconPath` reads only a regular supported image through authorized facilities in the calling conversation, up to 1 MiB, with version checked before and after the read. Access, type, size or stability failure leaves all fields intact. Stage only owned copies and retain originals; no raw host fallback.
- [ ] Serialize changes using the course queue. Write owned file and change records before the deciding course record as applicable; preserve draft `ownPreferences` and `changeNumber` semantics, active `detail: null`, and mixed-update acknowledgement without a fake rollback. Return canonical saved detail after acknowledgement. No blind retry on an unknown durable outcome.

## Comments

Plan only; no implementation started.
