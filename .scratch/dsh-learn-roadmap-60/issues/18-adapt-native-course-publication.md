# 18: Publish a queued course rename through the native writer

**What to build:** Connect the existing typed 07 workflow to the actual guarded native writer for one metadata-only course rename, and prove publication, refusal and reopening against temporary SQLite. Do not implement another queue or workflow, native Host composition (09), native error injection (11), transport or framework.

**Blocked by:** [06](06-order-startup-recovery.md) (`resolved`); the exact local queue/service commit `f19beba134b446b36d07e16528a65abdb939cec6` from [07](07-queue-and-publish-course-change.md), not 07's resolution; and Dot's direct read of this published plan. [08](08-protect-referenced-files.md) is independent.

**Status:** resolved

**Kind:** Native completion of 07, D1/D3/D4/T1 (COURSE-49, 89–94; adaptations 21/22). No runtime authority wider than the rename path.

**Inputs:** [Spec D1/D3/D4/T1](../spec.md#implementation-decisions), lines 34, 36–37, 48; [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68; [concurrent changes](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–460; [07 acceptance](07-queue-and-publish-course-change.md), the three acceptance items only. Code: candidate `f19beba134b446b36d07e16528a65abdb939cec6`, `H/authoring/service/course-publication-port.ts:1–28` and `change-course.ts:8–57`; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 35–64; [numbered recovery](../../../packages/learn/src/host/authoring/storage/recover-course-changes.ts), lines 19–69; [startup eligibility](../../../packages/learn/src/host/storage/startup-recovery.ts), lines 1–30; [existing native integration proof](../../../tests/integration/recover-course-changes.test.ts), lines 190–247. Inspect only the relevant course/change parser declarations and native temporary-store seam if more is needed; measure any additional unique excerpts before reading.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/storage/course-publication.ts`, `H/authoring/storage/course-rename-records.ts` (if needed to separate native coordination from rename record construction), `I/course-metadata-publication.test.ts`. Forecast 3 code/test files, 170–245 changed lines, max 69 physical lines per production file, up to 8 full or equivalent code reads; hard limits 300/6, 40 KB unique substantive documents and 10 full reads. The original, uncommitted draft measured 86 adapter + 80 test lines; its focused native check passed before an aggregate TypeScript failure, not proof this slice passes. Use ordinary TypeScript, not parameter properties. Split by actual responsibility, no density tricks; report a measured remainder if over cap.

- [x] Inject the adapter into the existing 07 workflow in a temporary native store. Read the authoritative course and eligibility under the queue, reject stale or ambiguous state, and recheck a known interrupted next number through existing recovery before reuse or refuse. Never overwrite an occupied key or dispatch a deciding write without acknowledged change-row persistence.
- [x] A permitted rename awaits the native deciding-record acknowledgement and produces the expected title/number at actual SQLite reopen. Assert the corresponding change and prior effective history survive, with unrelated data unchanged. A stale/unsafe refusal does not write an effective change; include an interrupted-number case with real persistence rather than duplicating the fake workflow matrix.
- [x] Keep existing queue semantics unchanged: cancellation stops the next undispatched write, late cancellation awaits the deciding ACK and announcement is confirmed-only after release. Reuse 07's focused evidence for scheduling and observers; distinguish the new native integration proof. Run the required full offline checks and use one group review for 07/08/18.

## Comments

- 2026-12-26 (UTC) — Original `09e0cf08dd3c1005b5f07fa69fc4f4358964211c`: 295 changed lines in three code/test files; seven focused tests and full 558 node/client + 31 offline passed, with 563/563 branches. Substantive input was 39,632 document bytes including the broad search output, and nine full code reads.
- 2026-12-26 (UTC) — Resolved. Refuse all out-of-force higher rows, including a higher row across a gap, until numbered recovery permits reuse. Native regressions assert refusal without writes or announcements, no removal under an ambiguous plan key, and the exact deciding row, change history and untouched other course after SQLite reopen. This is native publication proof; [07](07-queue-and-publish-course-change.md) owns the scheduling and cancellation matrix. See [Group 4 outcome](../map.md#group-4-outcome) for review and fresh verification.

Whole-Task correction C — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D4/D5 and Task 60:113: a readable authority with a newer stored step must refuse with `content-unavailable`, `entity: course`, the course ID and `record-newer`, even when startup also refused mutation | `course-publication.ts`: surface the fresh writer's typed newer-record refusal; keep the startup gate and its usual outcome for other startup refusals | `course-metadata-publication.test.ts`: `shares the fresh draft and numbered-recovery fences and reports newer content`; existing higher-number refusal cases keep their original result |
