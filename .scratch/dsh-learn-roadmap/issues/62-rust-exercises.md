# 62: Solve Rust programming exercises

**Stage:** Stage 4: practice with code execution

**Blocked by:** 34, 35

**Issue:** #93

**Status:** needs-triage

**Sources:** [PRD §9.1](../../dsh-learn/prd.md#91-проверка-заданий), [§9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), [§11, scenarios 24–26 and 28](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части); technical design [§5](../../dsh-learn/technical-design.md#5-языковой-профиль-и-установка-новых-языков), [§6](../../dsh-learn/technical-design.md#6-цикл-проверки-и-контракт-результата), [§7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность), [§9](../../dsh-learn/technical-design.md#9-лицензии-и-обновления); [code practice](../../../docs/business-logic/code-practice.md): [LANG](../../../docs/business-logic/code-practice.md#языки), [GENX](../../../docs/business-logic/code-practice.md#подготовка-заданий-с-тестами), [LIMIT](../../../docs/business-logic/code-practice.md#пределы-и-изоляция), ENV-10, CODE-35, CODE-37–CODE-39; contracts [execution server](../../../docs/contracts/exercises.md#сервер-выполнения), [outcomes](../../../docs/contracts/exercises.md#исход-запуска-и-результат), [file with tests](../../../docs/contracts/tools.md#файл-с-тестами), [language profile](../../../docs/contracts/entities/practice.md#languageprofilerecord); [screens](../screens.md), [DESIGN.md](../../../DESIGN.md), [design package](../../design-remaining-2084/coding-agent-current/README.md); official [Exercism Rust Test Runner](https://github.com/exercism/rust-test-runner) and [Exercism Rust track](https://github.com/exercism/rust)

**Designs:** CODE, CODE-UNAVAILABLE, CODE-RUN (only if trial run is proved), C-12

**Owns:**

**Shares:** PRD §9.1, §9.1.1; TD §5, §6, §7; scenarios 24, 25, 26, 28; screens CODE, CODE-UNAVAILABLE, CODE-RUN, C-12; rules ENV, LANG, CODE, GENX, LIMIT, UNAV, PLAT

**Tickets:** about 4–5.

## Context

The ordinary `code` step submits programs to tests, and Task 34 adds the proof before publication. Task 35 supplies a shipped list of language profiles and a way to add or remove one. Rust is not one of the base profiles. It needs one proved profile, not another kind of exercise or another runner framework.

## Goal

The learner can add a verified Rust profile through the agent, receive and solve a generated Rust exercise in the existing code step, and remove Rust without changing existing courses or results.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Technology.** Use the official ready-made Exercism Rust Test Runner in Task 56's ordinary restricted local Docker container, new for every run. Use the existing Exercism Rust track for verified exercise layout and, where useful, attributed fixtures. Reuse the CodeMirror 6 editor with Rust highlighting; no new board, interaction, exercise kind or execution path. No code or tests go to exercism.org or another service.
- **Upstream evidence, 2026-12-26.** Runner `main` at [52765d4](https://github.com/exercism/rust-test-runner/commit/52765d47cbf01667f8cf29d56693e7c97e599da7) [takes `slug`, `input_dir` and optional `output_dir`](https://github.com/exercism/rust-test-runner/blob/52765d47cbf01667f8cf29d56693e7c97e599da7/src/cli.rs) and [writes `results.json` from offline Cargo tests](https://github.com/exercism/rust-test-runner/blob/52765d47cbf01667f8cf29d56693e7c97e599da7/src/main.rs). The source uses nightly JSON output and has its own 15 s timeout; its [Dockerfile](https://github.com/exercism/rust-test-runner/blob/52765d47cbf01667f8cf29d56693e7c97e599da7/Dockerfile) prepares a local dependency cache. The [track example](https://github.com/exercism/rust/blob/6cdd0231a1370dbad4aa90720c28cd9ea68aee48/exercises/practice/hello-world/Cargo.toml) warns that not all Cargo dependencies are available. Generated fixtures must build offline with the exact image and must not require dependency downloads or changes to isolation.
- **Image and pin.** [Docker Hub metadata](https://hub.docker.com/v2/repositories/exercism/rust-test-runner/tags/79d0ff4aa27641a70990a09a20a911f6aa37d237) for `exercism/rust-test-runner` lists `linux/amd64` and candidate digest `sha256:f2b4add5789d3f35d2b2da50164b2036bb65c8489cd7ba6fb8ce69f3a5260233` under source tag `79d0ff4aa27641a70990a09a20a911f6aa37d237`. The newer source SHA had no matching tag when checked. A source SHA is not an image pin, and the digest in the Dockerfile is for a base image. Metadata alone does not prove availability by digest, build provenance, toolchain version, compatibility with the typed runner or platform support. Before offering Rust, verify the registry manifest and platform digest, source correspondence, actual toolchain version, invocation and report behavior on that image. Choose measured limits within the existing contract; a runner timeout or a Cargo failure does not by itself establish a learner limit or compile error. If the official image does not fit, leave Rust unavailable and record why. Do not fall back to `latest`, another image or a different runtime.
- **Licences and delivery.** The [runner licence](https://github.com/exercism/rust-test-runner/blob/52765d47cbf01667f8cf29d56693e7c97e599da7/LICENSE) is AGPLv3; the [track licence](https://github.com/exercism/rust/blob/6cdd0231a1370dbad4aa90720c28cd9ea68aee48/LICENSE) is MIT. Verify licences against the chosen revisions and include exact sources, versions and notices using the release gate of Task 37. A copied or adapted exercise retains its origin, commit and applicable licence. Add just the Rust entry to the registry of Task 35: digest and architecture, measured version and all eight limits, capabilities, parsing rules, fixed control solutions, and highlighting. No unsupported architecture is offered on the strength of the registry alone. Do not change existing pinned profiles or exercise assignments.
- **Trial run.** Default to `trialRun: false`. Offer it only if the existing Task 57 `program` path works with the same pinned image, passes a real fixed own-input control, has release evidence for all restrictions of that mode, and Task 34 proves that this exercise's reference runs as a program. It uses no test or reference file. Otherwise the button stays absent and test submissions still work. Do not build a parallel path or enable `outputComparison`.

## Business logic

**Actors.** The learner asks and consents, then writes and submits. The agent prepares the exercise and explains unavailability. The plugin server decides readiness, attempts and points; the typed execution server runs the pinned image and returns a bounded outcome.

| Rules | What this Task does |
| --- | --- |
| LANG-02–LANG-09, ENV-10 | The catalog and existing consent and permission govern installation. The installed profile is ready only after the fixed controls pass on that computer. An unsupported or failed Rust install leaves other profiles working. |
| LANG-10–LANG-16, CODE-35 | Removal names affected exercises and active checks, closes new Rust checks and lets an active check finish on its pin. Code, highlighting, tests, attempts and points stay; reinstalling the same proved profile restores checking. |
| GENX-01–GENX-05, GENX-07–GENX-08, GENX-12–GENX-14 | Run the reference, an alternative correct solution and a wrong solution that builds and fails a named test; the starter must not pass. Build time counts toward the half-limit for the reference. Recheck readiness before publication; preparation spends no attempt. |
| LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-12–LIMIT-19 | Before offering the pin, record release evidence of the product's restricted request and normal outcome on the exact image for each enabled mode. The same release gate applies; local readiness comes from the fixed controls, not another restriction check. Reject invalid reports; the established limit precedes the report. |
| CODE-20, CODE-29, CODE-33, CODE-34, CODE-37, CODE-38, UNAV-03, UNAV-08 | Classify wrong answers, compiler diagnostics, runtime failures and established time or memory limits by the observed source of the outcome, not the exit code alone. A missing dependency in the check setup, invalid report, failed reference or environment failure is technical and spends no attempt. |
| CODE-03, CODE-39, PLAT-03, PLAT-08 | A proved trial run does not count; unproved modes, systems and architectures are not advertised. Emulation is named and proved separately if ever offered. |

The proposals behind ENV-10, LANG-03, CODE-37–CODE-39, GENX-12–GENX-14 and the inherited limits and platform checks keep their status in the source rules. No new rule group is introduced.

**States and edge cases.** Reuse Task 35's `absent` → `installing` → `ready` or `error`, and `ready` → `removing` → `absent`. No new run starts on a missing, removed, broken or unproved profile. Apply CODE-37 before the first result without full points on this profile and computer: a failed reference makes it `checker-error`. Follow the same rule for compiler diagnostics pointing to a test and rerun the reference when no source is named. Keep the saved code and all earlier results. An upstream timeout without evidence of a workload limit does not spend an attempt. Do not let a report or diagnostic expose hidden test content, hidden values or runtime diagnostics, raw reports, host paths, environment values or secrets through the panel, events or normal agent tools. Existing authorized dispute disclosure is unchanged and does not include environment data.

**Different from Stepik.** Local optional execution follows the same rule as the other code profiles: the learner agrees to install it, not to send code to a service.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `languageProfileId`, `language`, `version`, `imageDigest`, `architecture`, `limits`, `capabilities`, `state`, `reason`, `verifiedAt` | Stored as a new profile through Task 35. The available option is derived from the shipped catalog. Existing pins stay unchanged. |
| [CodeForm](../../../docs/contracts/entities/practice.md#codeform) and [CodeLanguage](../../../docs/contracts/entities/practice.md#codelanguage) | Pinned profile, starter code, file name, time and memory limits, `trialRunSupported` | Stored in the step version; current availability is derived. |
| [CodeKey](../../../docs/contracts/entities/server-only.md#codekey) and [ContentOriginNote](../../../docs/contracts/entities/course.md#contentoriginnote) | Rust solution, test and helper files, named open and hidden tests, reference, source and licence | Check files and reference stay server side according to the existing contracts; origin is stored with the step. |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) and [CodeCheckResult](../../../docs/contracts/entities/practice.md#codecheckresult) | Frozen answer, `runLanguageProfileId`, outcome or technical failure | Stored by ordinary submission; a technical failure creates no attempt. |

No new table, record kind or exercise kind. The existing profile readiness record and publication write decide when each becomes usable. Removal and restart do not rewrite existing courses, drafts, attempts or scores. Keep raw reports and runner diagnostics behind the existing server-only boundary.

## Contract

This Task owns no operation. It extends the existing code paths by one profile:

- `learn_profile_read:practice`, `learn_environment_change:add-language`, `learn_environment_change:remove-language` and `learn_environment_change:update` use Task 35's registry, confirmation and state. Installation from the initial selection uses the same control runs after download, not another installer. Follow the [execution server version rule](../../../docs/contracts/exercises.md#доступ-и-транспорт) for a new shipped profile; an outdated environment sends no run, spends nothing and is updated only by the existing path.
- `learn_module_write:step`, `learn_module_write:check` and `learn_module_write:publish` use Task 34's `code` implementation and `unit-tests` proof; update the existing preparation guidance for Rust file layout, naming and offline constraints. No exercise or caller selects an arbitrary image, command or dependency source.
- `getStep`, `saveDraft`, `submitAnswer` and `resolveSubmission` keep the existing code shape, error order, scoring and sanitized results. `startTrialRun` and `getTrialRun` remain unchanged and apply only with both verified flags.
- **Internal contract:** [`getStatus`](../../../docs/contracts/exercises.md#getstatus), [`putChange`](../../../docs/contracts/exercises.md#putchange) and [`putRun`](../../../docs/contracts/exercises.md#putrun) use the existing typed requests. The Rust profile supplies `unit-tests` file layout, runner invocation and reading rules for the pin; it maps the result to the common result types and does not expose the runner report. `program` is conditional as above.

**Lists and events.** No new list or event: reuse `practice`, `draft`, `submission` and `progress`, and `trial-run` only if enabled.

## Dependencies

- Blocking: [Generate executable exercises with checked tests](34-executable-generation.md) (#55) supplies writing, checking and publishing ordinary `code` exercises and their test inputs.
- Blocking: [Add and remove languages through the agent](35-languages-add-remove.md) (#56) supplies the registry, profile lifecycle and installation and removal paths.
- Inherited, not extra blockers: both depend on [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) (#54), which supplies the release gate, evidence requirements and unavailable states. Task 33 already depends on [Try code with an own input](57-trial-run.md) (#53), which in turn comes after [Run and submit code in the panel](32-run-submit-code.md) (#52). [Check code in a closed container](56-closed-container.md) (#50) comes through Task 31 and supplies the typed local execution and isolation. The existence of Task 57 does not make Rust trial runs mandatory.
- Related, not start blockers: [Solve SQL exercises](51-sql-exercises.md) (#57) is a sibling profile with the same direct blockers. [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) (#59) owns the general platform matrix and package notice gate, which still applies before release. Rust does not require that Task to start, claim support on its systems, or add Rust to its acceptance matrix. No new dependency on Rust is added to any existing Task.

## Acceptance Criteria

- [ ] Before Rust is offered, the official ready-made image is tied to a verified source, immutable platform pin, architecture, toolchain version and licence. Release evidence covers all 13 restrictions of the product's call for each enabled mode on that exact image, with the expected product outcomes. Only proved configurations are offered and the release notice gate is preserved (LIMIT-13, LIMIT-17, PLAT-03).
- [ ] Six real fixed controls on the pin produce the expected correct, wrong, compile, runtime, time and memory outcomes. Actual reports and limit signals map to the existing result types; malformed, extra, repeated or missing results are handled per LIMIT-19. Technical failures, including a failed reference, spend no attempt or points. No normal learner or agent response discloses hidden content or environment data (ENV-10, CODE-33, CODE-34, CODE-37, CODE-38).
- [ ] Through the native lifecycle the learner consents, installs Rust, sees it become ready after the six expected control outcomes, removes it and can reinstall it for the same exercise. A failed install and a removal leave old courses, pinned profiles, code and earlier results unchanged; active work stays on its pin (LANG-04–LANG-16, LIMIT-15).
- [ ] With practice enabled, a generated Rust `code` exercise passes Task 34's real reference, alternative, wrong and starter checks before publication, and ordinary panel submission yields the existing score and attempt behavior. The same highlighted editor works when Rust is unavailable, with the existing cause and no new check. The layout follows panel width and board density, has one loading indicator per request and works in all four existing themes with at least 3:1 contrast for essential borders, state and focus (GENX-03–GENX-08, GENX-12–GENX-14, CODE-35, UNAV-03, NAV-46).
- [ ] The trial button stays absent unless the current Task 57 path passes the real own-input control, release evidence covers its restrictions, and the exercise reference runs as a program. When offered, it uses no hidden files and leaves attempts, points and completion unchanged (CODE-03, CODE-23, CODE-39).

## Testing

- Use recorded, sanitized fixtures from the exact digest for parser and precedence tests, including wrong versus panic, compiler errors in solution versus test setup, the runner's own timeout, offline dependencies, and a valid-looking report after an established limit. Add malformed, oversized, repeated, extra and missing report cases and service checks of no attempt, no disclosure and unchanged old profiles and course data.
- Check the complete restricted requests for Rust with a substitute following [Task 33's release evidence requirements](33-runner-unavailable-limits.md#acceptance-criteria). On an authorised disposable stand with real local Docker and harmless fixtures, record the fixed controls, the normal native add/ready/remove path and ordinary preparation, publication and panel submission for the pin. Use the existing component seam for Rust highlighting, keyboard and availability; compare with the current boards. Use a real model for the authored end-to-end case only under the authorised future Task-run checks.
- Record the source revision, exact image and platform digest, OS, architecture, Docker and Rust toolchain versions, actual outcomes and sanitized evidence. Missing image, proof or hardware is not a pass. Run the existing applicable workflow checks, including `pnpm run check` and `pnpm run check:package` when package contents change.

## Out of Scope

No other languages, SQL or HTML/CSS work, runtime or runner framework, substitute or custom image, remote execution, new UI design, arbitrary Cargo downloads, or independent cross-platform certification. Do not repin old profiles, migrate old courses, or change the execution release gate or result trust policy.
