# 38: Wire both last-place ports in the built Host

**What to build:** Complete [11](11-wire-and-verify-packed-store.md) by wiring the concrete last-place repository and guarded write scope in the existing native composition. Keep the approved storage boundaries and prove the exact runtime table set and course write fence.

**Blocked by:** Dot's direct approval of this split and verified integration of the startup and acceptance-guide slice `552e0e70aeb0f81d8386ea6db5fc7f280d37a186`. Ticket 11 stays open through group review.

**Group:** 12, approved remaining slice of 11; one group review after both slices.

**Status:** resolved

**Budget:** The first slice changes 223 lines in five files. The saved, uncommitted remainder changes 285 lines in six files; the combined diff changes 436 lines in eight files. Remeasure after adding branch evidence. Keep the caps of 300 changed lines, six files, 10 full code reads, 40 KiB of unique substantive document excerpts and 69 physical lines per production file. A third slice is not yet justified.

## Inputs and paths

- [11](11-wire-and-verify-packed-store.md#acceptance-criteria), lines 24–29; [spec](../spec.md#testing-decisions), lines 64–70 and 85–105; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 64–68. Start with the saved diff, coverage line locations and exact source ranges before opening more material.
- Expected changes: `packages/learn/src/host/index.ts`, `packages/learn/src/host/authoring/index.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/reading/storage/course-inventory.ts`, `packages/learn/src/host/storage/private-store.ts` and `tests/integration/host-service.test.ts`. Prefer targeted tests in the existing test file.

## Acceptance criteria

- [x] Inject both concrete ports through the existing feature boundary. The built Host uses the actual nine private tables and supports read and acknowledged write through the real last-place service. Preserve lock, readiness, generation and unload behavior. No public service, endpoint, dependency, driver or framework.
- [x] Prove that newer or unknown-owner records fence writes without harming compatible reads or an unrelated healthy course. Keep `store_state` as the generation fence and `set_aside_records` as separate preservation storage, not course snapshots.
- [x] Retain the built-Host proof and cover the source inventory branches: valid course and step ownership, all inventory outcomes and safe startup diagnostics with and without a reportable key. Frozen install, full `check`, package, diff and message lint must pass without lowering thresholds. Keep all original failure and rerun logs. No stand, product check or PR before final review and Dot's verification.

## Comments

- The first slice passed 487 regular and 31 offline tests, with 320/320 branches. The remainder passed 12 built-Host tests and 488 regular tests, but `check` failed at 320/334 branches and did not reach offline tests. All 14 uncovered branches are in `course-inventory.ts`; package, frozen install, diff and message lint passed. No implementation from either slice has been integrated.
- **Decided by Dot:** Approved this split at `df3fc1e37428218ba83db09517712bb34a1353e9`. Final slice `b521bc2c704a03634dbb845da058a55d4d0664c6` measured 294 lines in six files and passed 488 regular and 31 offline tests, all 12 built-Host tests and 334/334 branches. Integrated at `636140b13fd04139f49d5f6bf455b979597bf797`. The original reviewers cleared the diagnostic and ownership corrections in [39](39-bound-storage-startup-diagnostics.md) through [41](41-compose-owned-course-inventory.md); no coverage or import rule changed.
