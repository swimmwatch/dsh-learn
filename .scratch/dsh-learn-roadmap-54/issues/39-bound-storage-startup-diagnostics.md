# 39: Bound startup diagnostics for unreadable storage rows

**What to build:** Fix the two diagnostics findings from Group 12. Report only recognized table-specific key metadata. Classify stored preservation records at open and report unreadable ones without changing the records or including them in course snapshots.

**Blocked by:** Integrated 11 and 38 at `636140b13fd04139f49d5f6bf455b979597bf797` and Dot's direct approval of this split.

**Group:** 12, approved bounded diagnostic correction. Ownership is covered by 40 and 41.

**Status:** resolved

**Budget:** The exact local correction `5986b8e7536abee989ad34c7c1abae6079d7bd6c` changes 150 lines in six files. Its net diff combined with 38 changes 426 lines in ten files. Keep the established per-ticket and production-file limits; do not broaden this correction to include the unmeasured ownership refactor.

## Inputs and paths

- [38](38-wire-last-place-ports.md#acceptance-criteria), [spec D3–D4](../spec.md#implementation-decisions), lines 36–37, and [persistence](../../../docs/contracts/entities/persistence.md#что-делает-сервер), lines 82–85. Use only the exact candidate diff and narrow startup and diagnostic contracts.
- The candidate touches common Host storage's `private-store.ts`, `record-formats.ts`, `set-aside-record.ts` and `store-state.ts`, plus `tests/integration/host-service.test.ts` and `tests/integration/storage-medium-errors.test.ts`.

## Acceptance criteria

- [x] Include a key only if its format is recognized for that table. Omit unrecognized key text and never report record contents or raw errors.
- [x] At native startup, classify and diagnose damaged or newer preservation rows separately from course snapshots, without changing, repairing or deleting them.
- [x] Preserve the focused native regressions and full checks. Leave 11 and 38 open until the ownership finding is corrected and the original reviewers finish their targeted checks. No stand, product check or PR.

## Comments

- The focused run passed 24 tests after both native regressions reproduced their findings. The local candidate passed 494 regular and 31 offline tests, 345/345 branches, frozen install, package and diff checks. The recorded conservative bound is 40,643 bytes of substantive excerpts and seven full code reads. The ownership finding has no measured patch yet; keep it separate from this candidate.
- **Decided by Dot:** Approved the exact 150-line, six-file candidate `5986b8e7536abee989ad34c7c1abae6079d7bd6c` at `b05b94acf9082321f453680c821805ddb327b469`. Integrated at `7e0b8f20472691af383ff38f74393ea27a71a6c7`; full checks passed. Both original reviewers confirmed safe key metadata, and the Spec reviewer confirmed separate preservation classification without mutation or course-fence changes. The later ownership correction retained these regressions.
