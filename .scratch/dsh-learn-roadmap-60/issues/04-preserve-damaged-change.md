# 04: Preserve a damaged interrupted change before clearing its key

**What to build:** Complete numbered recovery for a damaged change that demonstrably never took effect. Preserve its exact raw value with a known course owner and remove the source key only after the preservation write is acknowledged.

**Blocked by:** [02](02-clear-interrupted-change.md); proposed [17](17-stabilize-generation-fixtures.md) and Dot's approval of the [group 2 split](../map.md#group-2-split-awaiting-approval).

**Status:** ready-for-agent

**Kind:** Implementation, D5/T4 (COURSE-91, 101, 103; adaptation 21).

**Inputs:** [Spec D5](../spec.md#implementation-decisions), line 38; [generation](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 54–62; [preservation and translation](../../../docs/contracts/entities/persistence.md#setasiderecord), lines 110–142; [step 2](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью), lines 291–300. Code: [preservation](../../../packages/learn/src/host/storage/set-aside-record.ts), lines 9–26, 40–63; [current recovery](../../../packages/learn/src/host/authoring/storage/recover-course-changes.ts), lines 19–50; [envelope translation](../../../packages/learn/src/host/storage/record-envelope.ts), lines 14–19, 28–40, 55–68; [native descriptor](../../../packages/learn/src/host/storage/native-domain.ts), lines 22–37; [inventory](../../../packages/learn/src/host/storage/generation-history.ts), lines 24–35; [generation gates](../../../tests/tooling/storage-generation.test.ts), lines 59–95. These are the unique substantive starting ranges; inspect only the exact existing test fixtures and guarded native signatures necessary for the focused regressions, not whole documents.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/storage/recover-course-changes.ts`, `H/storage/set-aside-record.ts`, `H/storage/native-domain.ts`, `H/storage/generation-history.ts`, `I/recover-course-changes.test.ts`, `tests/tooling/storage-generation.test.ts`. Forecast: six code/test paths after 17, 195–285 changed lines, up to seven full code reads. No production changes measured yet. If actual changes exceed caps, stop with the useful passing slice and measure the remainder; do not move a required test to the integrator.

- [ ] With current generation and known layout/owner and a readable deciding number, accept only a damaged source at its verified `course_changes` key above that number. Keep the exact original raw JSON, including its envelope, associated with that course. Under startup exclusivity or the same course queue, require the native preservation acknowledgement before issuing only that source delete; the delete must also be acknowledged.
- [ ] A failed or uncertain preservation write issues no delete. After close/reopen with preservation acknowledged and source still present, reuse only readable same-owner, same-table, same-key, exact-raw evidence. A contradictory, unreadable or uncertain copy is not acknowledgement. Test no duplicate preservation on that restart and no overwrite of an existing preserved entry.
- [ ] Unknown generation/layout/ownership, unreadable deciding authority or newer record leaves the source untouched and blocks that course's write. Keep unaffected compatible reads and do not touch already effective rows or unrelated data.
- [ ] The actual newly supported kind appends generation 3 and the strict `set_aside_records` v2 contract while keeping the native domain version unchanged. The existing last-place write permission and v1 preserved values remain supported; translate older kinds for reads only, never rewrite existing preserved rows. Append matching gate evidence without changing published history/digests or adding a general preservation/replacement API.

## Comments

- 2026-12-26 — Original estimate rose to eight code/test paths when the required fixtures and generation gates were accounted for. The locally passing two-file preparation is proposed as [17](17-stabilize-generation-fixtures.md). The first executor reported a document-input overage (72,845 bytes vs 40 KB); continuation uses the narrowed inputs above. 04 is not implemented or resolved.
