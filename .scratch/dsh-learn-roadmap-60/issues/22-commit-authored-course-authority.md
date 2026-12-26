# 22: Acknowledge authored publication with one deciding course row

**What to build:** Within the same existing queue acquisition as [21](21-acknowledge-authoritative-course.md)'s admission and verified preparation, acknowledge the specific authored change row and then one deciding course row. Announce only confirmed publication after scope release. No second queue, release/reentry between phases, externally callable continuation, dummy service, generic writer, rollback, automatic retry, wiring or stand.

**Blocked by:** Passing exact [21](21-acknowledge-authoritative-course.md) implementation with retained [19](19-publish-authoritative-course-content.md) `f91b2d5c4313b76033608073c32595ac2a50c149`, [09](09-publish-course-content.md) `dde41fe205c09188819392c65f77d72da0ee6993` and published plan in its ancestry; Dot's direct approval of this published split. [20](20-wire-native-course-publication.md) waits for passing 22, not just 21.

**Status:** resolved

**Kind:** Native deciding-publication remainder, D1/D3/D4/T1–T2 (COURSE-89–94; adaptations 21/22).

**Inputs:** [Spec D1/D3/D4](../spec.md#implementation-decisions), lines 34, 36–37; [publication order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 147–157, 166–177; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 169–172, 195–215; [native acknowledgement scope](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68. Code: [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–66; [existing change parser](../../../packages/learn/src/host/authoring/storage/course-change-record.ts), lines 29–69; [typed native change example](../../../packages/learn/src/host/authoring/storage/course-rename-records.ts), lines 6–39; [authority variants](../../../packages/learn/src/host/library/storage/course-fields.ts), lines 37–51. At passing 21, read only its scope handoff and actual continuing test fixture ranges; baseline `I/course-metadata-publication.test.ts:30–103,255–372` at retained `f91b2d5c4313b76033608073c32595ac2a50c149`. Do not re-read the full prep material; measure any additional unique excerpts before retrieving them.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files (preflight forecast, not an actual diff):** `H/authoring/storage/commit-authored-course.ts` (specific change and course intent mappings plus ordered ACK, about 62 changed lines), `H/authoring/service/publish-course-content.ts` (same-scope handoff and confirmed-only announcement, about 14), `I/course-metadata-publication.test.ts` (native authority visibility and reopen, about 97). About **173 changed lines across three paths**, max 69 physical production lines. Hard limits 300/6, 40 KB unique substantive bytes and 10 full code reads. Re-estimate against actual passing 21 before editing, including physical lines of the service being extended; stop before a true excess.

- [x] Reuse 21's admitted, verified dependencies in that same course scope. Native change-row ACK precedes exactly one native deciding-course ACK. Before it, an initial publication is absent and an update leaves the exact previous complete view; after it, the full new view is authoritative. Announce only confirmed success after release.
- [x] Respect cancellation before any undispatched write and await the native result once the deciding write is dispatched. If a durable result is unknown, do not report success, retry automatically or roll back earlier ACKs. Keep fault/crash matrices in 11/13 and reuse 21's distinct admission/cancellation evidence.
- [x] Prove both before/after ACK windows and fresh reopen in temporary native SQLite, with exact plan/composition/full content and retained prior versions/history and unrelated rows. Existing 09/19 reservation and staging checks are not repeated. Run full offline checks and hand verified exact commit to 20; group review is shared.

## Comments

- 2026-12-26 (UTC) — `111ccfee91b5949e292fefdef7dbbdb93dadcb1c` landed with 297 changed lines in five files: 5/5 focused, 571 node/client + 31 offline and 713/713 branches, exit 0. Native SQLite verifies the deciding ACK and reopen. Final composition announces only confirmed success after release via an internal event; a reentrant observer reads the fresh basis and an observer failure cannot change the confirmed result. See [Group 5 outcome](../map.md#group-5-outcome).
