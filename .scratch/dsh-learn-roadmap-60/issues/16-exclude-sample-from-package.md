# 16: Prove the production archive excludes the sample

**What to build:** Inspect a real production archive offline using existing package tests; verify the fixture and its internal/sample command do not leak into the product. No runtime or packaging framework change.

**Blocked by:** [14](14-seed-disposable-course.md) (the fixture package/content identities are established there; 15 adds only stand-local command behavior).

**Status:** ready-for-agent

**Kind:** Offline archive evidence only, D7/T5 (story 14).

**Inputs:** [Spec D7/T5](../spec.md#implementation-decisions), lines 40, 52–54; [Task acceptance](../../dsh-learn-roadmap/issues/60-write-and-recover.md#acceptance-criteria), lines 124–128; [existing archive test](../../../tests/tooling/package.test.ts), lines 169–225; [product manifest](../../../packages/learn/package.json), lines 1–42; 14's exact fixture identity declarations only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `tests/tooling/package.test.ts`, this record. Estimate: 2 files, 35–80 changed lines, up to 4 full code reads. Append assertions to the existing pack check; do not repack in a duplicate test.

- [ ] Use the existing package test/check to verify our archive configuration: no fixture plugin, fixture dependency/content or public sample operation. Failure points to our manifest/build inputs or fixture placement, not the packer. Add a narrow assertion only where existing validation does not already catch the leak.
- [ ] Run the existing package check after all slices merge, including 15, without installing to a profile or starting DSH. Report the exact archive/build identity separately during the deferred live check.

**Decided by Dot:** 2026-12-26 12:42 MSK — apply the [standing test rule](../map.md#decided-by-dot-test-scope) and reuse the required archive check. Do not pack a second time in a duplicate test or test package tooling.
