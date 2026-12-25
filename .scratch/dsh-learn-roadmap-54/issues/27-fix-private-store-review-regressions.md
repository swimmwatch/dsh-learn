# 27: Fix the three Group 2 private-store review regressions

**What to build:** Preserve profile isolation, consume reliable freshness only once per held lock, and report route loss separately from failed opening or Host shutdown.

**Blocked by:** The integrated 07 code at `87ad55e1dd3ac1029ec040c55805e7d014c49ec5`. No dependency on closing 07 first. This ticket gates completion of 07 and Group 2.

**Group:** 2, residual review correction; not a new group or full review.

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** Four expected files, maximum six files, 300 changed lines, 10 full code reads and 40 KB documented inputs. Measure only the correction diff against the integrated base; do not remove useful tests to fit the combined original and correction.

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 34–35, 38 and 68–72; [original ticket](07-compose-private-store.md#acceptance-criteria), lines 22–29; [native storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79; [generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–62.
- [Profile path and freshness](../../../packages/learn/src/host/storage/profile-store-lock.ts#L20-L48), lines 20–48; [native gate and observer](../../../packages/learn/src/host/index.ts#L20-L63), lines 20–63; [readiness](../../../packages/learn/src/host/storage/store-readiness.ts#L12-L25), lines 12–25; [Cordis integration seam](../../../tests/integration/host-service.test.ts#L71-L101), lines 71–101. These references describe the failing base, not an already accepted correction.

## Expected changes

`packages/learn/src/host/storage/profile-store-lock.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/storage/store-readiness.ts`, `tests/integration/host-service.test.ts`. Reuse the existing controlled Cordis consumer. No SQLite dependency, row or database open, stand, public operations, later group or changed coverage floor.

## Acceptance criteria

- [x] With two launcher profile names and an in-home symlink from one profile to the other, the aliased profile fails closed as `not-open` before creating a private store or acquiring a second lock. Ordinary distinct profile paths, including spaces/Cyrillic, and outside-home rejection still pass.
- [x] In a controlled consumer, reactivation without releasing the lock cannot repeat `fresh: true`; only the first pre-open attempt may consume valid freshness. Stale or released gate evidence is false. No assumption about SQLite contents is introduced.
- [x] A live, ready Host whose private route is removed reports `route-missing` and can become ready again on restore. Genuine gate/open failure or shutdown remains `not-open`, and the four-second wait and five-second call-triggered retry stay separate.
- [x] Save red/green regression output and pass full `check`, package check, diff and full message lint. The same reviewers check only these findings and the corresponding changed lines once; close 07 and 27 only after that verification.

## Comments

- 2026-12-25 UTC — The correction executor reported three focused regressions red on the integrated base and green after correction. The local candidate `cc18d42335709538c01e28696c2c152052619245` changed 163 lines in five files, including the readiness unit test; full checks passed locally. The initial reading budget was exceeded, so independent verification with bounded inputs is required before integration.
- 2026-12-25 UTC — Dot directly read the revised map and tickets 07 and 27 at `074a3f414b974acaf0f66a66c19bdea611c787b6` and approved measuring the correction separately. No cap or acceptance waiver.
- 2026-12-25 UTC — Standards targeted recheck cleared its findings. Spec targeted recheck cleared the original findings and reproduced a remaining shutdown/drain case. Follow-up `7a0349558847f3d5e39c4d683d31bead36ba5c25` fixed the case: while the consumer still drains, the hidden gate returns false, readiness reports `not-open`, and the lock remains held. Route-only removal still returns `route-missing` and recovers after restoration. The merger verified the exact regression before integration; no second full or targeted review round.
- 2026-12-25 UTC — Integrated `25d26d47e401a682e2f6cb940792110dcc45f9b3`; final correction is 190 changed lines in five files. Integrated `check` passed 249 regular and 31 offline tests; package, diff and full non-merge message checks passed. No open critical or major findings. No SQLite activation, stand or Group 3 work.
