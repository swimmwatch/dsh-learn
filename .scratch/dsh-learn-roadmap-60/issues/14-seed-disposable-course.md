# 14: Seed the disposable sample in the running process

**What to build:** Install the stand-only sample fixture through the existing disposable installation path. At startup the fixture uses the Learn internal service in the same process, and reads back the existing sample rather than creating another after restart.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md).

**Status:** ready-for-agent

**Kind:** Implementation with offline regressions, D7/T5 (story 14).

**Inputs:** [Spec D7/T5](../spec.md#implementation-decisions), lines 40, 52; [Task sample](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 35–38; [stand lifecycle](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 32–41. Code: [existing install/start](../../../scripts/stand.ts), lines 167–216 and 392–403; [fixture manifest precedent](../../../tests/fixtures/rpc/packages/rpc-fixture/package.json), lines 1–17; 09's internal service entry point only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `F/sample-course/package.json`, `F/sample-course/cordis.patch.yml`, `F/sample-course/index.ts`, `scripts/stand.ts`, `O/sample-course-startup.test.ts`, this record. Estimate: 6 files, 235–290 changed lines, up to 7 full code reads. Read only bounded sections of the existing stand script; no package dependency or lockfile change.

- [ ] Opt-in fixture activation is disposable-only, uses the verified existing profile and native in-process injection, and never opens a second writer. Offline stand tests use stubbed commands and an owned temporary workspace; do not start DSH or a model.
- [ ] Through the real internal boundary and a controlled seam, create one text-only course with one unprepared and two prepared modules, using both placements. Repeated startup reads back the same course and version, without republishing it. Test exact content/identity; defer installed restart proof to step 6.
- [ ] No changes to lasting installation, default product behavior or public service methods. Keep the fixture outside the product build entry/dependency graph; 16 verifies the archive.
