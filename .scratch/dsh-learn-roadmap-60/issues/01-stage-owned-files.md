# 01: Stage a complete owned course file

**What to build:** Stream to a temporary file inside the locked profile's course directory, then finalize a complete immutable file and return its verified identity and metadata. No final reference on failed staging. Use the verified store directory, not the workspace or a supplied source pathname.

**Blocked by:** None (merged Task 54).

**Status:** resolved

**Kind:** Implementation, D2/T3 (COURSE-38, 42, 44, 46, 87).

**Inputs:** [Spec D2](../spec.md#implementation-decisions), line 35; [Task scope](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 29–36; [file metadata](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602; [generation](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 54–62. Code: [locked profile path](../../../packages/learn/src/host/storage/profile-store-lock.ts), lines 19–32 and 40–43; [generation inventory](../../../packages/learn/src/host/storage/generation-history.ts), lines 1–25.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/owned-course-path.ts`, `H/storage/stage-course-file.ts`, `H/storage/generation-history.ts`, `I/course-file-staging.test.ts`, this record. Estimate: 5 files, 240–275 changed lines, up to 5 full code reads.

- [x] An owned generated temporary/final placement under the correct profile and course delivers exactly the streamed bytes, measured size and checksum; no caller or display path can redirect it. Publish no metadata row in this slice.
- [x] A broken stream or disk-full error removes only its own still-unreferenced temporary file and leaves no final output; report a known typed write failure without touching sentinels. Do not touch foreign or ambiguous files.
- [x] The actual managed placement is reflected in the existing append-only generation inventory and check. Use a layout whose owned outputs can be distinguished from unmanaged files for later recovery; no extra registry or per-write journal.

## Comments

- 2026-12-26 — Original `703485242db95684009b9e3c8f84a8e7b09b0dd7`: 6 code/test files, 299 changed lines (+287/−12), versus the ticket estimate of 5 files including this record and 240–275 lines. Generation 2 required updating existing integration and tooling checks, and staging uses the existing native Host fixture. Dot clarified that the separate tracker-only commit is not a seventh code file. Write set: `packages/learn/src/host/storage/{generation-history,owned-course-path,stage-course-file}.ts`, `tests/integration/{host-service,storage-generation}.test.ts`, `tests/tooling/storage-generation.test.ts`.
  - Initial regressions failed as expected; 18 focused cases passed. The first aggregate coverage failure was 98.4% branches; the final `01-check-capped` passed with 509 tests plus 31 offline stand tests, 377/377 branches, exit 0. No coverage threshold changed.
- 2026-12-26 — Integrity correction `9dd91b6f4d2ca2764a9d1b683e4b6858c7c5fe84`: 6 files, 257 changed lines (+202/−55), within the bounded correction allowance of 6 code/test files and 300 lines. Write set: `packages/learn/src/host/storage/{generation-history,owned-course-path,owned-directory-chain,stage-course-file,staged-course-bytes}.ts`, `tests/integration/host-service.test.ts`. Two regressions exposed first writes after directory replacement and same-length corruption before publication; 13 focused cases passed after correction. The intermediate aggregate hit 98% branch coverage; it then passed without changing the threshold, with 525 tests plus 31 offline stand tests, 397/397 branches, exit 0 on the first two corrections together.
- 2026-12-26 — Remaining directory-boundary correction `8c338102ad0617866709853446cced7090a1fef1`: 6 files, 250 changed lines (+141/−109), within the separate allowance of 6 code/test files and 300 lines. Write set: `packages/learn/src/host/storage/{owned-course-path,owned-directory-chain,profile-store-lock,stage-course-file,staged-course-bytes}.ts`, `tests/integration/host-service.test.ts`. Two regressions exposed publication after replacing the locked store or its profile ancestor; 14 focused cases passed after correction. The retained directory proof now comes from lock acquisition, before directory creation, exclusive open and writing. No isolation from arbitrary concurrent filesystem writes by an external process of the same OS user is promised ([technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске)).
- 2026-12-26 — Targeted Spec recheck at `3f89dbdd31d35f9ad772941268212b32c8169255` closed the integrity and path-test findings. Standards closed integrity and naming, withdrew the role/audience judgment because record validation owns that policy, and closed the remaining directory finding at `8c338102ad0617866709853446cced7090a1fef1`. Integrator inspected the final diff with no blocker; no new full review. Final integration: `pnpm run check` passed 526 tests plus 31 offline stand tests, 389/389 branches; `pnpm run check:package` and `git diff --check` passed. All exited 0; separate stdout, stderr and exit evidence is in `.local/task-runs/dsh-learn-roadmap-60/group-1-final/`.

Whole-Task correction A — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D2/D6 and Task 60:78: keep owned evidence after the completed name appears; failed staging leaves no final output | `stage-course-file.ts`, `owned-course-path.ts`: publish the completed inode and retain its original staging name; failed streaming still removes only its owned temporary name | `host-service.test.ts`: `stages complete measured course bytes without trusting the display path or storing a row`; existing `does not publish a final file or remove any foreign file after a stream staging failure` |
| D6 and COURSE-87: do not unlink a replacement or the only owned copy | `course-file-placement.ts`: retire only the original inode when both canonical names still agree; failed retirement does not affect a durable reference | `host-service.test.ts`: `retires only the paired staging name and keeps a failed retirement readable` |

Generation is unchanged: both placements and the paired interrupted-file proof already exist. The fix extends their lifetime; it adds no file location, row kind, table or preservation reason.

Step 7 CI correction — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D2/T3 and COURSE-38/87: reject a missing or replaced locked ancestor before staging; write no bytes if the course root changes after open | `owned-directory-chain.ts`, `owned-course-path.ts`, and `staged-course-bytes.ts` are unchanged. Fixtures substitute the directory observation, not the guard or write. | [Host service tests](../../../tests/integration/host-service.test.ts) exercise a missing store, replaced store/profile, and replacement before the first byte without renaming directories that contain open files. The staged file stays empty, sentinels stay intact, and real pre-open replacement and junction tests are retained. |
