# 02: Frame and continue tool answers

**What to build:** Return bounded, framed course data the model can continue reading without mixing versions or conversations, and give it safe, actionable error text.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Screens, state IDs, snapshots:** None. Native result and continuation only; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D2 and T2](../spec.md#d2-strict-requests-bounded-results-and-safe-diagnostics), lines 49–53, 93; [Task answer/failure contract](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 117–127, 151–155.
- [Tool errors, paging and framing](../../../docs/contracts/tools.md#ошибка-инструмента), lines 77–164, 181, 391–397; [repeat and uncertain outcome](../../../docs/contracts/conventions.md#операции-агента), lines 395–405, 422–424; [diagnostic boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36.
- Code inputs: `host/storage/store-error.ts` and `host/storage/store-write-errors.ts` for known typed failures; existing cursor at `host/library/events/index.ts` is a distinct stream protocol, not the answer store.

## Expected changes and tests

- `host/library/tools/course-tool-answer.ts`, `host/library/tools/course-answer-cursor.ts` and `host/library/tools/course-tool-error.ts` own reply projection, exact same-snapshot continuation and tool-only error text. `tests/host/library/course-tool-answer.test.ts`: typed snapshots/errors, two independent conversation identities, controlled time and marker collisions. Change the corresponding answer, cursor or error owner when a check fails.
- Estimate: 20–26 KB of documents, 3–5 code inputs; 270–325 lines across about 4 files. Native size evidence is measurement of our actual definitions and framed output during later acceptance, not a general capacity benchmark.

## Acceptance criteria

- [x] Return `{ answer, text, nextCursor }`; `render` returns only `text`. Start with the plugin's own outcome/next-step line. Frame JSON data with an independent non-colliding eight-hex marker, including instruction-like text and a fabricated end marker in the fixture. The complete rendered result stays within 40,000 characters.
- [x] Lists page by the contracted offset and honest continuation; long details split by semantic boundary or, as needed, characters. Reassemble a fixture across `more` without rereading an edited course; deny unknown, expired and foreign-conversation cursors with `entity-not-found` for `answer-page`. The one-hour snapshot is memory-only and never authorizes or repeats a write.
- [x] Coded errors are one line, contain the next useful step and sanitized details, respect the 4,000-character ceiling and never show credentials, server paths, raw records or private grading data. Unknown durable outcomes say to read first; `write-failed` does not mean rollback.

## Comments

- 2026-12-26 — Group 1 review verified sanitized errors and bounded replies. Accepted implementation `c50ae59565a53491e0f6737be7bafadfff9ce105` with corrections in `d034e345ab508e926d028720011831f68e7fb80c`: an oversized applied discard keeps the archive failures in the existing same-conversation snapshot continuation. Reading the report never reads a deleted course or replays the write. Final group checks are recorded in the [map](../map.md#group-1-outcome).

Plan only; no implementation started.

2026-12-26 — Implementer self-check (T2 at the answer/error adapter boundary; no runtime tool registration in this ticket).

| Rule | Code under `host/library/tools/` | Regression in `course-tool-answer.test.ts` |
| --- | --- | --- |
| Spec D2/T2, Task 125/153, Tools 143–164/181, MAT-23/TEACH-38: return the canonical fields, render text alone, authored first line, JSON data even for a forged end marker and embedded line breaks | `course-tool-answer.ts`: `outcome`, `jsonLine`, `frame`, `#result`, `renderCourseToolAnswer` | `frames instruction-like course text as data with a non-colliding marker` |
| Task 117, Tools 125–133: complete frame <=40,000 characters; retain item order and actual offset; past end empty; do not imply absence while `hasMore` is true; resume a single oversized item before advancing its offset | `course-tool-answer.ts`: `listPage`, `list`, `frame` | `shortens a list without losing an item or claiming the search is complete`; `continues a single oversized list item without breaking its text` |
| Spec D2/T2, Task 125/153, Tools 127–128/134/163/391–397: semantic sections first, character fallback, fresh frame per fragment; `more` uses the captured authorized JSON, not an updated course | `course-tool-answer.ts`: `splitAnswer`, `fragmentEnd`, `#split`, `#fragment`; `course-answer-cursor.ts`: `save` | `continues a bounded read from the same authorized snapshot without rereading` |
| Spec D2/T2, Tools 128: one hour from the original capture, not refreshed by replay; unknown, expired, foreign and disposed pages yield `entity-not-found/answer-page`, with read-only recovery | `course-answer-cursor.ts`: `read`, `dispose`; `course-tool-answer.ts`: `more`; `course-tool-error.ts`: `courseError` | `denies foreign, expired, unknown and disposed answer pages` |
| Tools 129, Conventions 395–405/422–424: summarize an oversized write and direct a separate read; no write continuation or replay authority; no consent inferred from unanswered or stale questions | `course-tool-answer.ts`: `write`, `DISCARD_OUTCOME`; `course-tool-error.ts`: `durability` | `gives a read-only follow-up when an acknowledged write result would not fit`; `describes deletion outcomes without substituting consent or issuing a write continuation`; `distinguishes known rejection and unknown durability without claiming rollback` |
| Task 123, Tools 77–98, Integrations 31–36: code/problem/next/JSON in one line within 4,000 characters; retain safe paths and omission count, never expose original storage messages, raw records, grading data, paths or credentials | `course-tool-error.ts`: `describe`, `boundedIssues`, `courseError` | `projects field diagnostics as one bounded line without exposing supplied values`; `gives task-specific next steps with only allowlisted details` |
| Tools 96–115, Conventions 395–405/422–424: safe specific next steps; newer storage asks for upgrade; unknown writes read first; `write-failed` preserves earlier acknowledgements | `course-tool-error.ts`: `contentNext`, `courseError`, `durability` | `gives task-specific next steps with only allowlisted details`; `gives distinct recovery for absence, damaged content, a changed icon, and unavailable learner`; `distinguishes known rejection and unknown durability without claiming rollback` |

The paired red/green outputs and complete aggregate stdout, stderr, status and checked head are under `.local/task-runs/dsh-learn-roadmap-13/02/`. Native `HarnessError` construction, registration and their measurement belong to the native-delivery ticket; the existing RPC cursor/errors are untouched.

2026-12-26 UTC — Group 1 review corrections. The earlier no-write-continuation rule still applies to executing writes; the exception below is a read of an already authorized report, not a resumption of a write.

| Rule | Code | Regression in `course-tool-answer.test.ts` |
| --- | --- | --- |
| D2, Tools 77–98, Integrations 31–36: allow only actual course wire paths even in independently supplied error details; redact unknown segments to a container placeholder and keep known reports within the original cap | `course-tool-error.ts`: `safeIssues`, `boundedIssues`; request owner supplies the same path allowlist | `allows only course wire paths in independently supplied error details`; `projects field diagnostics as one bounded line without exposing supplied values` |
| D6 and COURSE-97: after acknowledged deletion report each selected archive failure and its reason; a normal post-delete read cannot reconstruct these details. Tools 125–129: short applied outcome and bounded frames for the retained report in `learn_course_read:more`, scoped to the same conversation and existing lifetime, without a new variant or a write replay | `course-tool-answer.ts`: `discard`, existing `splitAnswer`, `more` and `CourseAnswerSnapshots` | `reports all selected archive failures after deletion through bounded same-chat reads`; existing course/list snapshot and denial controls; `describes unapplied deletion outcomes without substituting consent` |

The composed adapter calls `answers.discard(conversation, answer)` with the already selected workflow result. `answers.write` retains the ordinary update/link behavior.
