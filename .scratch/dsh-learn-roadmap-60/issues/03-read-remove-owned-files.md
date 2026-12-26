# 03: Read and remove only owned course files

**What to build:** Use the same verified owned-file boundary for whole reads, checked ranges and physical removal. Surface unusable content instead of returning partial or foreign bytes. Policy for selecting automatic leftovers is not here.

**Blocked by:** [01](01-stage-owned-files.md).

**Status:** ready-for-agent

**Kind:** Implementation, D2/T3 (COURSE-38, 45, 46, 87).

**Inputs:** [Spec D2 and T3](../spec.md#implementation-decisions), lines 35, 50; [file metadata](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602; [Task contract](../../dsh-learn-roadmap/issues/60-write-and-recover.md#contract), lines 100–114. Code: [metadata parser](../../../packages/learn/src/host/reading/storage/course-file-record.ts), lines 18–40 and 43–53; 01's owned-path and final identity contracts (read only their declarations and entry points).

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/read-course-file.ts`, `H/storage/remove-course-file.ts`, `I/course-file-access.test.ts`, this record. Estimate: 4 files, 230–275 changed lines, up to 6 full code reads.

- [ ] Read the complete owned contents and exact requested range; check byte size before serving a range. A missing, unreadable or wrong-size file returns typed `content-unavailable` with entity/id and the applicable reason, without returning partial bytes.
- [ ] Refuse traversal and escaping links, aliases outside the owned directory and mismatched course/profile for reads **and** removals. Fixtures use spaces, Cyrillic and Windows separator cases; outside sentinels remain untouched.
- [ ] Successful removal is confined to the verified owned file, not its source or directory. The caller must provide current eligibility; this primitive never decides whether a file is a leftover.
