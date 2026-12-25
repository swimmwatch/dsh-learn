# 61: Decide the code structure

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 45

**Issue:** #85

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [technical design](../../dsh-learn/technical-design.md) §4, §4.1, §4.3, §8.1; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md), [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md), [ADR 0003](../../../docs/adr/0003-local-practice-execution-boundary.md); [contracts](../../../docs/contracts/README.md): [how the mechanism is chosen](../../../docs/contracts/README.md#как-выбран-механизм), [conventions](../../../docs/contracts/conventions.md) ([names](../../../docs/contracts/conventions.md#имена), [public types](../../../docs/contracts/conventions.md#публичные-типы), [errors](../../../docs/contracts/conventions.md#ошибки), [streams](../../../docs/contracts/conventions.md#потоки), [HTTP routes](../../../docs/contracts/conventions.md#http-маршруты), [agent tools](../../../docs/contracts/conventions.md#инструменты-агента)), [catalogue of operations](../../../docs/contracts/operations.md), [agent tools](../../../docs/contracts/tools.md), [`listCourses`](../../../docs/contracts/reading.md#listcourses); [code practices of the gateway plugin](../../../docs/research/plugin-code-practices.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style) "Architecture and programming style" and "Code boundaries"; [linting](../../../docs/LINTING.md); the package layout, RPC build and ESLint of [Task 45](45-package-rpc-storage.md); for commits and pull requests: `.github/pull_request_template.md`, `commitlint.config.js`, the CI job `commits` in `.github/workflows/check.yml`, the skill `pr` in `.agents/skills/pr/`, [pull request and merge](../../../WORKFLOW.md#pull-request-and-merge), [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** TD §4, §4.1, §8.1

**Tickets:** about 3.

## Context

The principles of the code stand in AGENTS.md: one owner per rule, cohesive objects for workflows and state, pure functions for transformations, an entry point that only composes, tests that mirror the source groups. What is missing is how they apply to DSH Learn: there is no architecture document, no map of folders and no worked example, and only two of the sixty earlier Tasks name a code folder. Task 45 creates the package `packages/learn/src/{host,client}` with one RPC service and the native generator; product code starts with Task 54.

The product is large for a plugin: about 106 operations in the catalogue, typed RPC for the panel, variants of twenty agent tools, a change stream, HTTP for file content, its own SQLite domain and course files with one deciding record per change (ADR 0001), a processing environment (ADR 0002), an execution server (ADR 0003) and a panel with dozens of screens. The owner asked on 2026-12-25 that it be built like his gateway plugin in structure and in the way code is written, so that little has to be rewritten later. The [research note](../../../docs/research/plugin-code-practices.md) compares that plugin, its reviews and its ESLint with DSH Learn and proposes what to take over, adapt and avoid.

The owner allowed on 2026-12-25 to claim this Task beside Task 45, although `Blocked by` names it. The documents come first and read the package layout from the branch `task-dsh-learn-roadmap-45`; the checks in ESLint, tests and CI follow after Task 45 is merged and its `main` is merged here. This Task is merged only after Task 45.

## Goal

Every later Task that writes code knows, before it starts, which folder and layer each of its parts goes into, which imports are allowed, and how a full operation looks from the store to the panel, and checks in `pnpm run check` fail when code breaks the structure.

## Scope

- **Document.** `docs/ARCHITECTURE.md`, short and enforced rather than complete:
  - **Folders.** By feature first and by layer inside a feature, for the Host half (storage access, the service that owns the rules, pure transformations, RPC methods, agent tool variants, HTTP routes, stream events), the Web client half (API module over the generated RPC client, hooks, components, save state, locale) and browser-safe shared code. Features follow the areas of the contracts and the Tasks that own them.
  - **Dependency directions.** Which layer may import which, that a feature reaches another only through its public module, that shared code imports neither Node APIs nor Host code, that the client imports neither Host code nor Node APIs, and where the composing entry points sit.
  - **Where a new part goes:** a new operation (RPC method, its request and result types in the Host's public types module, its service method), a new table and its line of the recovery, a new agent tool variant, a new screen, a new skill or instruction of the agent.
  - **One worked example** of a full vertical slice for `listCourses` from the contract: the files from the store read to the panel's list, with signatures in the document, the mapping of `dsh-learn/course-not-found` and of an unreadable record, the pure functions for section and order, the hook that owns the request and reads again on the `library` event, and the tests at each level. The example describes Task 05's operation and does not implement it.
  - **Rules for code:** naming of files, classes, functions and constants; one owner per constant with separate identities; typed outcomes inside the Host mapped to `RemoteError` and the tool error form in one layer; serialised writes per course decided inside the store's write; logging without learner content; sizes per file and function.
- **Checks.** Boundaries in ESLint, preferably `import-x/no-restricted-paths` zones as the research note proposes, `eqeqeq`, and a limit of lines per production file starting at the measured maximum; a tooling test on the folders that fails for a file outside the agreed layers. Each new check is shown to fail on a deliberate violation, as [linting](../../../docs/LINTING.md) requires.
- **Links.** AGENTS.md links `docs/ARCHITECTURE.md` from "Architecture and programming style" and "Code boundaries"; the review texts in [larger-Task texts](../../../docs/agents/larger-task-texts.md) get one sentence: reviewers check new code against `docs/ARCHITECTURE.md`.
- **Fit.** The structure follows the decisions of Tasks 02, 03 and 04, Task 45's package layout and generator limits, the contracts and the technical design. It moves existing code only when the move is trivial, such as a file into its folder; it makes no product decision and changes no operation, rule or stored record. A conflict with a document or with what the generator accepts is reported and fixed in that document, not worked around.
- **Commits, pull requests and the changelog.** The owner asked on 2026-12-25 to take these over from the gateway plugin, adapted ([research note](../../../docs/research/plugin-code-practices.md#15-commits-pull-request-titles-template-and-changelog)). Today commitlint uses `config-conventional` without scopes or a rule for bodies, the CI job `commits` checks commits but not the title, and merged titles are mixed: "Define course storage and recovery (Task 02)" beside "docs: settle local material processing and search design". A footer line over 100 characters cost Task 01 a new pull request.
  - **`docs/CONTRIBUTING.md`,** one page linked from AGENTS.md: the types and when each is used; a closed list of scopes derived from the folders of the new structure, enforced by commitlint; the subject in the imperative and in English; a body that says why and wraps at 100 characters; a footer for `Closes #<issue>` and breaking changes; what belongs in one commit; right and wrong examples from this project; the tracker commits of a Task run that WORKFLOW.md prescribes (`chore: claim <id>`, `docs: specify <id>`, `docs: resolve <id>`).
  - **Title of a pull request:** the same form as a commit header, because the merge commit carries it; the Task is named in the body, not the title. The job `commits` checks the title with the same commitlint configuration and runs again when the title is edited.
  - **Template.** Its headings are those the skill `pr` writes, so a Session writes one version: Summary (what changes for the learner or the developer, `Closes #<issue>`), Evidence (how it was checked, with actual output; screenshots in light and dark for a changed interface), Merge Danger (risk and the way back), then the present checklist, which also names the changelog. Sections that do not apply are removed, not filled with "n/a".
  - **`CHANGELOG.md`** in [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) (owner, 2026-12-25), with `## [Unreleased]` and the sections Added, Changed, Deprecated, Removed, Fixed and Security. An entry says in English what changes for the learner or the user of the package and gives the number of the pull request; internal refactoring, tests, documents and tracker files need none. Versions follow Semantic Versioning; at a release `Unreleased` becomes the version with its date. Releases themselves stay deferred.
  - **Changelog check** in CI, in Node and without Danger: a pull request that changes package contents fails without a change of `CHANGELOG.md` under `## [Unreleased]`. Package contents are derived from the package manifest: the manifest itself and each entry of its `files`, a glob widened to its folder and the built `lib/` mapped to its source `src/`. The label `changelog: skip` exempts a pull request whose body gives the reason. The job runs on `opened`, `synchronize`, `reopened`, `edited`, `labeled` and `unlabeled`, and reads the labels from the API rather than the event, so a manual re-run sees the current ones.
  - **WORKFLOW.md** gets one line in "Pull request and merge" with the pull request of this Task (owner, 2026-12-25): "A pull request that changes the package contents adds an entry under `## [Unreleased]` of `CHANGELOG.md`, or carries the label `changelog: skip` with its reason in the body; the CI job checks it."
  - **Two parallel Tasks.** `CHANGELOG.md` gets `merge=union` in `.gitattributes`. Both entries survive the local merge of `origin/main` that the route makes before every merge; the check fails when `## [Unreleased]` holds a section heading twice, which union can produce. GitHub's own merge does not need the driver, because the route merges only after the Task branch has taken the current main without conflict; whether GitHub applies `merge=union` itself is not verified.
  - **Different from the gateway on purpose:** texts in English, the project rule; no YouTrack, no support branches, no approval by a second developer.
- **Open.** Whether the generator accepts `@Remote` methods on more than one service class is checked on Task 45's build before the RPC layer is drawn.

## Business logic

None: this Task implements no rule of the [business logic](../../../docs/business-logic/README.md). It decides where the code that implements the rules lives and how it is checked.

## Data

None: no stored record, field or table is added or changed. The document decides where the code that reads and writes records lives: one storage module per group of tables in the feature that owns them, and the place of the recovery from [Task 60](60-write-and-recover.md).

## Contract

This Task owns no operation. Its worked example reads the description of `listCourses` (owner [Task 05](05-course-library.md)) and the agent's own list `learn_course_read:list` without changing them; the error codes it maps, such as `dsh-learn/course-not-found`, come from the [conventions](../../../docs/contracts/conventions.md#общие-коды).

## Dependencies

- Blocking: [Build the package and the typed RPC foundation](45-package-rpc-storage.md) supplies the package layout `packages/learn/src/{host,client}`, the one RPC service, the generator and its limits, the Host's public types module and the first error codes.
- Inputs already resolved: [Decide how course content and learning state are stored](02-course-storage-design.md), [Close the open questions of the execution server](03-execution-server-design.md) and [Decide how books and large materials are processed](04-material-processing-design.md) fix the store, the execution server and the processing environment the folders must hold.
- Consumers: [Store courses safely](54-safe-storage.md) and [Check code in a closed container](56-closed-container.md) start after this Task; every later Task that writes code follows `docs/ARCHITECTURE.md`.

## Acceptance Criteria

- [ ] `docs/ARCHITECTURE.md` names the folder and layer for the Host half, storage, RPC, agent tools, HTTP routes, stream events, the client and shared code, the allowed import directions, and where a new operation, table, tool, screen and skill goes.
- [ ] The worked example for `listCourses` names every file and signature from the store read to the panel's list and the test at each level, and agrees with the contract and Task 45's generator limits.
- [ ] An import against the boundaries, a production file over the line limit and a file outside the agreed folders each fail `pnpm run check`; the correct structure passes.
- [ ] AGENTS.md links the document, and the review texts tell reviewers to check against it.
- [ ] `docs/CONTRIBUTING.md`, the template and `CHANGELOG.md` exist as Scope says; a commit or title with an unknown scope or a body line over 100 characters, a package change without a changelog entry or the label, and a repeated section heading under `## [Unreleased]` each fail CI, and the label `changelog: skip` with a reason passes.

## Testing

Documentation checks: links, Prettier, markdownlint. Each new ESLint rule and the folder test are proved by a deliberate violation in the lint configuration test and the tooling tests; `pnpm run check` passes on the result. The changelog check is a pure function over the changed paths, the manifest, the labels and the changelog text, tested with fixtures; the title check and the label re-run are proved once on a pull request of this Task.

## Out of Scope

- Implementing `listCourses` or any other operation: [Task 05](05-course-library.md) and the Tasks that own them.
- The store, its lock and its tables: [Task 54](54-safe-storage.md); the recovery: [Task 60](60-write-and-recover.md).
- New product decisions, new dependencies beyond the ESLint plugin the checks need, and moving code beyond trivial moves.
- Releases, tags and publishing: deferred by the owner; this Task only prepares `## [Unreleased]`.

## Preparation

### Facts from the project

- No screen is owned by Task 61 (`Designs` above; [screen ownership](../screens.md#screen-groups), lines 14–41). The [design entry point](../../design-remaining-2084/coding-agent-current/README.md#что-читать), lines 3–13, sets the inputs for screen work; library screens belong to Task 05 and this example neither specifies nor builds them.
- Read-only `git show` of published Task 45 at `ae3b4d594af0e6a9781c438ce8fedeb1fdbb0508`: `packages/learn/src/host/index.ts:1–23` registers one `dshLearn` service and has no `@Remote` methods; `src/host/types.ts:53–69` owns public error details. `src/client/index.ts:1–26` composes locale and the placeholder panel; its `host-types.ts:1–5,25–33` describes injected client services, not imports of plugin Host internals. `packages/learn/package.json:12–34` has `./types` and `./client`, not `./remote` or `./typert`; its `files` covers built entries, declarations, the patch, locales and icon.
- At the same Task 45 commit, `docs/RPC-BUILD.md:5–16,42–48` documents declared workspace projects, generator → declaration emit → bundling, public DTOs from `./types` (not the root), and unary/stream methods and generated client mounting in a separate fixture. Its evidence is not a product RPC or a multi-service-class result. `eslint.config.js:92,113,128–155` excludes generated output, limits cyclomatic complexity to 10 and applies separate Host and client rules. No build, lint or test from that branch was run here.
- [Technical design](../../dsh-learn/technical-design.md), lines 127–142, and [contract selection](../../../docs/contracts/README.md#как-выбран-механизм), lines 22–43: one owner of rules; typed RPC for the panel, authenticated HTTP for file content, typed tool variants for the agent, and a stream of change notifications. [Conventions](../../../docs/contracts/conventions.md), lines 34–47, 207–220, 550–565, 617–645 and 649–690, fix public types, coded errors, stream ownership and resumption, and HTTP access. [Tool errors](../../../docs/contracts/tools.md#ошибка-инструмента), lines 58–91, carry the same codes/details through the tool form, not RPC.
- [`listCourses`](../../../docs/contracts/reading.md#listcourses), lines 100–158 and 173–198: the request has no `courseId`; derive section and ordering on the Host and page a single snapshot. Individual unreadable courses go in `unreadable`, outside filters and `total`; all-store failure remains `storage-unavailable`, not a blank library. Discard stale replies and refresh on `library`, `course`, `course-removed`, `lessons-opened`, `progress`, and on `opened` with `resumed: false`. [`learn_course_read:list`](../../../docs/contracts/creation-course.md), lines 104–128, is a different operation, including drafts and using different paging and ordering.
- [Persistence contract](../../../docs/contracts/entities/persistence.md), lines 7–40 and 80–108, and [technical design](../../dsh-learn/technical-design.md), lines 379–406, preserve the per-course write decision and one deciding record after its dependencies. An unreadable record is not an absent course or disposable debris. [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md) owns storage and recovery; [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md), lines 3–5, keeps processing local and search rebuildable; [ADR 0003](../../../docs/adr/0003-local-practice-execution-boundary.md), line 3, keeps execution in the server and attempt/score decisions in the plugin.
- [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style), lines 78–100, and [Gateway research](../../../docs/research/plugin-code-practices.md#patterns), lines 26–127 and 129–185, support thin composition, ownership by responsibility, pure transformations, browser-safe imports, content-free logs and small files. [Linting](../../../docs/LINTING.md#tool-configuration), lines 40–58, requires negative regressions for new restrictions and preserves existing exclusions and floors.
- `commitlint.config.js:1` extends the conventional configuration; [CI](../../../.github/workflows/check.yml), lines 3–7 and 57–82, checks non-merge commit messages, not the PR title. The [template](../../../.github/pull_request_template.md), lines 3–14, has Summary and Checklist; `pr` skill source lines 12–33 specifies Summary, Evidence and Merge Danger. [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/#how) specifies a curated `Unreleased` and the change categories; [SemVer 2.0.0](https://semver.org/spec/v2.0.0.html#semantic-versioning-specification-semver) ties version increments to public compatibility. Neither calls for adding release automation here.

### Decided by Dot

- Organize feature-first and layer within a feature, as Gateway research recommends, because operations and changes already have a feature owner. Cross-feature calls use only its public module; the entry points compose; use one typed workflow for each rule with thin RPC, HTTP and tool adapters. Shared code stays browser-safe and does not duplicate generated types. Keep identities separate, log no learner content, and keep the write decision inside the store's per-course serialized write. These describe code ownership, not new runtime or storage policy.
- Use the one registered service as the documented RPC baseline, delegating to feature modules. Multi-service `@Remote` support is **unverified**; do not make either support or non-support a platform requirement. Use the existing fixture as the baseline for the probe only after Task 45 merges and the updated `main` is merged here. The documented example can use the one-service shape without depending on the probe.
- In the worked example, show `course-not-found` via the common adapter on a separate addressed read, not as a possible `listCourses` failure. Keep the existing distinction between absent and unreadable: addressed reads can use `content-unavailable` with the applicable reason; a list returns the contract's `unreadable` rows. Keep ordering and section calculation pure, and request identity and stream-driven rereads in the client hook. This meets the example's scope without adding a product behavior or aliasing the agent list to panel RPC.
- Mirror feature responsibilities in tests and reuse the existing integration, component and tooling seams. Prefer the recommended import zones and browser Node ban, strict equality and a production line cap measured on the merged baseline; do not add `no-cycle` or a second complexity rule. Leave the cap value, configuration and deliberate failure proofs to the post-merge phase.
- Use English Conventional Commits and PR titles, derive named scopes from the feature owners, and keep the existing unscoped workflow headers valid. Use the `pr` headings and the existing checklist. Keep changelog policy and its later CI check tied to package-manifest inputs, with a reason for `changelog: skip` and duplicate-section detection after a union merge. Do not copy company process or add releases. This keeps one convention without breaking the claim/resolve route.
- No domain term, approved storage format or hard-to-reverse decision changes; no Glossary or ADR edit is needed. No owner-only question remains for this preparation step.

### Owner answers

- 2026-12-25 06:42:10 UTC — Claim and documentation may proceed alongside Task 45, using only its published branch as read-only input. The Task 45 dependency remains for ESLint, check tooling, tests, CI, the generator probe and PR/merge: first Task 45 merges, then the updated `main` is merged here. Stop after publishing this preparation record for Dot's verification; do not start document implementation in this step.

## Comments

- 2026-12-25 UTC — Claimed on `task-dsh-learn-roadmap-61`. Sole Session for all stages: `dsh-learn-roadmap-61`. The owner approved claiming and preparing documentation alongside Task 45 at 06:42:10 UTC on 2026-12-25. ESLint, check tooling, tests, CI and the pull request wait for Task 45 to merge and the updated `main` to be merged into this branch.
- 2026-12-25 UTC — Merged `origin/main` at `0f49379d8b46fbd84bb480ed406ff52e9fbf4748` (Task 45, PR #90) without conflicts. Decided by Dot: retain the single-service layout; the build-only probe generated both methods for two classes, but did not exercise runtime dispatch and the architecture does not need multiple services. Use an explicit `Changelog skip reason: <reason>` line so CI can distinguish an explained exception from a bare label. Product and stand checks are not applicable: Task 61 changes documentation and repository tooling, not plugin behavior.
- 2026-12-25 UTC — Decided by Dot: use Git's non-merge commit list and lint each full message, matching CI. Commitlint's range command included the integration merge even with `--no-merges` passed as a log argument; the Git list passed while preserving strict title checks.
- 2026-12-25 UTC — Standards and specification review found no open critical or major issue after the targeted recheck. Decided by Dot: record two minor Markdown parser limits rather than expand the policy check into a general Markdown parser. An inline-code `<!--` before a skip reason, or a PR reference on a bullet continuation indented four spaces, can falsely fail validation. A standalone reason without that inline example and the single-line bullet shown in the contribution guide work. GitHub title-edit and label-rerun proofs and the workflow PR link await this Task's pull request.
