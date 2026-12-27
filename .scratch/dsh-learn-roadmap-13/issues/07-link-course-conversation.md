# 07: Link a conversation explicitly

**What to build:** Link a permitted DSH conversation on request and safely change which linked conversation is main, without mixing chat history or allowing one conversation to be main for two courses.

**Blocked by:** 03 — Store course links, overrides and answers (native link records).

**Status:** resolved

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

- 2026-12-27 — Group 2 accepted `0a4d7d9ee1b9cf1c90e9d6d7e88201fbe6f925bd` with the typed refusal correction ending at `441ec65bb8d83705d6b2d014fe2fe7201a351921`. Confirmed known failures keep their code. Minor: an unknown-state write currently becomes `TOOL_OUTCOME_UNKNOWN` rather than typed `storage-unavailable` with `read-failed`; it still requires a reread and cannot be reported as a successful write or automatically replayed. See [group checks](../map.md#group-2-outcome).

Plan only; no implementation started.

- 2026-12-26 — Implemented the link workflow, guarded repository and read-only DSH facts adapter. Kept `ready-for-agent` for independent review. Ticket 13 binds the repository within the ready profile store and passes the same `CourseConversationFacts` port to the link, detail and deletion paths; the readers do not invoke the writer. No Host registration or product activation in this slice.

| Rule | Code | Test evidence |
| --- | --- | --- |
| D4, Task 13 contract and TEACH-44/49: only an explicit link writes, using the caller by default and an exact explicit ID when supplied. Facts alone leave data unchanged. | `link-course-conversation.ts`: `linkCourseConversation`; `course-conversation-facts.ts`: `bindCourseConversationFacts` | `links the calling conversation and writes the main pointer after the link`; `metadata alone writes nothing and foreign, delegated and non-exact IDs do not link` |
| Link contract and TEACH-35/51/52: refuse unknown, foreign and delegated targets as `entity-not-found` for `conversation`; no bodies, history copy or chat mutation. | `course-conversation-facts.ts`: exact match on the active profile's header ID and reject native subagent origin; `link-course-conversation.ts`: missing-fact outcome | `metadata alone writes nothing and foreign, delegated and non-exact IDs do not link`; `links a native profile conversation and preserves its acknowledged authority on reopen` supplies synthetic attached headers and refuses any history access |
| TEACH-68/69 and Task criterion 5: only one course main per profile, including drafts; reject a collision with `precondition-failed`/`main-conversation-taken`. Use the existing tool error formatter for the new-chat or additional guidance. Never guess past unreadable authority. | `course-conversation-links.ts`: `within`, `mainTaken`; `link-course-conversation.ts`: `applyLink`; existing `course-tool-error.ts`: `courseError` | `one racing main request wins across drafts; the other chat link can be additional`; `an unreadable authority cannot be overwritten or used to prove profile uniqueness` |
| TEACH-40/48/50, link/view records and concurrent changes: replace main only by choosing another, retain the previous link, report archived availability separately, preserve role and link time on repetition; last same-course assignment wins. | `link-course-conversation.ts`: `applyLink` and view; `course-conversation-links.ts`: `writeMain` changes only the authoritative pointer | `an archived main remains main until replaced, without changing either link time`; `the last main request wins within one course and an exact repeat makes no write` |
| ConversationView: project title/availability from native metadata, original link time, effective role and titles of other linked courses. Refuse missing/deleting courses, preserve unreadable exact links. | `course-conversation-facts.ts`: selected title projection and archive set; `course-conversation-links.ts`: `inspect`, `otherCourseTitles` | Draft collision/additional case; `missing and deleting courses cannot acquire links or appear in other course titles`; `an unreadable exact link is not replaced` |
| T3, link order, ADR 0001 and adaptation register: write the link before the deciding main pointer using existing typed guard and shared store queue; do not increment `changeNumber`, emit an event or retry an uncertain write. | `course-conversation-links.ts`: native classified reader/writer and existing queue; `link-course-conversation.ts`: separate awaited writes, no observer or retry | `links the calling conversation and writes the main pointer after the link`; `a stopped link write never publishes authority and a stopped promotion preserves the link`; native reopen confirms link and unchanged number |
| Native write scope: cancellation cannot issue an unstarted write; metadata failures are not mistaken for new links. | `link-course-conversation.ts`: scoped lookup and cancellation; `course-conversation-links.ts`: shared queue signal to both guarded writes | `cancellation and metadata errors never start a link` |

- Native evidence, DSH `0.3.0-rc.4`: `dsh-session-query/src/index.ts:188–195` and `src/corpus.ts:57–87` show the same-context live/persisted header listing. `dsh-session/src/types.ts:113–139` distinguishes `origin: 'subagent'` from ordinary side/rewind ancestry. `dsh-session-projection/src/index.ts:632–667` and `dsh-session-title/src/index.ts:295–308` establish the cache-only `title` projection; on a miss, title stays `null` rather than folding history. `dsh-workspace/src/index.ts:441–448` supplies the archive set. The test uses the real query method and an isolated SQLite reopen with synthetic data; rejection and failure cases use substitutes. No owner profile, stand, browser or model proof.
- Separate stdout, stderr and exit evidence under `.local/task-runs/dsh-learn-roadmap-13/07/` in the ticket worktree (`red-workflow`, `red-native`, `green-workflow`, `green-native`, `focused-rerun`, `final-check`). The initial scoped coverage command passed its tests but was below the repository-wide coverage floors; the full gate is the authoritative coverage run.

### Group 2 review correction

| Rule | Code | Test |
| --- | --- | --- |
| D4/T3, native write scope and Task decision at line 185: the typed link port preserves known content/read/write refusals, distinguishes unconfirmed writes, does not parse error prose, and does not retry or reverse an acknowledged part. | The scoped storage adapter `bindCourseConversationLinks` maps typed failures at its queue boundary to `CourseOperationFailure`; the link workflow and the callback contract are unchanged. | `an unreadable authority cannot be overwritten or used to prove profile uniqueness`; `an unreadable exact link is not replaced`; `keeps a native write refusal distinct from an unknown link outcome`; ticket 12's native tool case. |
