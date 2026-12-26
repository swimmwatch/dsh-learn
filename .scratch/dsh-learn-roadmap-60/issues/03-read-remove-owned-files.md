# 03: Read and remove only owned course files

**What to build:** Use the same verified owned-file boundary for whole reads, checked ranges and physical removal. Surface unusable content instead of returning partial or foreign bytes. Policy for selecting automatic leftovers is not here.

**Blocked by:** [01](01-stage-owned-files.md).

**Status:** resolved

**Kind:** Implementation, D2/T3 (COURSE-38, 45, 46, 87).

**Inputs:** [Spec D2 and T3](../spec.md#implementation-decisions), lines 35, 50; [file metadata](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602; [Task contract](../../dsh-learn-roadmap/issues/60-write-and-recover.md#contract), lines 100–114. Code: [metadata parser](../../../packages/learn/src/host/reading/storage/course-file-record.ts), lines 18–40 and 43–53; 01's owned-path and final identity contracts (read only their declarations and entry points).

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/read-course-file.ts`, `H/storage/remove-course-file.ts`, `I/course-file-access.test.ts`, this record. Estimate: 4 files, 230–275 changed lines, up to 6 full code reads.

- [x] Read the complete owned contents and exact requested range; check byte size before serving a range. A missing, unreadable or wrong-size file returns typed `content-unavailable` with entity/id and the applicable reason, without returning partial bytes.
- [x] Refuse traversal and escaping links, aliases outside the owned directory and mismatched course/profile for reads **and** removals. Fixtures use spaces, Cyrillic and Windows separator cases; outside sentinels remain untouched.
- [x] Successful removal is confined to the verified owned file, not its source or directory. The caller must provide current eligibility; this primitive never decides whether a file is a leftover.

## Comments

- 2026-12-26 — Original `3a25c6eb52d5c359bf340fe7a7f1adaaa80dc86a`: 6 code/test files, 300 changed lines (+294/−6), versus 4 forecast files including this record and 230–275 lines. The slice reached, but did not exceed, the 300-line/6-file ceiling. It reused the native fixture. Write set: `H/storage/{owned-course-path,read-course-file,remove-course-file,store-error,verified-course-file}.ts`, `I/host-service.test.ts` (path abbreviations from the [map](../map.md#boundaries-and-budgets)).
  - Whole read, range and removal regressions each failed first (exit 1), then passed; final focused 7/7. Early aggregate runs failed type checking (exit 2) and lint (exit 1); fixed reruns passed, with 533 node/client + 31 offline tests and 441/441 branches on the final run. Frozen install, diff and full-message lint passed.
- 2026-12-26 — Profile-binding correction `1b55060cd729de80940fe3c8b4a438b9d2bb8e6b`: 6 files, 151 changed lines (+124/−27); `H/storage/{course-file-placement,stage-course-file,verified-course-file,read-course-file,remove-course-file}.ts`, `I/host-service.test.ts`. With the same IDs, paths and bytes in two locked profiles, whole/range reads and removal failed the new regression before the fix (exit 1); after the fix the foreign file was not opened or removed, both sentinels remained intact and own-profile operations worked (39/39 focused native cases). The profile proof is not persisted.
- 2026-12-26 — Shared-format correction `c1c8e66686810a5ba27e45995820b608fe51283d`: 5 files, 35 changed lines (+18/−17); `H/storage/{record-formats,read-course-file,staged-course-bytes,store-error,verified-course-file}.ts`. Both corrections fit the per-slice 300-line/6-file ceiling. Standards verified the common checksum format and narrow file-error reasons; Standards and Spec closed the original findings on `677f770f2a2ae37cd9780e7d7b17db144bea744d`. See the [Group 2 outcome](../map.md#group-2-outcome) for the aggregate and final integration checks.
