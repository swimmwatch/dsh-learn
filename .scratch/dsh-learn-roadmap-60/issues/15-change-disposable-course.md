# 15: Change the disposable sample through the stand command

**What to build:** An explicit disposable stand command triggers a sample change in the already running fixture. The command uses only stand-local coordination, not SQLite or product transport; document the complete operator flow.

**Blocked by:** [14](14-seed-disposable-course.md).

**Status:** ready-for-agent

**Kind:** Implementation with offline regressions, D7/T5 (story 14).

**Inputs:** [Spec D7/T5](../spec.md#implementation-decisions), lines 40, 52; [Task sample scope](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 35–38; [README stand](../../../README.md#test-stand), lines 70–98 and [tunnel approach](../../../README.md#lasting-stand), lines 100–112; [offline limits](../../../docs/TEST-STAND.md#offline-verification), lines 20–32. Code: [owned stand selection and dispatch](../../../scripts/stand.ts), lines 53–65 and 510–529; 14's fixture entry point and install hook only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `scripts/stand.ts`, `S/sample-course-command.ts`, `F/sample-course/index.ts`, `O/sample-course-command.test.ts`, `README.md`, this record. Estimate: 6 files, 225–285 changed lines, up to 7 full code reads. Prefer one bounded stand-local command handoff with fixture-scoped disposal, not a worker or second service.

- [ ] An authorized live disposable fixture can receive the command while the panel remains open and apply the change through the in-process internal service (step 6 evidence). Offline use substitutes to verify the command arguments, response interpretation and single dispatch in our script/fixture, without recreating the host or starting a stand.
- [ ] Refuse missing/stopped/lasting or unowned fixture targets. No credential/launch URL reads, product endpoint, duplicate dispatch or automatic retry. Dispose the fixture's command resources on stop.
- [ ] README explains starting, opening, changing and restarting the sample through the existing isolated stand and SSH tunnel approach, without exposing login data. Live operator evidence belongs to step 6.

**Decided by Dot:** 2026-12-26 12:42 MSK — apply the [standing test rule](../map.md#decided-by-dot-test-scope): failures should identify our command routing or fixture handler, not DSH, IPC or the OS. Avoid redundant environment tests.
