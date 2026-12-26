# 09: Publish complete course content through the internal service

**What to build:** Extend the queued change to a real course containing file-backed text, plan/composition/content records and an authoritative course view. Wire that operation into the existing Learn service through native composition, using named typed repositories and the current lock; the disposable fixture will be its first stand consumer.

**Blocked by:** [05](05-round-trip-stored-text.md), [07](07-queue-and-publish-course-change.md).

**Status:** ready-for-agent

**Kind:** Implementation, D1–D4/T1–T2 (COURSE-44, 82, 89–94; adaptations 21/22).

**Inputs:** [Spec D1–D4](../spec.md#implementation-decisions), lines 34–37; [publication order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–157 and 166–177; [version keys](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172 and 195–215; [Host composition](../../../packages/learn/src/host/index.ts), lines 11–48. Read only the contracts/entry points used in 05 and 07, plus required field declarations for the already validated rows.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/service/change-course.ts`, `H/authoring/storage/course-publication.ts`, `H/authoring/index.ts`, `H/index.ts`, `I/course-content-publication.test.ts`, this record. Estimate: 6 files, 255–295 changed lines, up to 10 full code reads; use known contracts through range reads, not all parsers in full. Split storage mapping at a behavior boundary before editing if the production file cap or total diff will not fit.

- [ ] Create/publish the minimum internally authored course content and then change it: complete files and metadata precede dependent rows, change row and deciding record. A pre-decision read sees only the old complete view (or no course on first publication); a confirmed read sees the exact new content.
- [ ] Reserve version numbers from occupied keys including hidden/unreadable versions; after a valid later change retain published versions and independent records. Reject required damaged/newer inputs according to D4. If a staged file loses ownership or is not complete, no publication refers to it.
- [ ] Exercise the internal service via native Host composition and temporary SQLite. Do not mount Remote methods, UI, stream, confirmation or a public course/sample operation; test failure/crash matrices are 11/13.
