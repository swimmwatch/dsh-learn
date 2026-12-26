# 12: Prove an older build preserves newer course files

**What to build:** Verify the old and new storage inventories against the same temporary database at separate opens. Exercise the real read, mutation/cleanup refusal and deletion-eligibility fence; no deletion operation or confirmation UI in this Task.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md).

**Status:** resolved

**Kind:** Offline evidence only, D5/D6/T4 (COURSE-103/104; adaptation 21).

**Inputs:** [Spec D5/D6/T4](../spec.md#implementation-decisions), lines 38–39, 51; [generation and deletion](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68; [native generation prior art](../../../tests/integration/storage-generation.test.ts), lines 19–32 and 109–135; [append-only gate](../../../tests/tooling/storage-generation.test.ts), lines 59–82. Read 09/10's composed endpoints and current generation declaration only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `I/course-files-downgrade.test.ts`, `F/storage/course-file-generations.ts`, this record. Estimate: 3 files, 175–245 changed lines, up to 7 full code reads.

- [x] Use two test builds with genuinely different declared inventories; a file named only by the newer table and its metadata survive older startup, refused change and another start, with no stamp rewrite. Compatible reads still work; no simultaneous second connection.
- [x] Repeat preservation under damaged or missing generation on an existing store. Observe the actual native pre-mutation refusal (`unknown-generation`, `unknown-ownership` or `insufficient-inventory`, as applicable). Assert native and file state, including the stamp, remain unchanged; no partial mutation or cleanup. Do not stub the refusal or create a request handler.
- [x] The test distinguishes the downgrade gate from normal reference discovery: 08 already proves a known readable extra table protects a file and 10 proves known-generation cleanup. Don't rerun those matrices here.

## Future consumer handoff

The [native gate](../../../packages/learn/src/host/storage/course-file-references.ts), lines 32–60, refuses unknown generation, inventory or ownership; it does not have a confirmation boundary. The future [roadmap Task 13 deletion consumer](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract) owns `dsh-learn/content-unavailable` **before** asking for confirmation (`record-newer`, with known version if available, or `record-damaged` as specified), with no deciding deletion record and no partial cleanup. See the [deletion contract](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе), lines 64–68. No preservation requirement moves out of 12 and no unconsumed adapter is introduced.

## Comments

- 2026-12-26 (UTC) — Resolved with exact `3a39100c79c9a0c76dbcca4f2ecf3458c84b5b8f` unchanged. The newer, damaged and missing generation cases preserve the file, records, reference and original stamp or absence across sequential opens; compatible reads work, the native writer refuses with `storage-unavailable/not-open` and the cleanup gate reports `unknown-generation`. Focused 20/20 (three new), full 588 node/client + 31 offline, 751/751 branches, exit 0. No confirmation mapping or live run.
- 2026-12-26 (UTC) — The initial premeasure stopped; its recorded read overage is historical and not waived. Earlier fixture-cleanup, formatting and full-check lint failures remain separate from the passing reruns. The original native downgrade cases were retained, not rewritten for review. See the [Group 7 outcome](../map.md#group-7-outcome).
