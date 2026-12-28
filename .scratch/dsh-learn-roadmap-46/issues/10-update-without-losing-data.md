# 10: Update beside the serving pair and verify the copy

**What to build:** Show the exact update consequences and, only after approval, prepare and verify a separately staged successor while the old version serves. Switch only after proof and preserve the previous version on interruption.

**Blocked by:** 01 (eligible pinned successor), 02 (verified staging), 03 (separate owned process/data directory), 04 and 05 (successor checks), 07 (approved change). Initial-install coordination is not required for this update slice.

**Status:** ready-for-agent

**Inputs:** [Spec D3](../spec.md#L59-L67), [update lifecycle](../spec.md#L82-L87), [D6](../spec.md#L89-L92); [update contract](../../../docs/contracts/creation-materials.md#L2592-L2604); [stop](../../../docs/contracts/creation-materials.md#L2843-L2855); [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md#L7-L11).

**Screen and states:** No screen or board. `ready`/`partially-ready` → `updating` → checked state; stop/error/restart returns to the previous version/state without deleting its data.

**Expected files:** `packages/learn/src/host/materials/service/update-processing.ts`, `packages/learn/src/host/materials/service/processing-update-staging.ts`, `packages/learn/src/host/materials/service/copy-owned-qdrant-points.ts`, `tests/host/materials/update-processing.test.ts`, `tests/host/materials/copy-owned-qdrant-points.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/11/14; `update-processing` and its stop/rollback | Assert which versions and directory serve, point/vector copy, count and trial-search proof, permitted switch and cleanup through controlled adapters and owned staging fixtures. |

## Acceptance criteria

- [ ] No installed source gives `environment-not-ready`; no newer pinned version gives `already-applied`. If a pinned successor exists but its route is unproven, do not offer or use it. Show previous/next versions, download and temporary space for two copies before consent.
- [ ] Stage the verified successor separately; old Qdrant still serves while Learn copies points with vectors to the new owned store, compares counts and verifies a trial search. No direct old-directory reuse, new embeddings or writes to foreign stores.
- [ ] Switch only after the new parts and copied data pass and the result is acknowledged; retire only the owned old version after switch. Unknown durable outcomes require reopen/readback before deciding cleanup.
- [ ] Stop, failure and restart before a confirmed switch keep the earlier data/version and discard only verified unfinished staging. Controlled tests cover count/search disagreement and interruption. Course-index rebuilding and operation effects remain DSL-47.
