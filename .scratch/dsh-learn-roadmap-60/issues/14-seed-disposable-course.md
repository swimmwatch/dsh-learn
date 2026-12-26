# 14: Seed the disposable sample in the running process

**What to build:** Install the stand-only sample fixture through the existing disposable installation path. At startup the fixture uses the Learn internal service in the same process, and reads back the existing sample rather than creating another after restart.

**Blocked by:** [09](09-publish-course-content.md), [10](10-clean-startup-leftovers.md) (resolved), and verified passing [25](25-wire-internal-course-bootstrap.md) with [23](23-establish-internal-course-draft.md) and [24](24-publish-authored-compositions-together.md) in ancestry. Shared Group 7 review does not require separate tracker resolution first.

**Status:** resolved

**Kind:** Implementation with offline regressions, D7/T5 (story 14).

**Inputs:** [Spec D7/T5](../spec.md#implementation-decisions), lines 40, 52; [Task sample](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope), lines 35–38; [stand lifecycle](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 32–41. Code: [existing install/start](../../../scripts/stand.ts), lines 167–216 and 392–403; [fixture manifest precedent](../../../tests/fixtures/rpc/packages/rpc-fixture/package.json), lines 1–17; 25's internal service entry point only.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `F/sample-course/package.json`, `F/sample-course/cordis.patch.yml`, `F/sample-course/index.ts`, `scripts/stand.ts`, `O/sample-course-startup.test.ts`, this record. Estimate: 6 files, 235–290 changed lines, up to 7 full code reads. Read only bounded sections of the existing stand script; no package dependency or lockfile change.

- [x] Opt-in fixture activation is disposable-only, uses the verified existing profile and native in-process injection, and never opens a second writer. Offline stand tests use stubbed commands and an owned temporary workspace; do not start DSH or a model.
- [x] The actual fixture calls the injected service with one unprepared and two prepared text-only modules, using both placements. A substitute Learn service verifies our startup arguments, readback interpretation and no republish on matching identity/version. A failure points to the fixture or disposable install hook. Reuse 25's native boundary proof; installed restart belongs to step 6.
- [x] No changes to lasting installation, default product behavior or public service methods. Keep the fixture outside the product build entry/dependency graph; 16 verifies the archive.

## Comments

- 2026-12-26 12:42 MSK — **Decided by Dot:** use the [standing test rule](../map.md#decided-by-dot-test-scope). Check fixture logic with substitutes; do not repeat the broad native probe or test the launcher/DSH itself. Preserve real fixture activation and durability acceptance.
- 2026-12-26 (UTC) — Native requested-shape probe failed (exit 1), diagnostic control passed (exit 0). At `0aa30e3521c0a15730654494c35cf3a58ab60b9c`, the registered service has no publisher; the private publisher refused an absent course (`unavailable`), and a test-seeded draft with three valid plan modules persisted only one current composition. No independently working launcher change: zero tracked edits, no commit. Frozen install and baseline `check` passed (585 node/client + 31 offline), and five existing native tests passed; the requested shape did not pass. Local ticket-run evidence remains intact. Read ledger: seven full code files, 49,779 substantive bytes including the glossary (33,799 without it), 21,837 procedural and 14,585 installed API bytes separately. No retrospective waiver; do not rerun this broad probe. The [prerequisite plan](../map.md#group-7-prerequisite-plan) must be read by Dot before implementation. No stand or model was used.
- 2026-12-26 (UTC) — Resolved with exact `127a242911d48f46b8b9fd2edcf22b0990f7f2ff` on passing 25. Fixture startup/readback and opt-in argument tests passed 2/2 offline; full 607 node/client + 33 offline, 807/807 branches, exit 0. The narrow follow-up traced [disposable activation and forwarding](../../../scripts/stand.ts#L417-L419) from the [opt-in path](../../../scripts/stand.ts#L534-L535) to [plugin install](../../../scripts/stand.ts#L194-L207), [configuration check](../../../scripts/stand.ts#L218-L221) and [child launch](../../../scripts/stand.ts#L301-L317). The base overlay disables the fixture; the opt-in enables it. Additional offline hook coverage is deferred, not claimed; no live launch or installed restart was run. Earlier startup/argument reds and ESLint/Knip gate failures are distinct from the final passing check. See the [Group 7 outcome](../map.md#group-7-outcome).
