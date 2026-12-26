# Task 56: Check code in a closed container

**Status:** ready-for-agent

Source: [Task 56](../dsh-learn-roadmap/issues/56-closed-container.md), including its [accepted preparation](../dsh-learn-roadmap/issues/56-closed-container.md#preparation) and [acceptance criteria](../dsh-learn-roadmap/issues/56-closed-container.md#acceptance-criteria). This is the spec's triage status; the Task run remains `claimed`.

## Problem Statement

A learner who chooses programming practice needs checks that stay on their computer. Downloading an image or finding Docker is not enough to call a language ready: the restrictions must actually work and the pinned language profile must return the expected outcomes. A broken report, failed profile or interrupted check must not look like a reliable result or affect unrelated resources.

## Solution

Provide the internal execution server and typed plugin-server client for the optional execution environment. Use the existing Python, Go and TypeScript Exercism Test Runners in ordinary local Docker, one new restricted container per check. Prove the restrictions in whichever language is installed first, then prove each profile with its own six control runs. Task 56 exercises only harmless fixtures and controls; it adds no learner-facing way to run code.

## User Stories

1. As a learner, I want checks to stay on my computer, so that no solution is sent to an external service.
2. As a learner, I want each check to use a fresh, restricted container, so that the previous check leaves no state visible to it.
3. As a learner, I want a pinned profile for each language, so that the runner and its interpretation of test reports do not silently change.
4. As a plugin maintainer, I want to distinguish Docker availability from proved restrictions and language readiness, so that an empty image list does not block the first profile and a Docker version change does not leave old proof valid.
5. As a learner, I want the first language to prove all restrictions before controls or additional downloads, so that a failed restriction stops preparation with a named cause.
6. As a learner, I want each language to pass six real controls before it is ready, so that a download alone never counts as success.
7. As a learner, I want a mismatched control to fail only that profile, so that other ready languages remain unaffected.
8. As a plugin maintainer, I want a typed, authenticated local client, so that the plugin server can read status and manage profile changes without exposing a network listener or DSH-facing operation.
9. As a plugin maintainer, I want each change ID to identify a single operation, so that retrying an accepted request does not start it again.
10. As a plugin maintainer, I want to observe and stop preparation and identify an interrupted change, so that a restart does not invent success or require downloading finished layers again.
11. As a plugin maintainer, I want the execution outcome to prefer a confirmed limit or stop over report contents, so that a valid-looking report after OOM does not hide the limit.
12. As a plugin maintainer, I want a bounded, normalized report with profile-specific error information, so that a failed test, a solution error and a broken report are not conflated or mistaken for grades.
13. As a learner, I want removal and recovery to touch only this installation's objects, so that other containers, images, volumes and files are left alone.
14. As a maintainer, I want to verify this slice with harmless fixtures and identify the tested system, architecture and Docker version, so that evidence does not imply learner access or support on untested platforms.

## Implementation Decisions

- **D1 — Ownership.** Follow the existing Host `practice` boundary and [ADR 0003](../../docs/adr/0003-local-practice-execution-boundary.md). The separate Node.js server owns Docker, its own state, profiles, checks, outcomes and cleanup. The plugin-side client stays Host-only. No browser types, DSH-facing RPC or HTTP routes, agent tools, events or Learn store records are added. Course decisions, grades and attempts remain with the plugin.
- **D2 — Local contract.** Use the [existing `/v1` contract](../../docs/contracts/exercises.md#доступ-и-транспорт): HTTP/1.1 over a private Unix socket or a Windows named pipe, no network listener, 100-byte socket-path limit with the specified private fallback, and UTF-8 JSON capped at 16 MiB. Require the token for every request, including `getStatus`; use the contract's constant-time comparison. The plugin uses its own native DSH credential record, a fresh token per server start and the specified private child handoff. No token belongs in arguments, environment, logs, containers or responses. There is no new permission mechanism or assumption of unattended launch.
- **D3 — Profile changes.** Expose `getStatus`, `putChange`, `getChange` and `stopChange` with the [existing response and error contracts](../../docs/contracts/exercises.md#операции-сервера-выполнения). The status read has a two-second client deadline, and `getChange` supports `waitMs` from zero to 30,000. `putChange` serializes changes; a repeated plug-in UUID identifies the same change. The supported changes are `install-profile`, `verify`, `remove-profile` and `remove-all`. Removal waits for active work; a started removal continues if asked to stop. Stopping preparation leaves downloaded data; a restart marks an interrupted change failed, and a new change reuses finished image layers. Use typed error codes and diagnostics without paths, file contents or secrets.
- **D4 — Readiness and pins.** `docker.available` means Docker answers and reports Linux containers, even with no images. `isolationVerifiedAt` records successful proof for that Docker version; it becomes `null` on version change and remains unset after a failed proof. Only `install-profile` may fetch an exact shipped upstream digest. A missing pin is an error, not permission to use `latest`, a mirror or an unverified architecture. For the first profile, the order is `downloading` → `verifying-isolation` → `control-runs`; do not run controls or download another image when a restriction fails. Verify the 13 named restrictions: network, user, privileges, filesystem, Docker access, time, memory, CPU, processes, disk, files, output and report. Any of the three languages can be first. Only the six expected outcomes (correct, wrong, compile or syntax error, exception in one test, time limit and memory limit) make that profile `ready`; a mismatch makes it `error` with the reason and leaves other profiles unchanged. Re-verification of restrictions uses an installed profile with no download or repeat of successful controls. Only `unitTests` is in scope; `trialRun` stays `false` and `outputComparison` is not offered.
- **D5 — One check.** Use the [container contract](../../docs/contracts/exercises.md#контейнер-одной-проверки) and [Task 03 measured settings](../dsh-learn-roadmap/issues/03-execution-server-design.md#bounded-repeat-on-the-existing-engine), not UI examples or release-wide minima. Run only one check container at a time. Use ordinary local Docker with non-admin execution, no privilege escalation, no network, Docker access, host folders, devices or secrets, read-only root, disabled shared memory and message queues, bounded writable areas in memory, and the agreed time, memory without extra swap, CPU, process, space, file, output and report limits. A caller cannot name an image, command or host path, or raise time or memory ceilings. Stream input files in and the report out before the memory-backed filesystem vanishes. Keep Docker logging off. Timeout or stop ends the container itself. Do not add a runtime or isolation layer.
- **D6 — Outcome.** Apply the [contract priority](../../docs/contracts/exercises.md#предел-раньше-отчёта): time limit → requested stop → Docker OOM → missing report → invalid or oversized report → parsed report. Classify `limit:time` when the deadline arrives for a still-active check and ordinary native Docker stop of its exact owned container is confirmed. Already-known natural completion follows the remaining outcome rules; an unknown deadline-stop outcome is technical `failed/interrupted`, not a timeout. Do not infer the result from a timer or exit status alone or require a separate causal signal receipt. Timeout classification does not establish learner contribution or consume an attempt; those decisions remain separate under the existing rules. Use the [pinned profile's report rules](../../docs/contracts/exercises.md#отчёты-базовых-языков) for test failure kind and report error phase, source and solution text. Normalize the size-bounded report and keep it server-side. Do not invent results for missing Go tests after panic or claim the shared solution/test container makes the report tamper-proof.
- **D7 — Exact ownership.** After a check, stop, failure or restart, reconcile and clean up only objects proven to belong to this installation. A failed cleanup is recorded without replacing the outcome. Do not replay an interrupted check to recover a missing result, and do not infer ownership from a similar name. Foreign containers, images and volumes are never touched. See [recovery and cleanup](../../docs/contracts/exercises.md#восстановление-и-уборка).

**Go exception to D5 (owner answer, 2026-12-26 07:45 UTC).** For the existing pinned Go check, explicitly permit execution only in its current bounded `/tmp` so ordinary compiled Go code can run there. Keep `/solution` and `/output` `noexec`; leave Python, TypeScript, trial scope, read-only root, user, capabilities, network, CPU, memory, process, time, size, inode and lifetime restrictions unchanged. No added mount, privilege, loader or runtime. [Ticket 41](issues/41-go-bounded-tmp-exec.md) separates the bounded compile/run check from Go-first qualification.

## Testing Decisions

Reuse only the seams in [Preparation](../dsh-learn-roadmap/issues/56-closed-container.md#preparation). Assert externally observable outcomes and state transitions, not incidental implementation structure. No model or browser is needed.

- **T1 — Archived reports, offline.** Use table-driven Vitest cases from the [tracked Task 03 fixtures](../experiments/README.md#exercism), with independent expected outcomes. Cover valid Go report after OOM, missing tests after panic, a build error naming only the test file, early exit, and absent, malformed and oversized reports. The archived checker is prior evidence, not the production parser or a substitute for these tests.
- **T2 — Native IPC, substituted Docker.** Test the typed client and server through the real local transport with fake credentials, not browser RPC. Cover absent and wrong token, accepted authentication, lack of a network listener, disallowed input, body and socket-path limits, in-scope error codes, Docker available with no image, proof invalidated by a new Engine version, repeated and concurrent change requests, and stop and restart in each applicable step. Use the repo's existing Vitest and native integration/fixture conventions. Do not add a product test route.
- **T3 — Real Docker, authorized disposable check.** Run the 18 controls (six per profile), start profile preparation with each language first, and check that one deliberately unmet restriction stops before controls and further downloads. Verify that shared-memory writes and message-queue creation are refused in all three images. Check the cached Go case with files older than two seconds, an interrupted download, and `remove-all` beside a foreign container and image. Use only harmless fixtures, observe exact ownership and retain evidence for the actual OS, architecture and Engine version. This is not Task 33's release gate or Task 37's platform acceptance. Implementation verification includes `pnpm run check`.

### Acceptance trace

| Task criterion | Required evidence | Decisions and seams |
| --- | --- | --- |
| 1 — Profile readiness | Each language becomes `ready` only after all six expected outcomes. A mismatch records the reason, makes that profile `error` and leaves the others unchanged. | D3–D4; T2–T3 |
| 2 — First-language proof | All 13 restrictions are proved before controls regardless of the first language. One unmet restriction names the failure; there are no controls or further image downloads. | D4–D5; T2–T3 |
| 3 — Report and limit classification | Recorded reports produce the named outcome, error kind and location. A confirmed exceeded limit wins over a valid report. Test active deadline with confirmed ordinary stop, already-known natural completion and unconfirmed stop separately; timeout does not determine learner contribution or attempts. | D5–D6; T1–T3 |
| 4 — Availability and access | An empty Engine can start first-profile preparation; version changes prevent runs before new proof. Missing or wrong tokens are refused, there is no network listener, and the caller cannot supply image, command or host path. | D1–D5; T2–T3 |
| 5 — Lifecycle and ownership | Check, stop, failure and restart leave no check resources; foreign containers, images and volumes remain untouched. Repeating an interrupted installation does not download finished layers again. | D3, D5, D7; T2–T3 |

For the Go exception, verify the exact argument delta offline and effective mount flags on the pinned Go image. A separate bounded compile/run of a fixed harmless program using only the existing private `/tmp` is feasibility evidence, not qualification. Go-first still requires all 13 restrictions under the approved exception, six fixed controls and exact owned cleanup with the baseline unchanged.

## Out of Scope

- Learner consent, installation or removal of the server program, process admission from DSH and Learn store integration (Task 31); submissions, queue API, grading, attempts and panel (Task 32).
- Running real learner code, hosted execution, additional isolation layers, the release gate and full hostile-code proof (Task 33), new or updated language profiles (Task 35), and platform or emulation acceptance (Task 37).
- Trial run and its seventh control (Task 57), SQL (Task 51), output comparison, new public operations, and learner UI or installer launches.

## Further Notes

### PRD §11 and design coverage

| Scenario or design group | Task 56 contribution | Stories and decisions |
| --- | --- | --- |
| [§11 scenario 23](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), line 449 — optional execution environment | Local runner portion only: first-language restriction proof and six real controls per language determine readiness; absence or failure of the runner does not add a dependency for ordinary learning. Onboarding and installation remain with Task 31. | Stories 1–8, 11–12; D1–D6 |
| [§11 scenario 30](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), line 456 — platform acceptance | Runner portion only: native local transport, checks in pinned Python, Go and TypeScript profiles, profile changes, stopping and exact cleanup, with evidence limited to the tested environment. No claim about completed installation, updates or acceptance on all target platforms. | Stories 2–14; D2–D7 |
| [Owned screen groups and state names](../dsh-learn-roadmap/screens.md#screen-groups) | None. `CODE`, `CODE-RUN` and `CODE-UNAVAILABLE` belong to Tasks 32, 57 and 33. The programming editor in C-12 is not a runner UI. No snapshots, components or UI states are applicable. | D1; no screen story |
