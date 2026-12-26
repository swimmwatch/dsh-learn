# 02: Frame and continue tool answers

**What to build:** Return bounded, framed course data the model can continue reading without mixing versions or conversations, and give it safe, actionable error text.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Native result and continuation only; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D2 and T2](../spec.md#d2-strict-requests-bounded-results-and-safe-diagnostics), lines 49–53, 93; [Task answer/failure contract](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 117–127, 151–155.
- [Tool errors, paging and framing](../../../docs/contracts/tools.md#ошибка-инструмента), lines 77–164, 181, 391–397; [repeat and uncertain outcome](../../../docs/contracts/conventions.md#операции-агента), lines 395–405, 422–424; [diagnostic boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36.
- Code inputs: `host/storage/store-error.ts` and `host/storage/store-write-errors.ts` for known typed failures; existing cursor at `host/library/events/index.ts` is a distinct stream protocol, not the answer store.

## Expected changes and tests

- `host/library/tools/course-tool-answer.ts`, `host/library/tools/course-answer-cursor.ts` and `host/library/tools/course-tool-error.ts` own reply projection, exact same-snapshot continuation and tool-only error text. `tests/host/library/course-tool-answer.test.ts`: typed snapshots/errors, two independent conversation identities, controlled time and marker collisions. Change the corresponding answer, cursor or error owner when a check fails.
- Estimate: 20–26 KB of documents, 3–5 code inputs; 270–325 lines across about 4 files. Native size evidence is measurement of our actual definitions and framed output during later acceptance, not a general capacity benchmark.

## Acceptance criteria

- [ ] Return `{ answer, text, nextCursor }`; `render` returns only `text`. Start with the plugin's own outcome/next-step line. Frame JSON data with an independent non-colliding eight-hex marker, including instruction-like text and a fabricated end marker in the fixture. The complete rendered result stays within 40,000 characters.
- [ ] Lists page by the contracted offset and honest continuation; long details split by semantic boundary or, as needed, characters. Reassemble a fixture across `more` without rereading an edited course; deny unknown, expired and foreign-conversation cursors with `entity-not-found` for `answer-page`. The one-hour snapshot is memory-only and never authorizes or repeats a write.
- [ ] Coded errors are one line, contain the next useful step and sanitized details, respect the 4,000-character ceiling and never show credentials, server paths, raw records or private grading data. Unknown durable outcomes say to read first; `write-failed` does not mean rollback.

## Comments

Plan only; no implementation started.
