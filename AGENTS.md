# DSH Learn Agent Guide

General working agreements remain in the global AGENTS.md; project rules are defined here.

## Project context

- The workspace is a Git repository with agent skills, project documentation and the DSH Learn plugin skeleton: a pnpm package with a lockfile, build, checks and an isolated test stand. [README](README.md) lists the commands, layout and verified host interfaces.
- `.gitignore` is an allowlist for `.scratch/`: large generated evidence, browser homes, diagnostics and Stepik captures stay on disk but outside Git. Add a `.scratch` file to Git only by extending the allowlist deliberately.
- Development happens on the Host `homelab-worker` (`dsh-worker`, user `harness`) in `~/workspaces/dsh-learn`. The laptop copy at `/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn` is an archive only.
- Interface work starts from the [design package](.scratch/design-remaining-2084/coding-agent-current/README.md) and the boards of the states being built, read before writing code, and ends with the [design acceptance](docs/agents/design-acceptance.md), which also says how to get the boards from Penpot.
- Screenshots and fonts are not in Git. On the worker they exist only in the main copy `~/workspaces/dsh-learn` (`/home/harness/workspaces/dsh-learn`); other worktrees and clones lack them. Read them by absolute path and never modify, move or delete them:
  - fonts: `/home/harness/workspaces/dsh-learn/.scratch/dsh-learn/assets/reference-fonts/`;
  - Light screenshots of design revision 2295: `/home/harness/workspaces/dsh-learn/.scratch/design-screen-defects/gate-20261220/light-2295/`;
  - other design screenshots and review captures: `/home/harness/workspaces/dsh-learn/.scratch/design-*/` and `/home/harness/workspaces/dsh-learn/.scratch/dsh-learn/reviews/`;
  - Stepik screenshots: `/home/harness/workspaces/dsh-learn/docs/design-research/stepik/screenshots/`.
- Research, design and `.scratch` documents cite laptop paths as historical sources. A link under `/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/` maps to the same relative path under `/home/harness/workspaces/dsh-learn/`. Links into the laptop's `~/.dsh`, `~/.npm` or other laptop directories record what was read there and have no copy on the worker.
- Tools on the worker: Node `24.22.3` and npm in `/opt/dsh-worker/current/node/bin` (on the `PATH` of DSH Sessions); pnpm `11.9.0` and `gh` in `/home/harness/.local/bin`, and `dsh` 0.3.0-rc.4 in `/opt/dsh-worker/current/app/node_modules/.bin`, neither on that `PATH`. Prefix commands, for example `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH pnpm run check`; the stand needs both directories because it calls `pnpm` and `dsh`. Docker 29.1.3 is installed. `gh` is signed in with the owner's GitHub account.
- `sudo` is not available to DSH Sessions on the worker (`no new privileges`). System changes go to the owner.
- The test browser on the worker is Chromium 146 at `/home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome`; `pnpm run stand:browser <chrome>` runs it headless with its own profile under `.local/stand/browser/`. Over SSH it starts with its sandbox enabled; from DSH Sessions this is unverified. Never disable the sandbox.
- Before implementation, establish the requested artifact, its runtime and public interfaces. Keep supported settings and user commands in `README.md` when application code is introduced. Document architectural owners and verified host interfaces alongside their implementation; distinguish current contracts from historical proposals.
- Use public package contracts rather than absolute imports from a workstation's Harness installation. Resolve dependency versions from the project's manifest and lockfile; an installed host version is not automatically the project's compatibility target.
- Verify the actual runtime before using it. Choose the package manager from `packageManager` and the lockfile once present; maintain one package-manager convention and avoid competing lockfiles.

## Permission to change the project

- A Task run started by the owner is permission for the work that `WORKFLOW.md` describes for that Task: implementation, branches, commits, pull requests and the checks they need. It does not lift any prohibition in this file or in `WORKFLOW.md`.
- Outside a Task run, implementation, commits, branches and pull requests require a direct request from the owner.
- A Task run does not cover Git hooks, release automation, publishing, installing DSH Learn into the owner's DSH, or updating or restarting the owner's running DSH at `http://127.0.0.1:3080`. Each needs separate explicit authorization.
- Earlier documents that say implementation is not approved or that no Git repository exists are historical records. They do not override this section.

## Commands and verification

Read [Linting and formatting](docs/LINTING.md) before adding quality tools, changing their scope or running write-mode fixes. It defines the npm/pnpm command pairs, required check pipeline and exclusions.

The standard commands, once the corresponding package scripts exist, are:

| Purpose | npm | pnpm |
| --- | --- | --- |
| Install locked dependencies | `npm ci` | `pnpm install --frozen-lockfile` |
| Type checking | `npm run typecheck` | `pnpm run typecheck` |
| Lint, zero warnings | `npm run lint` | `pnpm run lint` |
| Safe lint fixes | `npm run lint:fix` | `pnpm run lint:fix` |
| Shell syntax | `npm run lint:shell` | `pnpm run lint:shell` |
| Check formatting | `npm run format:check` | `pnpm run format:check` |
| Apply formatting | `npm run format` | `pnpm run format` |
| Build | `npm run build` | `pnpm run build` |
| Unit/integration tests | `npm run test` | `pnpm run test` |
| Offline stand tests | `npm run test:stand` | `pnpm run test:stand` |
| Full verification | `npm run check` | `pnpm run check` |
| Check the packed archive | `npm run check:package` | `pnpm run check:package` |
| Check one commit message from stdin | `npm run lint:commit` | `pnpm run lint:commit` |

- `check` must run the applicable type checks with type-coverage floors, lint (ESLint with zero warnings, unused code, Markdown structure), shell syntax, formatting verification, build, unit/integration/component tests with coverage floors and offline stand regressions in that order. Do not silently omit a required stage. Stand-specific scripts apply only when a stand is implemented. Floors and exclusions are defined in [Linting and formatting](docs/LINTING.md); floors only rise.
- Run `git diff --check` before each commit. Documentation-only changes require checking links, whitespace and consistency; they do not justify inventing a build or application tests.
- Fix the underlying finding rather than suppressing it. Keep lint and format exclusions in place; never remove one to inspect a stand or to pass a check. Preserve independent expected wire/text values in regression tests. Report failed, blocked and skipped checks accurately, including environment failures.
- Use fake credentials, stubbed HTTP and temporary services for offline tests. For integration changes, exercise actual host/runtime conversion as well as helpers; cover uploaded images and tool-result images replayed on later turns where supported.
- A build is not proof that a running host loaded it. For UI changes, verify the actual interface after the required build and refresh, including light/dark themes, focus, disabled and error states, and keep the axe-core checks of the component tests and `stand:browser` free of violations.
- Before writing a commit, pull request or changelog entry, read [Contributing](docs/CONTRIBUTING.md). `lint:commit` checks one message from stdin and never creates a commit; the CI `commits` job checks every non-merge commit of a pull request. Commits follow [Permission to change the project](#permission-to-change-the-project); hooks, release automation and publishing require a separate request.

## End of a turn in a Task Session

Every end of a turn of a Task Session wakes Dot, so it has to mean something (owner, 2026-12-26).

- End the turn when the step is finished, or when you need Dot or the owner: a decision, an approval, a blocker. Then end it at once, also while other subagents still work.
- While only subagents or jobs work for you, wait inside the turn: `wait_agent` with `timeout_ms: 3600000`, handle what arrived, wait again. This replaces the general rule of the Host to end the turn while waiting.
- Subagents are not Task Sessions. They finish their assignment and end as usual.

## What to test

Test the code of this repository; take the tools it uses as working (owner, 2026-12-26).

- Ours: the rules of the Task, the arguments, configuration and records we hand to a tool, our reading of its answers, and our handling of its documented failures.
- Working as documented: Docker, SQLite, DSH, Cordis, the Exercism Test Runners, Node, the operating system and every library.
- Keep one ordinary integration path per adapter: our call reaches the real tool and we read its normal answer. Use substitutes at the adapter for further cases. Keep a real lifecycle or restart path when a substitute cannot prove an owned obligation.
- Before a test or experiment, name the owned file that would change on failure and the rule it proves. Without such a file, leave it out. Use the smallest existing interface that exposes the behavior. Assert independently expected outcomes, including literal wire values and text, rather than deriving them from the code or the substitute's answer.
- Reject vendor-only, duplicate and self-fulfilling cases. Before removing or merging a case, record why it has no owned obligation or name the surviving independent test for each owned obligation. Keep uncertain cases and distinct boundary, failure and safety cases. A slow test or a timeout is not evidence that a case can be cut. Keep gates unchanged and use no reduction quota.
- Reading the documentation, the types and the source of a dependency is welcome when it helps to write our code correctly. Testing the dependency itself is not (owner, 2026-12-26). When a real call fails, look for the mistake in our call first.
- For a focused run or opt-in memory diagnosis, see [Tests](README.md#tests).

## Code navigation with CodeGraph

Use an existing local index for cross-file flows, callers and change impact before editing. Start with `codegraph_explore` naming the relevant symbols; returned source counts as read. Use `codegraph_node` with `file` for current source and dependents, and `codegraph_callers` for targeted caller lookup. Use native text search for literals and graph gaps; inferred edges do not replace tests.

- Pass the absolute project root as `projectPath` in every CodeGraph MCP call. Never substitute the Harness installation path or assume the server's working directory is this project.
- After bulk edits or renames, synchronize an existing index if results are stale. Use status for diagnosis and reserve full reindexing for a demonstrated need.
- Treat `.codegraph/` as machine-local cache. Preserve exclusions for dependencies, generated output, installed skills and private stand data. Inspect its error log on failure; do not restore or stage deleted files merely to silence index warnings.
- Every worktree needs its own index: without one, CodeGraph answers from the index of the main copy above it, which holds the code of `main`. If `.codegraph/` is missing at the root of your worktree, run `codegraph init . </dev/null` there; it takes a few seconds and changes no tracked file (owner, 2026-12-25). Git sync hooks still require an explicit request.

CLI fallback from the project root, with actual symbol names substituted:

```bash
codegraph explore "<symbol or flow>" --path . --max-files 2
codegraph callers "<symbol>"
codegraph status .
codegraph sync .
```

## Architecture and programming style

- Before adding or moving a feature module, read the [architecture map](docs/ARCHITECTURE.md#folder-map-and-imports) for ownership and code placement.
- Follow DRY and YAGNI. Keep each rule in one owner, with low coupling and high cohesion. Introduce abstractions only for demonstrated variation, lifecycle or responsibility.
- Keep semantic constants such as identities, routes, defaults, limits, wire tokens and UI mappings in their narrowest owner. Reuse them in production and operational helpers; derive finite union types from canonical values. Equal values with different meanings remain separate. Regression assertions retain independent expected wire/text literals.
- Use named HTTP status codes in production, fixtures and assertions; for TypeScript HTTP code, prefer `StatusCodes` from `http-status-codes` when that dependency is part of the implementation. Keep protocol range boundaries named and shared. Diagnostic text and deliberately invalid status inputs may retain literals. Documentation work alone does not authorize adding a dependency.
- Use cohesive objects for business workflows, state, policies and lifecycle. Depend on narrow typed interfaces and compose collaborators rather than coupling concrete implementations or adding speculative inheritance.
- Use small pure functions for MapReduce, filtering and data transformation, with explicit inputs/outputs and immutable results. Keep I/O and mutable business state outside them; a pure transformation needs no class without a business responsibility.
- Keep vendor identity, wire protocol, authentication, capabilities and billing/access mode separate. Subscription versus API billing does not determine protocol; use explicit metadata and verified contracts rather than model-name heuristics.
- Reuse host facilities at the smallest integration boundary. Preserve existing behavior, native tools and history. Document and test extension points without promising unimplemented APIs, login flows or hosted tools.
- **Comments:** Explain invariants, ordering and failure decisions the code cannot show, even in short code. Use JSDoc for callable-level reasons and local comments for branch-specific reasons. See the [JSDoc lint boundary](docs/LINTING.md#jsdoc-presence); review usefulness and preserve behaviour rather than splitting code to fit the threshold.
- When naming expressions or callbacks, follow [Expression readability](#expression-readability).
- Before adding a mechanism, check existing project behavior, the standard library, the public DSH SDK and current dependencies. Justify a new dependency by its actual use, maintenance, adoption, licence and transitive size. When changing source shape, imports or gates, follow [Linting and formatting](docs/LINTING.md) rather than adding a parallel check or compressing code to fit a limit.

The [refactoring checklist](docs/agents/refactoring-checklist.md) holds the code rules of this file as items to check. Whoever changes a rule here changes its item in the same commit.

### Pattern decisions

- Record the exact file and line. If you propose a pattern, name it and show how it addresses concrete harm from demonstrated variation, responsibility, coupling or a specific future change. Compare the simpler options that apply: leave the code unchanged, change it directly, reuse native DSH or use an [existing shared mechanism](docs/ARCHITECTURE.md#shared-mechanisms).
- Record the expected net gain and costs. Accept no pattern when the evidence shows a simpler option suffices; reject candidates without demonstrated harm. For a proposed refactor, name existing or proposed tests at observable interfaces that would prove it preserves affected contracts, stored records, messages, errors and write order.

### Expression readability

- Name intermediate results of complex or reused expressions. Separate retrieval, parsing, validation, normalization and use when those stages do different jobs and the reader needs to see each result or decision. Name multi-stage callbacks when a name clarifies their responsibility. Keep names local and state with its owner; naming a value calls for no helper, singleton or new layer.
- Leave clear guards, dotted properties, a single read-only lookup, short builder chains and deferred callbacks inline when they read clearly. This review judgment is broader than the [lint boundary for `&&` and `||`](docs/LINTING.md#expression-readability). Source readability is about work and decisions, not UI wrapping, formatting or the [soft file-length guide](docs/ARCHITECTURE.md#code-rules-and-enforcement).
- Preserve the exact selected operand, not its boolean coercion. Keep left-to-right order, evaluation count, short-circuiting, null safety, side effects and lifetime. Place named work behind its original guard, within the same cancellation boundary or deferred callback as applicable.

The examples below use fixed function bindings. A guarded return can name each stage without making retrieval or parsing eager:

```ts
// Before
const source = session?.source
return source && normalize(requireValid(parse(read(source))))

// After
const source = session?.source
if (!source) return source
const raw = read(source)
const parsed = parse(raw)
const validated = requireValid(parsed)
const normalized = normalize(validated)
return normalized
```

The optional lookup runs once. The falsy path returns the original value, including `undefined` if the session is absent. The taken path reads, parses, validates and normalizes once in that order, then returns the normalized result.

When a callback runs later, name the stages inside it:

```ts
// Before
register(() => cached || accepts(read()))

// After
register(() => {
  const cachedEntry = cached
  if (cachedEntry) return cachedEntry
  const entry = read()
  return accepts(entry)
})
```

The cache is read at callback invocation, not registration. A truthy cached value is returned unchanged; otherwise the callback reads once, then validates once.

## Code boundaries

- Before changing a dependency or adapter, check the [allowed imports and adapter placement](docs/ARCHITECTURE.md#folder-map-and-imports).
- For new TypeScript modules, use strict typing, ESM, explicit `.ts`/`.tsx` relative source imports and no-semicolon style. Configure the build to support these conventions. Keep server and browser build entries separate; generate distribution artifacts through the build, never by hand.
- The plugin and its developer scripts run unchanged on Windows, Linux and macOS: build paths with `node:path` and file URLs with `node:url`, assume neither case-sensitive names nor POSIX permissions, signals or line endings, start processes with an argument list and no shell, and write new developer scripts in Node. ESLint enforces the statically detectable part ([Linting and formatting](docs/LINTING.md)); path handling still needs tests.
- Put browser UI under `src/client/` and browser-safe shared contracts under `src/shared/` when those layers are introduced. Shared contracts and client-imported option definitions must not import Node APIs, environment access, credentials implementations or server adapters.
- Use native Harness settings UI and authenticated routes for Harness extensions. Product strings use the host locale service with English and Russian dictionaries and English fallback. User-facing server/chat messages are Russian; developer-facing text is English.
- Reuse the public Harness SDK for lifecycle, services, dispatch, tools, settings and transport. Custom code owns only responsibilities not provided by the SDK.
- Write UI as function components with hooks that render state and forward user intent. Keep validation, save workflows and state transitions in the object or pure function that owns them; a component calls that owner and never re-implements it.
- Use native UI components and theme tokens. Verify client injection, external dependencies and actual style loading; do not bundle a duplicate host runtime or create a parallel design system.
- Keep the entry point focused on composition. Separate orchestration, protocol policies, immutable prepared-call capture, pure vendor transforms, model/catalog metadata, cache invalidation, serialized settings workflows, transport and client save state. Add these owners only as the implementation requires them; record actual paths in architecture documentation rather than inventing modules.
- Mirror source responsibility groups in tests. Keep component tests of `src/client/` under `tests/client/`, host/plugin composition tests under integration tests and build/lint/package contracts under tooling tests.
- Access secrets through the native credential service with a project-owned record identifier. Status/settings responses expose presence, never stored values; only newly typed values may be staged in a write-only UI.
- Resolve optional attachment and filesystem services per request. Retained images must remain readable on later turns. Use execution-world path mapping with no fallback to unrestricted host paths. Preserve direct streams and prepared calls when both are supported.

## Model and protocol integrations

Before implementing or changing providers, request construction, model catalogs, conversation replay or credentials, read [Integration contracts](docs/INTEGRATIONS.md). It defines request/session identity, capability validation, cache invalidation, host ownership and diagnostic boundaries.

## Storage and operation mechanisms

- When changing storage, Gateway inputs, dispatch, recovery or the checks for these boundaries, start with the [adaptation register](.scratch/dsh-learn-roadmap-54/map.md#adaptation-register). Follow the linked mechanism owner; leave deferred work to its task. Read [Architecture](docs/ARCHITECTURE.md#folder-map-and-imports) for owner, import and dependency direction, and [Integration contracts](docs/INTEGRATIONS.md#credentials-files-and-diagnostics) before adding request diagnostics.
- When opening a store, keep the profile lock and readiness in common Host storage; Host composition only wires native adapters. Use validated config and release acquired resources in reverse order. Services take typed repository ports, not raw database handles. Validate persisted records strictly without coercion and preserve unreadable or newer records. Before cleanup or a schema change, check the generation fence: unknown generation forbids cleanup or stamping; bump generation for a new table, record kind or preservation reason.
- For a durable operation with a deciding record, follow the [native write scope](docs/ARCHITECTURE.md#native-write-scopes) for cancellation, acknowledgement and unknown outcomes. Use the adaptation register's owners for post-confirmation events, ordered publication and recovery.
- When adding Gateway Forms (first in roadmap Tasks 05/12), keep transport DTOs separate from persisted schemas. In contrast to the pinned Forms reference, native Gateway silently drops surplus object fields before invoking the handler; keep that contract, without a strict replacement decoder. A string `limit` fails transport decoding as `gateway/input-invalid`; a numeric `limit: 0` fails the operation rule as `dsh-learn/invalid-input`. Validate typed service input before repository calls or writes, distinguish omitted, null and invalid where the contract does, and report typed field or nonfield errors with paths where specified.
- When listing or filtering (Task 05), use typed allowlisted input, service-owned scope and the repository snapshot, with stable order and the canonical response. Extract pure typed predicates only on demonstrated reuse. Use the owning task's lifecycle for operation context (Task 17 preparation; Task 60 queue and recovery).
- When testing these boundaries, link requirements to named cases: typed fake ports for service behavior, temporary stores for repository behavior, and native composition for adapter behavior. Assert independent reason/code/path literals where the contract defines them. Keep import rules in existing tooling and coverage gates in [Linting and formatting](docs/LINTING.md). Use owned fixtures and keep sanitized full stdout, stderr and actual exit status separately for first failures and reruns.

## Agent skills

Before specifying or implementing local material processing, search tooling or media conversion, apply the [agent-owned tool setup and execution rule](docs/agents/task-description-template.md#course-material-tools).

### Issue tracker

Tasks and specs use local Markdown in `.scratch/<feature>/`. Before creating, reading or updating tasks, read [Issue tracker](docs/agents/issue-tracker.md).

### Triage labels

Use the standard five triage roles. Before triaging tasks, read [Triage labels](docs/agents/triage-labels.md).

### Domain docs

Use a single-context glossary and ADR layout. Before exploring domain concepts or architectural decisions, read [Domain docs](docs/agents/domain.md).

## Test stand and running host

Before choosing a check environment, provisioning test resources or cleaning up a run, follow [Resource use and cleanup](docs/agents/task-runs.md#resource-use-and-cleanup).

Before planning, running, changing or diagnosing stand-specific offline, browser or live tests, read [Test stand guide](docs/TEST-STAND.md). A routine aggregate offline check does not require loading operational instructions unless a stage needs stand interaction.

The lasting stand on port 43181 is the owner's; its rules are in the test stand guide. The active Harness at `http://127.0.0.1:3080` is not a disposable test stand. Updating or restarting it requires separate explicit authorization; a Task run does not grant it. Isolate test homes, workspaces, credentials, ports and browser contexts; a passing stand does not prove that the main host was updated.
