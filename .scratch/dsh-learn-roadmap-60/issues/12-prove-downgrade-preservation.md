# 12: Prove an older build preserves newer course files

**What to build:** Verify the old and new storage inventories against the same temporary database at separate opens. Exercise the real read, mutation/cleanup refusal and deletion-eligibility fence; no deletion operation or confirmation UI in this Task.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md).

**Status:** ready-for-agent

**Kind:** Offline evidence only, D5/D6/T4 (COURSE-103/104; adaptation 21).

**Inputs:** [Spec D5/D6/T4](../spec.md#implementation-decisions), lines 38–39, 51; [generation and deletion](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68; [native generation prior art](../../../tests/integration/storage-generation.test.ts), lines 19–32 and 109–135; [append-only gate](../../../tests/tooling/storage-generation.test.ts), lines 59–82. Read 09/10's composed endpoints and current generation declaration only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `I/course-files-downgrade.test.ts`, `F/storage/course-file-generations.ts`, this record. Estimate: 3 files, 175–245 changed lines, up to 7 full code reads.

- [ ] Use two test builds with genuinely different declared inventories; a file named only by the newer table and its metadata survive older startup, refused change and another start, with no stamp rewrite. Compatible reads still work; no simultaneous second connection.
- [ ] Repeat preservation under damaged or missing generation on an existing store. Observe the actual native pre-mutation refusal (`unknown-generation`, `unknown-ownership` or `insufficient-inventory`, as applicable). Assert native and file state, including the stamp, remain unchanged; no partial mutation or cleanup. Do not stub the refusal or create a request handler.
- [ ] The test distinguishes the downgrade gate from normal reference discovery: 08 already proves a known readable extra table protects a file and 10 proves known-generation cleanup. Don't rerun those matrices here.

## Future consumer handoff

The [native gate](../../../packages/learn/src/host/storage/course-file-references.ts), lines 32–60, refuses unknown generation, inventory or ownership; it does not have a confirmation boundary. The future [roadmap Task 13 deletion consumer](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract) owns `dsh-learn/content-unavailable` **before** asking for confirmation (`record-newer`, with known version if available, or `record-damaged` as specified), with no deciding deletion record and no partial cleanup. See the [deletion contract](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе), lines 64–68. No preservation requirement moves out of 12 and no unconsumed adapter is introduced.
