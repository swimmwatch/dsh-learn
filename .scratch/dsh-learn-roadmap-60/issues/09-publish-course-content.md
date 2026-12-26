# 09: Publish complete course content through the internal service

**What to build:** Extend the queued change to a real course containing file-backed text, plan/composition/content records and an authoritative course view. Wire that operation into the existing Learn service through native composition, using named typed repositories and the current lock; the disposable fixture will be its first stand consumer.

**Blocked by:** [05](05-round-trip-stored-text.md), [07](07-queue-and-publish-course-change.md).

**Status:** resolved

**Kind:** Implementation, D1–D4/T1–T2 (COURSE-44, 82, 89–94; adaptations 21/22).

**Inputs:** [Spec D1–D4](../spec.md#implementation-decisions), lines 34–37; [publication order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–157 and 166–177; [version keys](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172 and 195–215; [Host composition](../../../packages/learn/src/host/index.ts), lines 11–48. Read only the contracts/entry points used in 05 and 07, plus required field declarations for the already validated rows.

**Design:** N/A — no screen, state ID or snapshot.

**Actual local slice:** `H/reading/storage/authored-step-content.ts` (46 physical lines), `authored-step-record.ts` (42), `course-inventory.ts` (61), `step-content-record.ts` (64), and `I/stored-text.test.ts`. Exact candidate `dde41fe205c09188819392c65f77d72da0ee6993`: +265/−4, five files and 269 changed lines. It confirms complete bytes and metadata before `step_contents` in one existing queue, skips occupied version keys including an unreadable key, and refuses lost or substituted file references. It intentionally does not write the deciding course record. [19](19-publish-authoritative-course-content.md) completes native publication and [20](20-wire-native-course-publication.md) composes the actual internal service. The original acceptance stayed open until evidence from the whole group was reviewed.

- [x] Create/publish the minimum internally authored course content and then change it: complete files and metadata precede dependent rows, change row and deciding record. A pre-decision read sees only the old complete view (or no course on first publication); a confirmed read sees the exact new content.
- [x] Reserve version numbers from occupied keys including hidden/unreadable versions; after a valid later change retain published versions and independent records. Reject required damaged/newer inputs according to D4. If a staged file loses ownership or is not complete, no publication refers to it.
- [x] Exercise the internal service via native Host composition and temporary SQLite. Do not mount Remote methods, UI, stream, confirmation or a public course/sample operation; test failure/crash matrices are 11/13.

## Comments

- 2026-12-26 (UTC) — Exact passing local slice retained by Dot. Focused native tests 11/11; `pnpm run check` 569 node/client and 31 offline tests, 638/638 branches, exit 0; frozen install, diff and full-message lint also passed. Initial lint and coverage failures (99.06% and 99.84%) were fixed without altering gates; earlier red tests reproduced the missing adapter and the substituted file identity. Inputs: at most 37,851 substantive bytes, 16,614 procedural and 8,501 skill bytes separately, 0 additional API-document bytes and 10 full source reads. Full sanitized stdout/stderr/exit logs are under `.local/task-runs/dsh-learn-roadmap-60/09-*` in the local ticket worktree. No code is published by the split; see [Group 5 bounded split](../map.md#group-5-bounded-split).
- 2026-12-26 (UTC) — The original slice is ancestral to the final Group 5 tip. The checked criteria reflect the full chain: exact step and owned-file verification, deciding visibility before and after the ACK, retained history on reopen, and the internal composition call. See [Group 5 outcome](../map.md#group-5-outcome) for fresh evidence.

Whole-Task correction A — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D3/D4/D6, Task 60:78,124: metadata alone does not establish a durable reference; retire the owned staging name only after the step referencing it is acknowledged, even when a later write is cancelled | `write-authored-steps.ts`: carry the retirement function with the staged step; invoke it after the acknowledged step, not on cancellation before dispatch | `grouped-authored-publication.test.ts`: `publishes the three-module plan and both text placements with one deciding write` and `cancellation after one step acknowledgement prevents dispatching the next step` (typed writer substitute) |
