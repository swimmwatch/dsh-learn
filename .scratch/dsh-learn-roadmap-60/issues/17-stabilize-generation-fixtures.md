# 17: Keep live generation fixtures independent of the store writer

**What to build:** Make the existing integration fixtures advance with the independently digest-pinned published generation ledger, while preserving literal legacy-generation scenarios and the negative newer-record cases. No production, schema, generation or deletion change.

**Blocked by:** [02](02-clear-interrupted-change.md) and Dot's direct approval of the [Group 2 split](../map.md#group-2-outcome); both satisfied.

**Status:** resolved

**Kind:** Independent offline test prerequisite to 04, adopted in Group 2.

**Inputs:** [Spec D6](../spec.md#implementation-decisions), line 39; [generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 54–62. Code: [ledger](../../../packages/learn/src/host/storage/generation-history.ts), lines 1–3, 24–35; [digest-pinned gate](../../../tests/tooling/storage-generation.test.ts), lines 59–95; candidate diff only in [live host fixture](../../../tests/integration/host-service.test.ts), baseline lines 24–32, 76–109, 511–525, and [native generation fixture](../../../tests/integration/storage-generation.test.ts), baseline lines 7–17, 42–55, 92–107. Do not repeat the prior broad read or redo the candidate.

**Design:** N/A — no screen, state ID or snapshot.

**Actual write set:** `I/host-service.test.ts` +12/−4; `I/storage-generation.test.ts` +8/−2. Two files, 26 changed lines, zero production changes. Exact candidate `3de5c58aee9fceebbd2f925075cb9efb149803bd` from `4084cf5f8ba3816dc64d8446a35d3cded7da33a8`, adopted after approval and verification.

- [x] Live expected stamp uses the newest entry of `generationHistory`, pinned by independent tooling digests, not the production `storeGeneration` used by the writer. Newer fixtures stay genuinely newer; the separate fixed v1→generation-2 and matching-generation tests still use generation 2 explicitly.
- [x] Current native focused and full checks pass. An isolated future descriptor without the matching ledger must still fail the existing inventory gate; do not change gate code, expected old digests or production behavior in this ticket.
- [x] Verify and adopt this exact passing compatibility patch without recreating it; no deletion scope or preservation capability is enabled by it. At adoption, 04 was still outstanding.

## Comments

- 2026-12-26 — Local candidate: actual focused 38/38 and full `pnpm run check` 526 node/client + 31 offline, exit 0; frozen install and diff/commit lint passed. Isolated future-stamp probe: old tests 8 failed/30 passed, candidate 38/38; future preservation probe: old tests 5 failed/26 passed, candidate 38/38. The first isolated probe build refused linked dependencies; separate frozen install/rebuild passed. These were fixture probes, not a shipped generation or preservation change.
- 2026-12-26 — Separate coordinator probe of the unchanged tooling gate: baseline passed; setting the copied native `set_aside_records` descriptor to v2 without changing the published ledger caused the actual live-inventory assertion to fail (exit 1). Evidence under `.local/task-runs/dsh-learn-roadmap-60/group-2-plan/`; candidate logs in its own worktree's task-run directory. No tracked production file was changed.
- 2026-12-26 — Dot approved adoption of exact commit `3de5c58aee9fceebbd2f925075cb9efb149803bd` in Group 2. Its measured write set above was unchanged: 26 lines (+20/−6) in 2 fixture files, no production changes and no correction. The 38 focused and 526 node/client + 31 offline tests passed (exit 0). Verified that live expectations come from the digest-pinned ledger, not the writer; literal generation-2 and genuinely newer cases remain distinct. The descriptor-only negative probe above verifies inventory independently of 04's shape-only negative probe. This resolves the fixture prerequisite once; it is not evidence that 04 was completed by this patch. See the [Group 2 outcome](../map.md#group-2-outcome) for the review disposition and final integration checks.
