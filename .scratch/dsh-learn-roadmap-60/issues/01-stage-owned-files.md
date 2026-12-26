# 01: Stage a complete owned course file

**What to build:** Stream to a temporary file inside the locked profile's course directory, then finalize a complete immutable file and return its verified identity and metadata. No final reference on failed staging. Use the verified store directory, not the workspace or a supplied source pathname.

**Blocked by:** None (merged Task 54).

**Status:** ready-for-agent

**Kind:** Implementation, D2/T3 (COURSE-38, 42, 44, 46, 87).

**Inputs:** [Spec D2](../spec.md#implementation-decisions), line 35; [Task scope](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 29–36; [file metadata](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602; [generation](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 54–62. Code: [locked profile path](../../../packages/learn/src/host/storage/profile-store-lock.ts), lines 19–32 and 40–43; [generation inventory](../../../packages/learn/src/host/storage/generation-history.ts), lines 1–25.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/owned-course-path.ts`, `H/storage/stage-course-file.ts`, `H/storage/generation-history.ts`, `I/course-file-staging.test.ts`, this record. Estimate: 5 files, 240–275 changed lines, up to 5 full code reads.

- [ ] An owned generated temporary/final placement under the correct profile and course delivers exactly the streamed bytes, measured size and checksum; no caller or display path can redirect it. Publish no metadata row in this slice.
- [ ] A broken stream or disk-full error removes only its own still-unreferenced temporary file and leaves no final output; report a known typed write failure without touching sentinels. Do not touch foreign or ambiguous files.
- [ ] The actual managed placement is reflected in the existing append-only generation inventory and check. Use a layout whose owned outputs can be distinguished from unmanaged files for later recovery; no extra registry or per-write journal.
