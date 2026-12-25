# 11: Wire the completed store into the packed plugin

**What to build:** The released archive uses the complete private storage service, and the maintainer can verify its durability and isolation through the existing native composition and stand seams.

**Blocked by:** 14 (service and both concrete adapters; includes 10's guarded writes, 07's private composition and 02's lock).

**Group:** 11

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 250 edited lines; at most 9 full code reads. Read only the binding interfaces from the earlier tickets.

## Inputs

- [Spec, D1–D2, acceptance and service ports](../spec.md#implementation-decisions), lines 34–35, 68–72, 83–91 and 99–103; [Task criteria and tests](../../dsh-learn-roadmap/issues/54-safe-storage.md#acceptance-criteria), lines 139–154; [Task 02 fixture and measurements](../../dsh-learn-roadmap/issues/02-course-storage-design.md#native-routing-profiles-and-the-lock), lines 190–205 and 233–246.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 26–36; [stand guide](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 7–18, 34–41 and 61–67; [workflow product check](../../../WORKFLOW.md#product-check), lines 123–135. Use the existing package and native Host lifecycle tests.

## Expected changes

`packages/learn/cordis.patch.yml`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/authoring/index.ts`, `packages/learn/src/host/reading/index.ts`, `tests/integration/host-service.test.ts`, `docs/TEST-STAND.md` (document Task 54's existing-seam acceptance procedure). No new public service, endpoint, stand driver or test framework.

## Acceptance criteria

- [ ] Through native Host composition the shipped package activates exactly the approved table set with the lock, readiness and generation gates. Composition supplies the concrete reading repository and write-scope adapter to the service constructor through their narrow interfaces. The feature's public module is the only cross-feature entry; no native types reach the service. Built-Host integration verifies wiring, partial-startup cleanup and unload; `check` and `check:package` pass. Keep stored-record access internal.
- [ ] Specify the step 6 packed stand assertions: two profiles in one disposable `DSH_HOME`; foreign SQLite default and explicit foreign route with seeded data; compare both profile patch files and the home patch byte for byte and effective foreign rows/defaults and reads through install, restart, update, disable, re-enable and removal. Repeat with the shared patch already overriding the row. Disable only the private route and verify `route-missing` with no fallback.
- [ ] Specify the step 6 durability assertions: reopen course records and last place after restart, actual packed update and a different workspace; second profile cannot read them; record representative open and validation times for final schemas, not a performance cap.
- [ ] Specify the step 6 contention assertions: two actual DSH processes on one disposable profile; contender reports `not-open` and never opens private SQLite or sidecars, holder and foreign stores keep working, orderly and killed-holder release are distinguishable. Use 02's actual three-OS CI process evidence separately from the Linux stand. Do not start a stand or call a model in step 5.
