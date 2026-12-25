# 11: Wire the completed store into the packed plugin

**What to build:** The released archive uses the complete private storage service, and the maintainer can verify its durability and isolation through the existing native composition and stand seams.

**Blocked by:** 15 (diagnostics for the service and both concrete adapters; includes 14's scope, 07's composition and 02's lock).

**Group:** 12

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 250 edited lines; at most 9 full code reads. Read only the binding interfaces from the earlier tickets.

## Inputs

- [Spec, D1–D2, acceptance and service ports](../spec.md#implementation-decisions), lines 34–35, 68–72, 83–91 and 99–103; [Task criteria and tests](../../dsh-learn-roadmap/issues/54-safe-storage.md#acceptance-criteria), lines 139–154; [Task 02 fixture and measurements](../../dsh-learn-roadmap/issues/02-course-storage-design.md#native-routing-profiles-and-the-lock), lines 190–205 and 233–246.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 26–36; [stand guide](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 7–18, 34–41 and 61–67; [workflow product check](../../../WORKFLOW.md#product-check), lines 123–135. Use the existing package and native Host lifecycle tests.

## Expected changes

`packages/learn/cordis.patch.yml`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/authoring/index.ts`, `packages/learn/src/host/reading/index.ts`, `tests/integration/host-service.test.ts`, `docs/TEST-STAND.md` (document Task 54's existing-seam acceptance procedure). No new public service, endpoint, stand driver or test framework.

## Acceptance criteria

- [x] Through native Host composition the shipped package activates exactly the approved table set with the lock, readiness and generation gates. Composition supplies the concrete reading repository and write-scope adapter to the service constructor through their narrow interfaces. The feature's public module is the only cross-feature entry; no native types reach the service. Built-Host integration verifies wiring, partial-startup cleanup and unload; `check` and `check:package` pass. Keep stored-record access internal.
- [x] Specify the step 6 packed stand assertions: two profiles in one disposable `DSH_HOME`; foreign SQLite default and explicit foreign route with seeded data; compare both profile patch files and the home patch byte for byte and effective foreign rows/defaults and reads through install, restart, update, disable, re-enable and removal. Repeat with the shared patch already overriding the row. Disable only the private route and verify `route-missing` with no fallback.
- [x] Specify the step 6 durability assertions: reopen course records and last place after restart, actual packed update and a different workspace; second profile cannot read them; record representative open and validation times for final schemas, not a performance cap.
- [x] Specify the step 6 contention assertions: two actual DSH processes on one disposable profile; contender reports `not-open` and never opens private SQLite or sidecars, holder and foreign stores keep working, orderly and killed-holder release are distinguishable. Use 02's actual three-OS CI process evidence separately from the Linux stand. Do not start a stand or call a model in step 5.

## Pinned references

- [Concrete adapter composition](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/apps/api/container.py#L173-L179)
- [Constructor injection](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/apps/api/container.py#L384-L386)
- [Service takes both ports](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/core/services/installation_settings.go)

## Comments

- **Decided by Dot:** Approved the measured startup/wiring split at `df3fc1e37428218ba83db09517712bb34a1353e9`. The exact startup and guide slice `552e0e70aeb0f81d8386ea6db5fc7f280d37a186` passed 487 regular and 31 offline tests (320/320 branches; 223 lines in five files). [38](38-wire-last-place-ports.md) completed the native wiring. The existing package patch was retained.
- The final integrated code at `14e75b3279d5b77bfbea9208a2d1c0698356d1f9` passed frozen install, `check` (494 regular and 31 offline; 343/343 branches), package, diff and full message lint. The original Standards and Spec reviewers cleared all findings after [39](39-bound-storage-startup-diagnostics.md), [40](40-own-course-table-contracts.md) and [41](41-compose-owned-course-inventory.md). The [step 6 procedure](../../../docs/TEST-STAND.md) is documented, not executed; no stand or PR was started.
