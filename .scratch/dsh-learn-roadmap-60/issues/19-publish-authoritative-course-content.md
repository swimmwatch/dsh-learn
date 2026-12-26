# 19: Publish complete authored content with one deciding acknowledgement

**What to build:** On the existing per-course queue, publish the minimal complete internally authored course and a later change through the guarded native writer. Reuse 09's owned file and step-content work; after verified bytes and metadata, acknowledge dependent plan, composition and content records, the change row, and finally the deciding course row. Verify authority and history in real temporary SQLite. Internal composition is 20; no second queue, broader write port, rollback, transport, fixture or stand.

**Blocked by:** [05](05-round-trip-stored-text.md), [07](07-queue-and-publish-course-change.md) and [18](18-adapt-native-course-publication.md) (resolved), exact passing [09](09-publish-course-content.md) candidate `dde41fe205c09188819392c65f77d72da0ee6993` (not 09's resolution), and Dot's direct read of the published split. Retain both the candidate and the published planning history.

**Status:** ready-for-agent

**Kind:** Native publication completion, D1–D4/T1–T2 (COURSE-44, 82, 89–94; adaptations 21/22).

**Inputs:** [Spec D1–D4](../spec.md#implementation-decisions), lines 34–37; [publication order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–157, 166–177; [version keys](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172, 195–215. Code: candidate `dde41fe205c09188819392c65f77d72da0ee6993`, `H/reading/storage/authored-step-content.ts:18–46` and `authored-step-record.ts:5–42`; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 35–64; [native rename path](../../../packages/learn/src/host/authoring/storage/course-publication.ts), lines 19–64. Inspect only relevant plan/composition parser fields and queue/recovery entry points if needed; measure any additional unique excerpts before retrieving them.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files (forecast):** `H/authoring/service/publish-course-content.ts` (existing queue consumer, up to 50 changed lines), `H/authoring/storage/authored-course-publication.ts` (native reads/writes, up to 58), `H/authoring/storage/authored-course-records.ts` (typed row mapping, up to 65), `H/authoring/index.ts` (feature entry, up to 8), `I/course-content-publication.test.ts` (up to 115). Five code/test paths, up to 296 changed lines, max 69 physical lines per production file. No residual implementation diff has been measured. Use the hard 40 KB unique substantive document, ten full code reads, 300-line and six-file gates; split by actual behavior before exceeding a limit.

- [ ] Initial publication is invisible before the deciding ACK; an update exposes only the prior complete view until that ACK. Acknowledge complete owned bytes/metadata before dependent rows, then the change row and one deciding row. After ACK/reopen, read the exact new plan, composition and full text; preserve the prior published versions and unrelated records. Do not claim cross-record rollback.
- [ ] Allocate plan, composition and content versions from occupied keys including hidden/unreadable reservations. Refuse required damaged or newer records with D4 outcomes, refuse unsafe recovery eligibility or unresolved higher changes, and never publish a reference to an incomplete or unowned file. Reuse 09's existing file checks in the same scope without nesting another per-course queue acquisition.
- [ ] Prove first and later publication and refusal through temporary native SQLite, including before/after deciding visibility and a fresh reopen. Keep fault/crash matrices in 11/13; leave internal Learn startup wiring to 20.
