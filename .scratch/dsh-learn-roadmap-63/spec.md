# Task 63: Stop testing Docker on the learner's computer

## Problem Statement

Installing a language spends time checking Docker restrictions on the learner's computer before it checks whether the language works. A change of Docker version can trigger that work again and block an otherwise ready profile. The restrictions must still apply to every check, whether or not the learner has just updated Docker.

## Solution

After the learner consents, qualify each language with its existing six control runs. Keep Docker availability and reported capability checks, but remove the product's local restriction self-check. A version change alone does not interrupt readiness. Keep the restrictions in every container, record restriction evidence at release verification, and leave the common learner-execution gate closed until Task 33.

## User Stories

1. As a learner installing or adding a language, I want its download to lead directly to its control runs, so that readiness reflects whether the profile works rather than a separate Docker self-check.
2. As a learner with a ready language, I want a Docker version change alone to leave it ready, so that an update does not trigger a repeat check or make me wait.
3. As a learner whose Engine stops responding or whose language fails a control run, I want the actual failure reported through the existing path, so that removing a self-check does not hide a broken environment.
4. As a learner who interrupts setup, I want the existing recovery and cleanup for the remaining changes, so that unrelated containers and previously ready profiles are not affected by the removal of the self-check.
5. As a learner using local practice once it is enabled, I want all container restrictions and the existing outcome rules still applied, so that the shorter setup does not weaken the execution boundary.
6. As a release maintainer, I want evidence of the project's restrictions separate from ordinary installation, so that a ready profile cannot open submission or trial runs before release admission.

## Implementation Decisions

- **D1 — Qualify the profile (ENV-09/10, LIMIT-15).** `install-profile` goes from `downloading` directly to `control-runs`. A profile becomes `ready` only after the six expected outcomes: correct, wrong, compile or syntax error, runtime error in one test, time limit and memory limit. A mismatch keeps the existing `error` path; `RunnerProfile.verifiedAt` still records successful controls. Installation, restoration, and language or server updates no longer call a separate restriction proof.
- **D2 — Separate availability from version (ENV-34/36).** Preserve ordinary Engine availability, shipped pin and platform selection, and the installer requirement to read the Engine's reported support without starting a container before consent. Do not add a capability probe to this server. With Docker available and the requested profile `ready`, a version change alone may update `docker.engineVersion`, but leaves readiness and the control timestamp unchanged, starts no change or container, and does not affect release admission.
- **D3 — Remove the proof as a single private change.** On the existing typed local route, update both peers and strict validation together: remove `isolation` and `isolationVerifiedAt` from `getStatus`, `verify` from the change kinds, `verifying-isolation` from the steps, and `isolation-not-verified` from the errors. Remove the proof programs, evidence, proof-only failures and persisted proof fields. No compatibility path or migration for pre-release state: reject invalid or unknown state without overwriting it. Leave recovery, stopping and cleanup for the remaining changes intact.
- **D4 — Keep every execution restriction and outcome.** Preserve all create options for the pinned fresh container and all existing limits, including the bounded Go temporary workspace. Preserve outcome precedence, exact ownership and cleanup; a cleanup failure does not replace the outcome.
- **D5 — Keep release admission separate (LIMIT-13/18).** Record evidence for the release, not on the learner's computer. `limits-not-verified` means the common admission gate is closed, in its existing precedence. This Task does not open it or permit learner submissions or trial runs. Task 56's recorded evidence stays historical and is not platform or trial-run qualification.
- **D6 — Align only the named documents.** Update the execution-server contract and entities, the named practice rules, technical design §7 and Tasks 31, 33, 35, 37 and 62. Remove their local-self-check assumptions without removing existing release, platform or Rust profile acceptance requirements. Keep Task 56 unchanged.

## Testing Decisions

- Reuse existing runner integration seams with a substitute for Docker. Observe the install transition, all six controls, ordinary failures, version-only status reads with no new work, the paired contract, and recovery of remaining changes. Keep ordinary outcome and owned-cleanup regressions. Use independent expected create arguments and limits for Python, Go and TypeScript; a missing restriction must fail the test of our request.
- Later, run the existing native product integration once with one language and harmless control solutions: `install-profile` finishes with six expected controls, typed `getStatus` reports `ready`, and cleanup removes exactly the owned containers. Remove proof-only tests, not the normal integration. No new framework, Docker restriction matrix or tests of the tool itself. Implementation verification includes `pnpm run check` and `pnpm run check:package`.

## Out of Scope

New APIs or UI, installer or onboarding changes, new language or platform qualification, another runtime, changes to the control runs or container restrictions, and opening LIMIT-18. No design groups, snapshots, components or panel states are assigned to Task 63.

## Further Notes

### PRD scenario trace

Only the affected portion of each [PRD §11 scenario](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) is mapped. State names are execution-server states and existing reasons, not screen names.

| Scenario | Stories and decisions | State or observable result |
| --- | --- | --- |
| 23 — initial installation ([line 449](../dsh-learn/prd.md#L449)) | Stories 1, 5; D1, D2, D4 | After consent: `downloading` → `control-runs` → profile `ready`; no local proof phase. |
| 24 — add a language ([line 450](../dsh-learn/prd.md#L450)) | Stories 1, 3; D1, D3 | Existing `install-profile` path: `control-runs` leads to profile `ready` or `error`; no new UI or early readiness. |
| 26 — technical unavailability ([line 452](../dsh-learn/prd.md#L452)) | Stories 2, 3, 6; D2, D3, D5 | Preserve existing reasons such as `server-not-responding` and `language-profile-broken`. `limits-not-verified` is only the closed common gate, not a local failure or a Docker version change. |
| 29 — later enabling ([line 455](../dsh-learn/prd.md#L455)) | Stories 1, 4; D1, D3 | Only the runner installation used after consent changes: `downloading` → `control-runs`; existing `failed`/`stopped` handling remains. Choice, import and course history are unchanged. |
| 30 — installation, update and cleanup across platforms ([line 456](../dsh-learn/prd.md#L456)) | Stories 1, 2, 4, 5; D1–D4 | Control runs still produce `ready`; version-only change leaves it `ready`; owned cleanup is unchanged. The one native integration is not platform acceptance. |

Sources: [accepted preparation](../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md#preparation), [execution decision](../../docs/adr/0003-local-practice-execution-boundary.md#L7) and [control-run vocabulary](../../GLOSSARY.md#L99-L101).
