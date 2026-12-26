# 07: Link a conversation explicitly

**What to build:** Link a permitted DSH conversation on request and safely change which linked conversation is main, without mixing chat history or allowing one conversation to be main for two courses.

**Blocked by:** 03 — Store course links, overrides and answers (native link records).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. `main`, `additional` and unavailable are conversation facts; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D4 and T3](../spec.md#d4-metadata-updates-and-main-conversation-assignment), lines 61–66, 94; [Task contract and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 109–115, 145–149.
- [Link operation](../../../docs/contracts/creation-course.md#learn_course_writelink-conversation), lines 557–586; [conversation rules](../../../docs/business-logic/teacher-help.md#беседы-курса), lines 120–144; [link record](../../../docs/contracts/entities/course.md#conversationlinkrecord), lines 277–295, and [view](../../../docs/contracts/entities/course.md#conversationview), lines 1133–1146; [concurrent changes](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–464.
- Code inputs: `host/library/storage/course-record.ts:10–57`, `host/storage/course-write-queue.ts:1–42`, `host/storage/record-writer.ts:33–67`, and 03's classified rows. Verify the installed DSH conversation metadata API read-only before adapter edits; no reads of message/history bodies.

## Expected changes and tests

- `host/authoring/service/link-course-conversation.ts`, `host/authoring/storage/course-conversation-links.ts`, `host/authoring/tools/course-conversation-facts.ts`. Supply the narrow metadata/view inputs to 05 and 09 through 13; do not make those workflows call the link writer. Keep profile-wide ordering in the same store lifetime and do not add a competing course queue.
- `tests/host/authoring/link-course-conversation.test.ts` substitutes conversation metadata and tests racing links, no-op/role transitions, errors and unchanged history; fix `link-course-conversation.ts` for workflow failures. `tests/integration/course-conversation-link.test.ts` covers one normal native lookup and durable link; metadata scope failures change `course-conversation-facts.ts`, writes change `course-conversation-links.ts`.
- Estimate: 17–23 KB of documents, 4–7 code inputs; 245–315 lines across about 5 files.

## Acceptance criteria

- [ ] Only an explicit link request acts. Default to the calling conversation; validate explicit IDs in the current profile, refuse cross-profile, unknown and delegated conversations without reading their histories. Preserve the native availability fact separately from the role.
- [ ] Check `main` uniqueness across the profile including drafts before publishing authority, even when two courses race. A collision returns `precondition-failed` with `main-conversation-taken` and the documented new-chat/additional guidance. A former main stays additional; unavailable main retains its role until replaced.
- [ ] Store the link before `mainSessionId` for a main assignment. Repetition preserves role and link time, and `additional` requesting the current main reports `main` without demotion. No `changeNumber` bump or panel event. Reading facts alone does not link.

## Comments

Plan only; no implementation started.
