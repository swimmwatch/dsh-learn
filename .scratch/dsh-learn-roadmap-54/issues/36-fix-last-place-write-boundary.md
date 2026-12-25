# 36: Keep last-place replacement scoped and snapshot the deciding write

**What to build:** Keep explicit replacement policy in reading storage, enforce the last-place-only boundary in the shared writer, and submit an owned, validated snapshot after preservation is acknowledged.

**Blocked by:** Integrated 10 and 35 at `72b17220ec90fbf9fb802bc6723fc3cafeddcc72` and Dot's direct approval of this split.

**Group:** 8, approved review correction. No new full review.

**Status:** resolved

**Budget:** Candidate `b990c8aa3e838affe710e795a602eaa576179b7e` changes 99 lines in four files from the integrated base. Original 35 used 300 lines across four files; the combined diff is 307 lines in four files. The correction stays separate without reducing tests or changing the hard limits: 300 changed lines, six files, 10 full code reads, 40 KiB of documented inputs and 69 physical lines per production file.

## Inputs and paths

- [35](35-preserve-unreadable-last-place.md#acceptance-criteria), lines 20–22; [10](10-write-confirmed-records.md#acceptance-criteria), lines 24–28; [native write scope](../spec.md#native-evidence-and-decision), lines 101–106; [preservation contract](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–132; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 13–14, 29 and 66.
- Expected changes: `packages/learn/src/host/reading/storage/last-place-write.ts`, `packages/learn/src/host/storage/record-writer.ts`, `packages/learn/src/host/storage/set-aside-record.ts` and `tests/integration/storage-last-place.test.ts`.

## Acceptance criteria

- [x] Reading storage decides whether to request explicit replacement. The shared writer enforces that preservation can target only `last_places` under its own course key. A damaged record in another table is refused before either native write. Keep one shared confirmation sequence for 14, without common-to-feature imports or a broader write capability.
- [x] On temporary SQLite, delay preservation acknowledgement and mutate the caller's object. The deciding write must retain the validated course-owned value after reopening, and the complete original must remain preserved. Keep the existing fence, refusal, failure and unknown-state regressions.
- [x] Run frozen install, full `check`, package, diff and message lint at unchanged thresholds. Keep red/green evidence and have the original reviewers verify only the remaining finding. No deletion, runtime assembly, stand or Group 9.

## Comments

- The local candidate passed 464 regular and 31 offline tests, package, diff and full message lint. The first aggregate attempt timed out in the unchanged generation tooling test; the repeat passed without changes. Both results and the native regression evidence were retained.
- **Decided by Dot:** Directly approved the separate 99-line, four-file correction at `0ef997145d0284fb003c7f06193297f95b22da56`. Hard limits and existing regression tests remain unchanged.
- Both original reviewers cleared the blockers on `b990c8aa3e838affe710e795a602eaa576179b7e`. The minor duplication in the test fault setup is nonblocking and was not changed. Integrated at `d405137ec21fa9e2096170379e5d30758052b8aa`; frozen install, full `check` on the first attempt (464 regular and 31 offline), package, diff and all 61 full non-merge commit messages passed. The native tests preserve the complete original and validated deciding snapshot, and reject newer or other-table replacement. No deletion, simulated transaction or runtime assembly.
