# 06: Run numbered recovery before the first response

**What to build:** Wire actual numbered recovery into the existing lock-gated startup, keeping readable courses available and the unsafe course unwritable if its recovery fails. This is the ordered extension seam for later storage owners, not a second runner.

**Blocked by:** [04](04-preserve-damaged-change.md).

**Status:** ready-for-agent

**Kind:** Implementation, D1/D5/T4 (adaptations 21/22).

**Inputs:** [Spec D1/D5](../spec.md#implementation-decisions), lines 34, 38; [startup order](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [open and drain](../../../packages/learn/src/host/storage/private-store.ts), lines 13–17, 29–67; [Host wiring](../../../packages/learn/src/host/index.ts), lines 19–48; [recovery adaptation](../../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#dsh-learn-adaptation), lines 13–19; 02/04's recovery entry point.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/startup-recovery.ts`, `H/storage/private-store.ts`, `H/index.ts`, `I/startup-recovery.test.ts`, this record. Estimate: 5 files, 240–280 changed lines, up to 8 full code reads.

- [ ] Under the existing lock and after establishing generation, apply the ordered pre-response stages and register the real step 2 feature implementation. Show extension order with typed test ports; no runtime dummy feature operations for slots 1/3/4/5. Provide the step-6 handoff to capture candidates before ready and remove them after, consumed in 10.
- [ ] Native composition does not expose ready results until applicable pre-response recovery finishes. Failure to clear a number leaves that course readable but provides a refusal to subsequent change eligibility; unrelated ready courses still work.
- [ ] Disposal drains or cancels pending startup work before native close and lock release, including a partial startup. Don't change route activation, load ordering or ordinary lock retry semantics.
