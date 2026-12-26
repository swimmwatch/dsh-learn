# 06: Run numbered recovery before the first response

**What to build:** Wire actual numbered recovery into the existing lock-gated startup, keeping readable courses available and the unsafe course unwritable if its recovery fails. This is the ordered extension seam for later storage owners, not a second runner.

**Blocked by:** [04](04-preserve-damaged-change.md).

**Status:** resolved

**Kind:** Implementation, D1/D5/T4 (adaptations 21/22).

**Inputs:** [Spec D1/D5](../spec.md#implementation-decisions), lines 34, 38; [startup order](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [open and drain](../../../packages/learn/src/host/storage/private-store.ts), lines 13–17, 29–67; [Host wiring](../../../packages/learn/src/host/index.ts), lines 19–48; [recovery adaptation](../../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#dsh-learn-adaptation), lines 13–19; 02/04's recovery entry point.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/startup-recovery.ts`, `H/storage/private-store.ts`, `H/index.ts`, `I/startup-recovery.test.ts`, this record. Estimate: 5 files, 240–280 changed lines, up to 8 full code reads.

- [x] Under the existing lock and after establishing generation, apply the ordered pre-response stages and register the real step 2 feature implementation. Show extension order with typed test ports; no runtime dummy feature operations for slots 1/3/4/5. Provide the step-6 handoff to capture candidates before ready and remove them after, consumed in 10.
- [x] Native composition does not expose ready results until applicable pre-response recovery finishes. Failure to clear a number leaves that course readable but provides a refusal to subsequent change eligibility; unrelated ready courses still work.
- [x] Disposal drains or cancels pending startup work before native close and lock release, including a partial startup. Don't change route activation, load ordering or ordinary lock retry semantics.

## Comments

- 2026-12-26 — Original `cfcbf7497c74aa3f9cb11f319e92133e6c232a4d`: 299 changed lines in 5 code/test files; 31,672 unique document bytes, 39,466 including skill text. Passed 60/60 focused cases and 544 node/client + 31 offline tests, with 499/499 branches.
- 2026-12-26 — Correction `932db55b91c2f13fb76a9fde3c9d835ea8f34c8d`: 18 changed lines in 3 code/test files, at most 62 physical lines per changed production file; 44/44 focused cases. Library owns the same lazy native enumeration, including unreadable course keys. Host only wires it into step 2; recovery order and the readiness barrier are unchanged.
- 2026-12-26 — The original Standards and Spec reviewers closed their findings on the targeted recheck. See the [Group 3 outcome](../map.md#group-3-outcome) for aggregate and final integration checks.
