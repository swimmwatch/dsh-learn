# 25: Use the injected Learn service for authored publication and durable readback

**What to build:** Expose the narrow authored use through the existing `ctx.dshLearn` service in process only, delegating to the ready, lock-owned store composed in 20. Add only the readback necessary for the fixture to validate the stable course and authoritative version, plan, prepared pointers and complete text on repeated startup. The fixture, its identity values and all sample data stay in 14.

**Blocked by:** Verified passing [24](24-publish-authored-compositions-together.md) with [23](23-establish-internal-course-draft.md) in ancestry, [20](20-wire-native-course-publication.md) (resolved), and Dot's direct read of this plan. [14](14-seed-disposable-course.md) requires actual passing 25, not a stub or fixture bypass.

**Status:** ready-for-agent

**Inputs:** [Spec D1/D3/D7](../spec.md#implementation-decisions), lines 34, 36, 40; [Task sample](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 35–38; [feature boundaries](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [Learn registration and composition](../../../packages/learn/src/host/index.ts), lines 14–44, 48–63; [ready store publication](../../../packages/learn/src/host/storage/private-store.ts), lines 48–67; [readiness](../../../packages/learn/src/host/storage/store-readiness.ts), lines 35–51; [Reading's current internal entry](../../../packages/learn/src/host/reading/index.ts), lines 25–37; [full text read](../../../packages/learn/src/host/reading/storage/stored-text.ts), lines 54–66. Read the actual passing 24 entry and small existing Host fixture ranges only; verify installed Cordis injection and visibility if a new API would be needed. No broad repeat of the 14 probe.

**Design:** N/A — no screens, states or snapshots.

**Expected files (forecast):** `H/index.ts` (delegate existing service assembly, ~32 changed lines), `H/internal-learn-service.ts` (typed in-process delegation only, ~48), `H/reading/storage/read-authored-course.ts` (read and validate exact Reading pointers/text, ~60), `H/reading/index.ts` (~6), `H/authoring/storage/read-authored-plan.ts` (owning plan read, ~30), `I/host-service.test.ts` (existing composed native fixture, ~100). About 276 changes across six paths; max 69 physical production lines. Premeasure against passing 24; hard caps 300/six, 40 KB unique substantive excerpts, ten full code reads. No extra production abstraction just to meet the cap.

- [ ] The actual same-process injected service delegates publication and readback to the current ready store under the existing verified profile lock. It cannot reach a stale or closed store or create a second writer. Preserve the existing readiness and shutdown behavior.
- [ ] Native composition test calls through `ctx.dshLearn` and reopens the same temporary SQLite database: exact stable course identity/key and authoritative pointers, full inline/file content and both prepared modules. A damaged or mismatched required row does not look like course absence or authorize a new publication. Leave repeated fixture startup itself to 14.
- [ ] No Remote registration, product/fixture endpoint, generic library or learning operation, configuration/dependency change, packed fixture content, real stand or model. The real 14 consumer will use the same path without access to raw storage.
