# 43: Keep the lock-bound leftover traversal in one module

**Status:** resolved

**Blocked by:** [24](24-name-startup-recovery-phases.md), [32](32-simplify-reading-test-enactments.md)

**Second-pass finding:** RD-AC5, minor, checklist 5. At `ce92e1a08a40fb555b367b8e5821028853f892b2` the traversal helper has exactly one importer in the same folder. One failure policy is split: a local listing or candidate failure can be skipped only while the same root proof still verifies, and failed re-verification exits the inventory generator. The inventory reads this policy both directly and through its course listing helper; there is no independent consumer. The reason to put them together is the shared traversal and proof, not either file's length.

## Expected write set

- `packages/learn/src/host/reading/storage/course-leftover-inventory.ts` (move the existing traversal helpers here as private functions).
- `packages/learn/src/host/reading/storage/course-leftover-traversal.ts` (remove after its only importer no longer needs it).

## Acceptance criteria

- [ ] Preserve the lock-bound root, admission before opening a child, lazy yields, local skip versus root-proof refusal, exact receipt/staged-candidate dispatch and deletion boundaries. Do not combine traversal with placement, recovery, removal or byte verification.
- [ ] Preserve and run the existing owned `course-file-references` and Host startup/cleanup check cases and the unchanged aggregate. Do not rewrite tests, run a stand or re-enact a vendor failure. The original Reading reviewer checks only the exact movement and named evidence.

## Comments

- 2026-12-27 — Corrected at `c0cdf3a93499752d3dda7e732ed38de6de18e044`. RD-AC5: literal private traversal helpers moved into their only inventory consumer. Admission before directory I/O, local skip, lost-root refusal, lazy yields and receipt/stage dispatch are intact. No test changed; seven focused owned checks and the exact aggregate passed. Same original second-pass reviewer verified only the correction. Integrated check `c0cdf3a93499752d3dda7e732ed38de6de18e044` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests; archive check exit 0. No live stand.
