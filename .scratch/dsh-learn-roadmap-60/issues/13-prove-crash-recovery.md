# 13: Kill a real writer and prove restart does not duplicate a change

**What to build:** Prove our publication visibility across an owned process stop before the deciding write and after its ACK. Reuse the passing checkpoint fixture and established recovery tests. This is application evidence, not an OS, SQLite or live stand test.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md).

**Status:** resolved

**Kind:** Offline evidence only, D3–D6/T2 (adaptations 21/22).

**Inputs:** [Spec T2 and T5](../spec.md#testing-decisions), lines 49, 52–54; [Task acceptance/testing](../../dsh-learn-roadmap/issues/60-write-and-recover.md#acceptance-criteria), lines 122–137; [startup contract](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [existing real process fixture](../../../tests/integration/profile-lock.test.ts), lines 52–80; [three-OS CI](../../../.github/workflows/check.yml), lines 15–33. Read only the 09/10 fixture-facing entry points.

**Design:** N/A — no screen, state ID or snapshot.

**Actual local evidence:** `567f195e74508aa4a69459a78a9429f5fe8ae27b` includes `F/storage/{course-crash-profile,course-writer-child}.ts` and `I/course-publication-crash.test.ts`; no production hooks or endpoint.

- [x] Reuse the actual stop before the deciding write and after its ACK: wait for child exit and compare the old/new complete view after reopen. Product sources implicated on failure are `H/authoring/storage/commit-authored-course.ts` and `H/authoring/storage/authored-course-authority.ts`. Do not add more process-kill cases.
- [x] Reuse [startup order/cancellation](../../../tests/integration/startup-recovery.test.ts), [record retention and reopen](../../../tests/integration/recover-course-changes.test.ts), [number reuse and reservation](../../../tests/integration/course-metadata-publication.test.ts) and [candidate cleanup](../../../tests/integration/course-file-references.test.ts). These test our sequencing, retention and next-write behavior without another end-to-end crash matrix. A new substituted case is justified only by an uncovered project-code defect or contract gap; no new cleanup-kill or repeated-reopen scenario.
- [x] Keep required offline checks and CI. Report platform results actually observed; no power-loss or live DSH claim.

## Decided by Dot

- 2026-12-26 12:42 MSK — Two application crash checkpoints suffice. This replaces separate proof at every OS/SQLite checkpoint, including a new cleanup-stop trial, with the retained application evidence and existing recovery/next-write tests. Do not split off another ticket because of size or rerun already proven scenarios separately from the required full gate.
- Retained commit passed eight actual stops on Linux x86_64, including pre-decision and post-ACK; 8/8 focused, 593 node/client + 31 offline, 751/751 branches, exit 0. No macOS/Windows/CI or power-failure claim from that local run. The previously recorded read overage (48,965 substantive bytes against the then-applicable limit) remains historical; not waived retroactively. No new implementation is required for 13 under this decision; tracker resolution follows the shared review.

## Comments

- 2026-12-26 (UTC) — Resolved with exact `567f195e74508aa4a69459a78a9429f5fe8ae27b` and its saved Linux-only evidence above. The two approved checkpoints suffice with existing recovery tests. Integrated `458ff3eb41dbae26fd1262db3bce3d468a1baff8` only adapts the crash fixture's input shape to `preparedModules`; no scenario or assertion changed. Earlier focused red and lint failures remain separate from the passing reruns. No new stops at close. See the [Group 7 outcome](../map.md#group-7-outcome).

Step 7 CI correction — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| T2/T5, COURSE-44 and COURSE-89–90: stop after file finalization and reopen the complete former view; no added kill case | [Writer fixture](../../../tests/fixtures/storage/course-writer-child.ts) matches the canonical destination directory after the real link returns. Product code is unchanged. | [Crash recovery](../../../tests/integration/course-publication-crash.test.ts): `recovers the exact course view after stopping at file` passes an aliased home to the existing writer; the raw comparison reproduced the CI failure on Linux. Other checkpoints and assertions are unchanged. |
