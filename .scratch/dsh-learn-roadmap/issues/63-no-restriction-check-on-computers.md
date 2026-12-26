# 63: Stop testing Docker on the learner's computer

**Stage:** Stage 4: practice with code execution

**Blocked by:** 56

**Issue:** #97

**Status:** resolved

**Sources:** owner's decision of 2026-12-26, quoted in Context; [code practice](../../../docs/business-logic/code-practice.md#пределы-и-изоляция): LIMIT-13, LIMIT-15, ENV-34, ENV-36; contracts [`getStatus`](../../../docs/contracts/exercises.md#getstatus), [`putChange`](../../../docs/contracts/exercises.md#putchange), [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), [causes of unavailability](../../../docs/contracts/exercises.md#причины-недоступности); [What to test](../../../AGENTS.md#what-to-test)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** TD §7; rules LIMIT, ENV

**Tickets:** about 2.

## Context

[Task 56](56-closed-container.md) built a self-check into the product: during an installation, and again after every other version of Docker, the execution server starts containers on the learner's computer and proves thirteen restrictions, one by one. That tests Docker, not our code.

The owner decided on 2026-12-26 to remove it: Docker is tested by its makers. The restrictions stay switched on. His earlier condition LIMIT-13, that tests confirm the restrictions before running and submitting are enabled, is met by the runs recorded in Task 56: 13 of 13 on Docker 29.1.3, Linux amd64, with each of the three base languages as the first one.

## Goal

A learner installs the environment without a self-check of Docker, and an update of Docker closes nothing. Every container still starts with all restrictions.

## Scope

- **Remove from the execution server** the proof of the restrictions with its probe programs, evidence, saved results and named failures; the step `verifying-isolation`; the change `verify`; the fields `isolation` and `isolationVerifiedAt` of the status; the refusal `isolation-not-verified`.
- **Keep** every option of the [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), the check that Docker answers and reports support of the limits (ENV-34), the six control runs of each language (ENV-10), the order of outcomes and the clean-up of own containers.
- **Documents in the same pull request:** the contracts of the execution server and their entities, the rules named below, the technical design §7, and the Tasks that rely on the self-check: 31, 33, 35, 37 and 62.
- Interrupted changes of the kinds that remain recover as before.

## Business logic

| Rules | What this Task does |
| --- | --- |
| LIMIT-13 | Stays in force. Its text names the evidence: tests of this project, recorded for a release, not a check on the learner's computer |
| LIMIT-15 | Replaced under its number: an installation proves the languages by their control runs and does not test the restrictions |
| ENV-36 | Replaced under its number: another version of Docker starts no check and closes nothing |
| ENV-34 | Loses the sentence that the restrictions are checked after the consent |
| LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14, LIMIT-16 | Unchanged: each has its option in the command that creates a container |

LIMIT-15, ENV-34 and ENV-36 had the status `предложение`. The new texts of LIMIT-15 and ENV-36 are `утверждено`, source: the owner's decision of 2026-12-26.

**States.** The first language goes from `downloading` to `control-runs`. The environment is ready when Docker is available and a language profile is `ready`. The cause `limits-not-verified` keeps one meaning: the common gate of LIMIT-18 is closed, until [Task 33](33-runner-unavailable-limits.md) opens it.

## Data

The private state file of the execution server no longer keeps results of the proof. No release has written such a file, so there is no migration: an unknown field from a development build is treated like any other damaged state.

## Contract

This Task owns no operation. It changes the internal contract of the execution server, which no browser and no agent tool calls: `getStatus` loses two fields, `putChange` one kind and one step, and the errors one code. The caller's rule becomes: a run is allowed when `docker.available` is true and the needed profile is `ready`.

## Dependencies

- Blocking: [Check code in a closed container](56-closed-container.md) supplies the server and the recorded evidence.
- Consumers: [Choose and install the optional execution build](31-execution-build-consent.md) builds the installation without the self-check, so it starts after this Task.

## Acceptance Criteria

- [x] An installation of the first language goes from the download to its six control runs; no container is started to test a restriction.
- [x] Another version of Docker changes neither the status nor the availability of a ready language and starts nothing.
- [x] A test of our own code fails when any option of the container table is missing from the create command, for all three languages.
- [x] The source, the package and the contracts no longer contain the proof, its probe programs, `verify`, `verifying-isolation` or `isolationVerifiedAt`; Tasks 31, 33, 35, 37 and 62 no longer ask for them.
- [x] One existing run with real Docker installs a language, reaches `ready` and removes its own containers.

## Testing

- Reuse the present tests of the create command and of the installation; delete the tests of the proof together with its code. Everything except the last criterion runs with a substitute for Docker.
- The last criterion is one run of the existing product test with one language. No study of Docker, no other languages, no repetition of the thirteen restrictions.
- `pnpm run check` and, because the package contents change, `pnpm run check:package`.

## Out of Scope

Weaker restrictions, another container runtime, the control runs of a language, the opening of the gate by Task 33, and anything the learner sees in the panel.

## Preparation

### Facts from the project

- **Readiness is not release admission.** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), lines 336–350, requires real runs before declaring the optional local environment ready and leaves installation out of the panel. [ENV-09/10/34/36](../../../docs/business-logic/code-practice.md#выбор-практики-и-установка-среды), lines 46–50, distinguish the six outcomes, the pre-consent capability check and the old version-triggered self-check. [LIMIT-03/05/06/13–18](../../../docs/business-logic/code-practice.md#пределы-и-изоляция), lines 329–345, and [TD §7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность), lines 348–369, separate container restrictions from release evidence. [Unavailable reasons](../../../docs/contracts/exercises.md#причины-недоступности), lines 1867–1885, give the common LIMIT-18 gate and precedence. `limits-not-verified` remains the gate reason, not a local Docker proof result.
- **Current server and wire shape.** [Profile installation](../../../packages/learn/src/host/practice/service/runner/profile-state.ts#L19-L60) currently pulls, runs a restriction proof, then qualifies the profile; `verify` can run the proof alone. [Engine information](../../../packages/learn/src/host/practice/service/runner/docker-engine.ts#L47-L60) reads OS, architecture and version; [status](../../../packages/learn/src/host/practice/service/runner/engine-status.ts#L35-L60) uses the Linux response for availability and version for the proof. This code does not attest individual capabilities; ENV-34's reported capabilities remain part of the future installer check ([Task 31](31-execution-build-consent.md#testing), line 157). [Status types and operation](../../../docs/contracts/exercises.md#типы-сервера-выполнения), lines 2524–2564 and 2680–2682, describe the obsolete fields; `RunnerProfile.verifiedAt` is the time of successful control runs and stays. [Change and error contracts](../../../docs/contracts/exercises.md#putchange), lines 2635–2662, 2801–2842 and 2993–3006, identify the obsolete `verify`, `verifying-isolation` and `isolation-not-verified` separately from recovery and stop.
- **Boundaries that stay.** [Container contract](../../../docs/contracts/exercises.md#контейнер-одной-проверки), lines 2844–2867, governs every create option, including the existing bounded Go temporary workspace. [Outcome priority](../../../docs/contracts/exercises.md#предел-раньше-отчёта), lines 2903–2916, and [cleanup and recovery](../../../docs/contracts/exercises.md#восстановление-и-уборка), lines 3010–3015, remain in force. [State codec](../../../packages/learn/src/host/practice/service/runner/change-state-codec.ts#L35-L65) currently stores proof fields; [load](../../../packages/learn/src/host/practice/service/runner/restore-runner-state.ts#L12) and [save](../../../packages/learn/src/host/practice/service/runner/change-state.ts#L53-L56) already reject unknown or invalid state. [Private transport](../../../docs/contracts/exercises.md#доступ-и-транспорт), lines 2515–2522, and [Integrations](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36, are unchanged; no new native DSH API is needed.
- **Evidence and reusable test seams.** [Task 56](56-closed-container.md#open-go-qualification-evidence), lines 174–181 and 189–191, records the accepted Linux x86_64 / Docker 29.1.3 evidence: 13/13 restrictions and 6/6 controls for Go-first at the recorded revision, completing the three first-language orders and 18 controls across their recorded revisions. It does not qualify every platform or the future trial mode. [Create regressions](../../../tests/host/practice/container-run.test.ts#L25-L69) already compare independent expected command arguments and limits for the three languages; [install tests](../../../tests/integration/practice/runner-install-profile.test.ts#L516) already name the six controls. [Existing native product case](../../../tests/integration/practice/runner-native-product.test.ts#L458-L520) exercises install, typed status and cleanup; it currently also requires the proof that this Task removes. [What to test](../../../AGENTS.md#what-to-test), lines 60–68, limits real-tool coverage to the adapter's normal call and answer.
- **Downstream documents.** [31](31-execution-build-consent.md#scope), lines 34, 75–86 and 128–157, assumes proof at install and after a Docker update; [33](33-runner-unavailable-limits.md#scope), lines 34, 97–115 and 135–142, mixes release admission with a local proof and restoration; [35](35-languages-add-remove.md#contract), lines 33, 71 and 142–153, uses proof before switching versions; [37](37-platforms-updates.md#business-logic), lines 54, 74–80 and 138–154, expects a new local proof and proof fields in status; [62](62-rust-exercises.md#contract), lines 47, 72 and 88–97, mixes pinned-profile release evidence with local readiness. The named stale assumptions belong to this Task's later documentation change; Task 56 stays as historical evidence.
- **Design.** The [revision 2295 package](../../design-remaining-2084/coding-agent-current/README.md), lines 5–13, and [screen and component ownership](../screens.md#screen-groups), lines 37–39, 58 and 92, assign the related UI groups and C-12 to other Tasks. [DESIGN.md](../../../DESIGN.md#practice-code), lines 357–360, treats the displayed limits as fixtures. This Task owns no screen, snapshot or component; nothing in the design conflicts with the PRD.

### Decided by Dot

- **Two independent decisions at runtime.** Before the first image, keep existing engine availability, pin and platform checks; do not turn ENV-34's metadata into evidence of enforcement or add another probe. After download go straight to the six controls. An Engine version change alone may update `docker.engineVersion`, but leaves a ready profile and its control timestamp intact, starts no change and does not open or close LIMIT-18. An actual unavailable Engine or failed control still follows its existing path. This preserves existing status diagnostics without treating a version as an admission decision.
- **One paired prerelease contract.** Update both ends and the strict status decoder together on the existing local route. Clarify the old "shape never changes" prose at [Access and transport](../../../docs/contracts/exercises.md#доступ-и-транспорт), line 2519, for this correction before the first learner installation (Task 31); do not add compatibility handling for older development shapes. No released state needs migration: keep rejecting unknown development fields, preserve invalid bytes and leave recovery for remaining changes intact. Neither the transport nor access policy changes.
- **Verify our own behavior.** Reuse the exact create-argument tests and substituted install, status and recovery tests. A changed Docker version alone must not start work; controls, outcome precedence and cleanup remain independently checked. Reuse the native product case once with one language, checking six normal outcomes, `ready` and exact owned cleanup. Remove tests that only proved the deleted self-check; do not repeat Task 56's restriction matrix or add a new framework. Keep Task 33's release gate and release evidence distinct from the learner's install/restore/update; keep platform and Rust profile acceptance in their own Tasks without requiring a product-side proof.

### Owner answers

- 2026-12-26 UTC — Remove only the product's local Docker restriction self-check, including on an Engine version change. Keep every restriction and create option, the six controls, ENV-34, outcome and cleanup, LIMIT-13 evidence and the closed LIMIT-18 gate until Task 33. Use one existing native product case with one language later; do not retest Docker. See [Context](#context), lines 21–25, and [Testing](#testing), lines 73–77. No new owner decision is needed for preparation.

## Product check

- **Initial attempt at `9b9d140` — no test launch.** The executor failed with `PI_AI_ERROR` after checking the worktree and evidence targets. At the time no native job ID, output or exit status could be recovered. The later call audit found only checkout and evidence-target verification, not a Docker or test launch; no matching native Vitest process remained. There was no admitted install or original cleanup to reconcile.
- **Decided by Dot, 2026-12-26 — recover without repeating or extending coverage.** After verifying that the initial attempt did not launch, run the existing case once directly from the Task worktree, with an exact name filter and durable, separate stdout, stderr and exit files opened before starting. Change no code and make no additional Docker checks beyond the native case and its required Engine identity preflight.
- **Native Python — passed at `b9824af1534a8baa982be2c8184fe323cc2ff13c`.** [“qualifies the shipped controls with Python as the first native profile”](../../../tests/integration/practice/runner-native-product.test.ts#L442-L499), Linux x86_64 / Docker 29.1.3: exit 0, one case passed, nine excluded, 29.382 s for the case. Typed `install-profile` was admitted in `downloading` and finished with all six expected controls (`correct`, `wrong`, `compile-error`, `runtime-error`, `time-limit`, `memory-limit`). Typed `getStatus` asserted `ready` and a populated date-time `verifiedAt` for `python-3.13-r1`; cache traffic and the timestamp value were not measured in the log. Typed `remove-all` finished without a failure reason; the inventory filtered to this exact installation was empty, typed status had no profiles or active change, and the temporary test home was disposed. No foreign container or image comparison is claimed. Sanitized complete evidence: `.local/task-runs/dsh-learn-roadmap-63/step6-native-python-recovery.{stdout,stderr,exit}`.
- **Archive and offline evidence.** `pnpm run check:package` at `225bac2` exited 0; only Markdown differs through `9b9d140`. Inspection of the retained allowlisted build files and runner source found no retired proof markers; no archive was rebuilt. The exact create arguments for all three base languages, the version-only status read, typed changes and recovery remain covered by [ticket 01](../../dsh-learn-roadmap-63/issues/01-qualify-without-self-check.md#ticket-self-check). Evidence: `.local/task-runs/dsh-learn-roadmap-63/`, prefixes `group-2-package` and `step6-packed-identity`.
- **Disposable stand/panel not applicable.** The execution server is not wired into the packed Host or Web entries; this change adds no panel, chat, mounting or model behavior. Port 43182 was not used. No learner submission, trial run, other native language or Docker restriction matrix was run as part of this step.

## Outcome

- [PR #110](https://github.com/swimmwatch/dsh-learn/pull/110) closes #97. Base `5171f7ddbbd733158c2b4125bd7726e28dd72159` was merged with both sides unchanged. The tree comparison `b9824af..2088e5d` found only Markdown changes: this Task record and nine unrelated module-preparation documents. There were no changes to runner, tests, tooling or dependency inputs. The changelog was recorded under `Unreleased` for #110.
- Required `pnpm run check` at `2088e5d` exited 0: 1035 passed, 2 native skipped, 31 offline stand checks passed and 1404/1404 branches covered. Whitespace and full commit messages passed. The [review-head CI run](https://github.com/swimmwatch/dsh-learn/actions/runs/51949720279) at `5ed920e8d024004627505ea578646b54e600c416` passed all five jobs: Linux, macOS, Windows, package and commits. The resolved commit still requires CI on its own exact head before merge.
- Both tickets are resolved. [Final review](../../dsh-learn-roadmap-63/issues/02-align-readiness-guidance.md#comments) is clean after targeted confirmation by the original reviewers. The [product check](#product-check) passed with one native Python case at `b9824af`; the documentation-only merge did not warrant repeating it. The prior local packed check and marker inspection remain applicable, and the PR package job passed. No disposable stand, model, UI scenario or learner execution was run.

**What the owner can try:** Nothing new in the panel or chat. The native Python case verifies shorter internal qualification and exact owned cleanup. LIMIT-18 was not opened.

## Comments

- 2026-12-26 — Claimed by dsh-learn-roadmap-63.
