# 25: Use the injected Learn service for authored publication and durable readback

**What to build:** Expose the narrow authored use through the existing `ctx.dshLearn` service in process only, delegating to the ready, lock-owned store composed in 20. Add only the readback necessary for the fixture to validate the stable course and authoritative version, plan, prepared pointers and complete text on repeated startup. The fixture, its identity values and all sample data stay in 14.

**Blocked by:** Verified passing [24](24-publish-authored-compositions-together.md) with [23](23-establish-internal-course-draft.md) in ancestry, [20](20-wire-native-course-publication.md) (resolved), and Dot's direct read of this plan. [14](14-seed-disposable-course.md) requires actual passing 25, not a stub or fixture bypass.

**Status:** resolved

**Inputs:** [Spec D1/D3/D7](../spec.md#implementation-decisions), lines 34, 36, 40; [Task sample](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 35–38; [feature boundaries](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24. Code: [Learn registration and composition](../../../packages/learn/src/host/index.ts), lines 14–44, 48–63; [ready store publication](../../../packages/learn/src/host/storage/private-store.ts), lines 48–67; [readiness](../../../packages/learn/src/host/storage/store-readiness.ts), lines 35–51; [Reading's current internal entry](../../../packages/learn/src/host/reading/index.ts), lines 25–37; [full text read](../../../packages/learn/src/host/reading/storage/stored-text.ts), lines 54–66. Read the actual passing 24 entry and small existing Host fixture ranges only; verify installed Cordis injection and visibility if a new API would be needed. No broad repeat of the 14 probe.

**Design:** N/A — no screens, states or snapshots.

**Expected files (guide):** Existing Learn registration/assembly, narrow internal service and feature-owned readback, and the composed fixture test. No second registration, runtime or abstraction just to meet a count. Keep required repository lint and coverage checks.

- [x] The actual same-process injected service delegates publication and readback to the current ready store under the existing verified profile lock. It cannot reach a stale or closed store or create a second writer. Preserve the existing readiness and shutdown behavior.
- [x] One real integration test of the new `ctx.dshLearn` adapter reopens the same temporary SQLite database and checks stable identity, exact authoritative pointers, both prepared modules and full text. A failure points to our Learn delegation or feature readback. Use substitutes for damaged/mismatched rows and readiness refusals as needed; do not test Cordis or SQLite itself. Leave repeated fixture startup to 14.
- [x] No Remote registration, product/fixture endpoint, generic library or learning operation, configuration/dependency change, packed fixture content, real stand or model. The real 14 consumer will use the same path without access to raw storage.

**Decided by Dot:** 2026-12-26 12:42 MSK — retain one composed application test for the new connection; use the [standing test rule](../map.md#decided-by-dot-test-scope) for all other cases. Existing verified locking/lifetime tests are not repeated.

## Comments

- 2026-12-26 (UTC) — Resolved with exact `40a918dd0d59a303b1ff0103cd22fa7da3981734`. The real injected service refuses a closed store and reads the stable identity, exact pointers and both complete texts after reopening the same temporary database. Focused 24/24; full 607 node/client + 31 offline, 807/807 branches, exit 0. Earlier cleanup and missing-method test failures and intermediate type, lint and format failures are separate from the final pass. The optional Reading key duplication is deferred; no live run. See the [Group 7 outcome](../map.md#group-7-outcome).
