# 13: Kill a real writer and prove restart does not duplicate a change

**What to build:** Add the offline, owned process-termination matrix at real durable boundaries. Use one bounded child fixture and the existing process-test pattern. This is measured crash evidence, not an exception-only replay or a live stand test.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md).

**Status:** ready-for-agent

**Kind:** Offline evidence only, D3–D6/T2 (adaptations 21/22).

**Inputs:** [Spec T2 and T5](../spec.md#testing-decisions), lines 49, 52–54; [Task acceptance/testing](../../dsh-learn-roadmap/issues/60-write-and-recover.md#acceptance-criteria), lines 122–137; [startup contract](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [existing real process fixture](../../../tests/integration/profile-lock.test.ts), lines 52–80; [three-OS CI](../../../.github/workflows/check.yml), lines 15–33. Read only the 09/10 fixture-facing entry points.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `F/storage/course-writer-child.ts`, `I/course-publication-crash.test.ts`, this record. Estimate: 3 files, 225–290 changed lines, up to 8 full code reads. Reuse 09's real fixture and typed record setup where possible; split matrix evidence rather than adding production kill hooks.

- [ ] Synchronize through the test fixture, kill the owned writer after a finalized file before metadata, after metadata and each dependent/change record, at the deciding-write boundary, after acknowledgement, and during cleanup. Wait for actual child exit before reopen; do not simulate these boundaries by merely throwing.
- [ ] Before the deciding record require the previous complete view; at the boundary allow only old or new, never mixed; after acknowledgement require the exact new view. Evidence must distinguish the boundary actually reached from an uncontrolled timing race.
- [ ] After safe recovery, verify absence of proven orphan files and out-of-force change rows, retention of hidden version keys and published files, then another change and repeated reopen. The next valid change may reuse the cleared change number only once; it never reuses a reserved version or reapplies the interrupted change.
- [ ] Run through the portable offline matrix where supported and report actual per-OS results. No power-failure or Linux packed DSH claim; no duplicate SQLite fault-injection cases from 11.
