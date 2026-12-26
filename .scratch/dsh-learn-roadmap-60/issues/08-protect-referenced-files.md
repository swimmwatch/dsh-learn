# 08: Protect files named by readable records

**What to build:** At the real guarded leftover-removal boundary, discover file identities in any readable table through the native domain inventory, then keep named files and remove only a proven owned unnamed candidate. This is the removal action used by step 6, not a second scanner or a table-name allowlist.

**Blocked by:** [03](03-read-remove-owned-files.md), [06](06-order-startup-recovery.md).

**Status:** ready-for-agent

**Kind:** Implementation, D6/T4 (Q58; COURSE-45, 91, 101, 103; adaptation 21).

**Inputs:** [Spec D6/T4](../spec.md#implementation-decisions), lines 39, 51; [leftovers and references](../../../docs/contracts/entities/persistence.md#что-считается-остатком), lines 244–262; [fence](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 54–68. Code: [native inventory](../../../packages/learn/src/host/storage/native-domain.ts), lines 22–37; [record snapshots](../../../packages/learn/src/host/storage/record-reader.ts), lines 23–48; [cleanup fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 18–42; 03's bounded removal and 06's recovery handoff.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/course-file-references.ts`, `H/storage/generation-fence.ts` if an existing fence outcome needs extending, `H/reading/storage/remove-course-leftover.ts`, `I/course-file-references.test.ts`, this record. Estimate: at most 5 files, 230–280 changed lines, up to 8 full code reads.

- [ ] With an additional readable test table, both direct and nested `StoredText` references preserve the same file and metadata without a scanner source change. Preserved `set_aside_records` and retained published history also protect what they name.
- [ ] Exclude only the candidate's metadata row and rows independently proven to be leftovers. A missing file, or absence of a current course pointer, is not proof; a valid proven unreferenced candidate is removed file-first, then its acknowledged metadata deletion when applicable.
- [ ] Recheck generation, ownership, affected readability and references before removal; ambiguity preserves data. Retain the typed insufficient-inventory/ownership refusal at the underlying eligibility boundary, usable by a later deletion owner before confirmation, with no deletion operation here. Startup capture/races are 10, downgrade builds are 12.
