# 45: Build the package and the typed RPC foundation

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 01

**Issue:** #13

**Status:** claimed

**Sources:** [technical design](../../dsh-learn/technical-design.md) §4.1 (lines 114–130), §4.2 (lines 131–141); contract conventions: [names](../../../docs/contracts/conventions.md#имена), [public types](../../../docs/contracts/conventions.md#публичные-типы), [formats](../../../docs/contracts/conventions.md#форматы-значений), [input checks](../../../docs/contracts/conventions.md#проверка-входа), [access](../../../docs/contracts/conventions.md#доступ), [errors](../../../docs/contracts/conventions.md#ошибки), [details of errors](../../../docs/contracts/conventions.md#подробности-ошибок), [compatibility](../../../docs/contracts/conventions.md#совместимость-и-версии); [README](../../../README.md#layout) "Layout"; `package.json`, `scripts/build.ts`, `tsconfig*.json`, `vitest.config.ts`; published packages `@deepseek-ai/dsh-typert-generator` and `@deepseek-ai/dsh-typert-protocol` `0.3.0-rc.4`; [trial of typed RPC](../../../docs/research/typed-rpc-and-streams.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** TD §4.1, §4.2

**Tickets:** about 3–4.

## Context

The repository is a flat package with a placeholder tab: its Host half is empty and it has no RPC. On 2026-12-24 a throwaway plugin on the installed DSH `0.3.0-rc.4` proved typed RPC with typed errors, input validation and a stream that continues from a cursor. The code of that trial lies in the [experiments](../../experiments/README.md#rpc); its recipe stands in this Task. It also showed what the present layout cannot do:

- the official generator of typed RPC looks for projects under `packages/` and finds none in a flat repository;
- it recognises `@Remote` only when the published declarations of `@deepseek-ai/dsh-typert-protocol` are registered as a project of the workspace;
- it refuses request and answer types that the package exports from its root;
- it refuses the export `./remote` in a package without a `@Remote` method, and this Task has no operation of the product.

## Goal

Every later Task can add a typed operation to the installed plugin by writing one method and its types; the build, the package and the errors around it already work.

## Scope

- **Layout.** Move the plugin to `packages/learn` and put a build-only copy of the published protocol declarations beside it as `packages/protocol-build-only`. One npm package `dsh-learn` is still delivered; the copy is neither packed nor needed at run time. Scripts, stand, tests, linters, coverage and CI follow the move without losing a check. The move is one mechanical ticket without a change of behaviour and may exceed the limit of files.
- **Generated RPC.** The build runs the official `@deepseek-ai/dsh-typert-generator` `0.3.0-rc.4`, then TypeScript, then esbuild, by the [recipe](#contract) below. The delivered package exports `./types` here. The exports `./typert` and `./remote` and their entries in `files` are proved on the fixture package and join the delivered package with the first operation in [Task 05](05-course-library.md).
- **Fixture package.** A small package under `tests/`, never delivered, in a generator workspace of its own. It passes through the same generator, build, packing and installation as the plugin; its unary method, its stream and its typed error prove the way.
- **Recipe in the repository.** Write it into the README or a document that it links, together with the errors met on the way, so that nobody repeats the attempts.
- **Server half.** One Cordis service `dshLearn` with the RPC namespace `dsh-learn` holds the logic; RPC methods, HTTP routes and tools of later Tasks are thin entrances to it (TD §4.1). It starts without a store: [Task 54](54-safe-storage.md) adds one without making the service wait for it.
- **Client half.** The fixture package mounts its generated `./remote` with `ctx.remote.$mount` before the first call and unmounts it with the plugin. Task 05 does the same for `dsh-learn/remote`. The tab stays the placeholder; no visible text is added.
- **Errors and input.** The table of the first codes of the product with typed `details`, and the check of limits that returns all violations at once.
- **Licences.** Record the added dependencies and their licences.
- Better Sidebar `0.36.0`, DSH, the generator and the protocol `0.3.0-rc.4` stay pinned exactly; another version means a new check of the platform conditions.
- No question of the owner is open here.

## Business logic

None: this Task lays a foundation under all rules and implements none of them, because it has no operation and stores nothing. The learner sees no change. Two conditions of the contracts bind it: the panel and the agent use one server logic (AGENT-08), and an error changes nothing by itself.

## Data

None: nothing is stored. The domain and the records are [Task 54](54-safe-storage.md), the files of a course [Task 60](60-write-and-recover.md).

## Contract

This Task owns no operation: the first two, `listCourses` and `watchChanges`, belong to [Task 05](05-course-library.md). It delivers what every operation is built from.

**Border of a call.**

| Part | What it guarantees | Source |
| --- | --- | --- |
| Call | One object `request`, an optional last `signal: AbortSignal` that DSH supplies; the answer is `{ ok: true, value }` or `{ ok: false, error: { code, message, details } }` | [names](../../../docs/contracts/conventions.md#имена), [errors](../../../docs/contracts/conventions.md#ошибки) |
| Types | Exported from `dsh-learn/types`, never from the root; no generic, conditional or mapped types, no `Date`, `Map` or function; a union has the field `kind` | [public types](../../../docs/contracts/conventions.md#публичные-типы) |
| Shape of the input | Checked by DSH before the method: `gateway/input-invalid` with `endpoint` and `field`; unknown fields are dropped silently | [input checks](../../../docs/contracts/conventions.md#проверка-входа) |
| Limits of the input | `dsh-learn/invalid-input` with all `issues` (`path`, `reason`, `limit`) at once; no value is cut or adjusted. One request is at most 4 MiB | [limits](../../../docs/contracts/conventions.md#технические-пределы) |
| Order of the checks | Inside DSH Learn: access, shape, course, repeat, diagnostic, item, version, rules; the first failed step gives the code, and nothing is written before the end. The native Gateway checks wire shape before its own access decision, and denies before invoking the method | [input checks](../../../docs/contracts/conventions.md#проверка-входа), [owner answer](#owner-answers) |
| Access | Panel operations are open to the owner of DSH only; the plugin registers no policy for others: `remote-access/denied` | [access](../../../docs/contracts/conventions.md#доступ) |
| Plugin off or not started | `gateway/service-unavailable`, `gateway/definition-unavailable` or `gateway/method-unavailable`: the panel treats them like `dsh-learn/storage-unavailable`, an error with a retry | [codes of the platform](../../../docs/contracts/conventions.md#коды-платформы) |

**First codes.** One file adds them to `RemoteErrorDetailsMap` with the [details of the contract](../../../docs/contracts/conventions.md#подробности-ошибок): `dsh-learn/invalid-input`, `dsh-learn/course-not-found`, `dsh-learn/course-deleting`, `dsh-learn/entity-not-found`, `dsh-learn/module-not-prepared`, `dsh-learn/diagnostic-required`, `dsh-learn/content-unavailable`, `dsh-learn/storage-unavailable`, `dsh-learn/write-failed`. These are the codes that Tasks 54, 60 and 05–08 can return. A Task that first returns another code adds it there with its type. `message` is an English diagnostic; the panel takes its text from the locale by the code.

**Tested recipe of the build.** Versions of the trial: Node `24.22.3`, TypeScript `6.0.3`, esbuild `0.28.2`, Zod `4.6.6`, generator, protocol and API Gateway `0.3.0-rc.4`.

1. **Copy of the declarations.** `packages/protocol-build-only/` holds the published `package.json` and `lib/types` of `@deepseek-ai/dsh-typert-protocol` and a `tsconfig.json` with `"files": ["lib/types/index.d.ts"]`. It must lie under `packages/`: under `vendor/` the generator does not see it. A script creates the copy from the installed package, so that it cannot be edited or fall behind; it is not committed, the build creates it. The members of the pnpm workspace are named one by one, and the copy, which bears the name of a published package, is not a member. The trial used npm, so prove the installation with `pnpm install --frozen-lockfile` before and after the copy exists.
2. **Root `tsconfig.host.json`.** `module: NodeNext`, `strict`, `allowImportingTsExtensions`, `"files": []`, references to `packages/learn/tsconfig.host.json` and to the copy, and `paths` that lead `@deepseek-ai/dsh-typert-protocol` to `lib/types/index.d.ts` of the copy. The generator takes its compiler options from this file, not from the package.
3. **`packages/learn/tsconfig.host.json`.** The same `paths`, `composite`, `declaration`, `emitDeclarationOnly`, `rootDir: src`, `outDir: lib/types`, only `src/host/**/*.ts`.
4. **Source.** The service extends `TypertRemoteService` and calls `super(ctx, 'dshLearn', { namespace: 'dsh-learn' })`. A method is marked `@Remote`, without brackets; a stream `@Remote({ mode: 'stream' })`. A known failure is thrown as `RemoteError(code, message, details)`. Request and answer types stand in `src/host/types.ts`.
5. **Manifest.** `.` has `types` `lib/types/host/index.d.ts`; `./types` has `lib/types/host/types.d.ts` and its built `.js`. With the first operation come `./typert` (`lib/typert.host.d.ts`, `lib/typert.host.js`) and `./remote` (`lib/typert.remote-client.d.ts`, `lib/typert.remote-client.js`). The generator compares these paths and the literal entries in `files`: `lib/typert.host.{js,d.ts}`, `lib/typert.remote-client.{js,d.ts,d.ts.map}`; the declarations and sources that the map names are packed too. `dsh.client.inject` names `@deepseek-ai/dsh-api-gateway` beside Better Sidebar. `zod` is a runtime dependency, because the generated Host file imports it; `@deepseek-ai/dsh-typert-protocol` is a peer dependency that DSH supplies.
6. **Order.** Generator: `new WorkspaceTypertGenerator(root).generateContributors(['host'])`, then `writeWorkspaceArtifacts(root, artifacts)` with the root as the first argument. Then `tsc -p packages/learn/tsconfig.host.json`, then esbuild: Host with `packages: 'external'`, the types file by itself, the client as one bundle in the wrapper of the module loader with the generated contribution inside. The Host build must not empty `lib`.
7. **Run time.** DSH registers `./typert` of a mounted package by itself. The client calls `await ctx.remote.$mount(contribution)`, uses `ctx.inject(['remote', 'remote.<namespace>'], …)` and returns the unmount function.

**Errors met in the trial.**

| Message | Cause |
| --- | --- |
| `cannot find workspace root above …` | No root `tsconfig.host.json` or no `packages/` |
| No contribution with methods, without an error | The declarations of the protocol are not a registered project, or the alias is missing in one of the two configurations |
| `Remote boundary type … must be exported from a public non-root type subpath` | A type is exported from `.` instead of `./types` |
| `… publishes Remote artifacts but has no Remote methods` | `./remote` stands in a package without a `@Remote` method |
| `Expected 1-2 arguments, but got 0` | `@Remote()` instead of `@Remote` |
| `artifacts is not iterable` | `writeWorkspaceArtifacts` was called without the root |

Generated files are neither edited nor committed.

## Dependencies

- Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the verified registration, transport and error contracts of DSH `0.3.0-rc.4`.
- Related, not blocking: [Store courses safely](54-safe-storage.md) puts the store behind the service. [See the course library in the panel](05-course-library.md) adds the first operations and the first visible result.

## Acceptance Criteria

- [ ] From a clean checkout one command builds the generated files, the declarations and one npm archive `dsh-learn`, which holds the declared files and nothing of the build-only copy or the fixture.
- [ ] The fixture package, built the same way and installed into the stand, answers a typed call, a typed error with `details`, a refused malformed input and a stream continued from its cursor after a broken connection; its client half mounts and unmounts the contribution.
- [ ] A new method with its types in the fixture needs no change of the build: generator, type check and client see it after one build. A type exported from the root and a missing generated file fail that build with a message.
- [ ] The placeholder tab, `pnpm run check`, `pnpm run check:package`, the stand commands and CI on Linux, macOS and Windows work after the move with the same checks and coverage floors as before.

## Testing

- Build tests on a temporary copy of the workspace: every error of the table above, a build repeated over an old `lib`, a path with spaces and Cyrillic.
- Unit tests of the input check: several violations in one answer, their `path` and `limit`, a string of spaces, a request over 4 MiB.
- One test compares the pinned versions of generator, protocol, copied declarations and DSH, so that an update of one of them is noticed.
- On the disposable stand: the fixture as above, two breaks of the stream, a call while the plugin is switched off. No model is needed.

## Out of Scope

The store and its schemas belong to [Store courses safely](54-safe-storage.md), files and recovery to [Write a course and recover after a failure](60-write-and-recover.md), every operation of the product, the stream of changes and the library screen to [Task 05](05-course-library.md). HTTP routes start with [Read a text step](08-text-step.md), tools and skills with [Give the agent tools to read and change courses](13-agent-course-tools.md).

## Preparation

### Facts from the project

- **Scope and design.** The [current design package](../../design-remaining-2084/coding-agent-current/README.md) lists revision 2295; no state group or component sheet belongs to Task 45 in the [screen map](../screens.md#screen-groups) or [component map](../screens.md#components). There is no snapshot or component to implement. The existing Host entry registers nothing (`src/host/index.ts:1–7`); the client registers the localized Better Sidebar placeholder (`src/client/index.ts:14–25`). [Task 05](05-course-library.md#contract) owns `listCourses`, `watchChanges` and the first visible result; [Task 54](54-safe-storage.md) owns records and storage, and [Task 60](60-write-and-recover.md) course files and recovery. No product operation, stored data or UI change belongs to this Task.
- **Existing build and checks.** `package.json:8–35,37–50` defines the flat pnpm package, manifest and checks. `scripts/build.ts:10–33,39–50` currently clears `lib/`, builds Host and Client separately and wraps the latter for the Web module loader. `tsconfig.base.json:2–13`, `tsconfig.json:2–10` and `tsconfig.client.json:2–10` keep strict Host/tooling and browser projects separate. `vitest.config.ts:5–22` sets three test projects and the coverage floors. The move preserves these checks and floors; clearing `lib/` after generation would remove the generated output.
- **Versions and evidence.** Installed manifests resolved from the DSH installation: CLI, `dsh-typert-protocol`, `dsh-api-gateway` and `dsh-typert-loader` are `0.3.0-rc.4`. The same lookup returned `MODULE_NOT_FOUND` for the generator and Better Sidebar; that is not a statement about other profiles. The npm registry confirms [generator `0.3.0-rc.4`](https://registry.npmjs.org/@deepseek-ai%2Fdsh-typert-generator/0.3.0-rc.4) and [Better Sidebar `0.36.0`](https://registry.npmjs.org/dsh-better-sidebar/0.36.0). The generator is pinned in the trial manifest (`.scratch/experiments/rpc/packages/learn/package.json:67–75`); Better Sidebar is pinned by `scripts/stand/layout.ts:5`. Its placeholder tab was previously observed on a stand ([README](../../../README.md#verified-host-interfaces)), not reverified here.
- **Build recipe.** The [recorded trial](../../../docs/research/typed-rpc-and-streams.md#what-was-run) used npm and reproduced five generated artifacts, typed unary results and errors, input rejection, and resuming a stream by an explicit cursor. `.scratch/experiments/rpc/generate.mjs:4–7` uses `generateContributors(['host'])` and `writeWorkspaceArtifacts(root, artifacts)`; its root and package `tsconfig.host.json` files register and alias the build-only protocol declarations. The manifest (`packages/learn/package.json:13–62` within that trial) names the type and generated exports; the trial's `scripts/build.ts:13–42` builds Host with external dependencies and emits the types entry separately. The sequence is generator → TypeScript declarations → esbuild. The [failed attempts](../../../docs/research/typed-rpc-and-streams.md#what-did-not-work-first) and the [Task recipe](#contract) explain the flat layout, unregistered declarations, root-type export and missing-method traps. Frozen pnpm installs with and without the generated copy, the moved package checks and the fixture stand checks are still implementation evidence, not results from this preparation.
- **Native lifecycle and errors.** Under the installed `@deepseek-ai/` packages, `dsh-typert-loader/src/index.ts:397–416,424–448` discovers `./typert` and registers it for a qualifying mount. `dsh-api-gateway/README.md:39,58–66` describes the final `AbortSignal`, `ctx.remote.$mount()`, withdrawal, and the difference between carrier reconnection and domain recovery. `dsh-typert-protocol/lib/types/types.d.ts:84` declares `RemoteErrorDetailsMap`; `lib/types/remote-error.d.ts:12` declares `RemoteError`. `dsh-api-gateway/src/index.ts:804–811,835–843,855–863` distinguishes unavailable service, method and strict definition. Per [platform codes](../../../docs/contracts/conventions.md#коды-платформы), the later panel presents retry for these three codes, not an empty list. Task 45 adds no panel behavior.
- **Contract boundary.** [The technical design](../../dsh-learn/technical-design.md#4-разделение-ответственности-и-взаимодействие) assigns native RPC to panel actions, HTTP to file transfers as needed, and shared server logic to all adapters. The [public types](../../../docs/contracts/conventions.md#публичные-типы) live at `dsh-learn/types`; the first nine project codes use the declared [error details](../../../docs/contracts/conventions.md#подробности-ошибок). [Input checks](../../../docs/contracts/conventions.md#проверка-входа) aggregate limit violations without silently changing values; the [RPC request limit](../../../docs/contracts/conventions.md#технические-пределы) is 4 MiB. The installed Gateway (`dsh-api-gateway/src/index.ts:774–804`, `README.md:33`) checks wire arguments and their types before asking policy for a non-owner call. Refusal prevents receiver resolution and invocation. `dsh-api-remote-access/src/index.ts:199–206` permits the owner and does not allow an ordinary operation without a matching non-owner policy. Nothing in this Task adds such a policy.

### Decided by Dot

- Use the proposed `dshLearn` service name, `dsh-learn` RPC namespace, error names and input limits in the [contract conventions](../../../docs/contracts/conventions.md), as explicitly scoped by this Task. They keep one contract for later adapters and establish the bounds without introducing a product action or changing user behavior.
- Apply the generated `./typert` and `./remote` exports to the fixture now and to the delivered package with the first product operation in Task 05. This follows the Task's phase boundary and proves both exports without adding a dummy product method. The general [public-type conventions](../../../docs/contracts/conventions.md#публичные-типы) describe the package once it has Remote methods.
- No glossary or ADR update: no domain term or new architectural choice was introduced. The packaging recipe follows the recorded platform constraints; the resolved check order is a fact of the pinned platform, not a new design.

### Owner answers

- 2026-12-24 19:00:17 UTC — Follow the documented, installed DSH behavior. The native Gateway checks wire shape before its access policy; denial still precedes operation dispatch. The order «access → shape» in the product contract is for DSH Learn's own checks, not a promise about which native Gateway error comes first. Keep native access checks, add no transport policy or workaround, and do not invoke operations before admission. This preserves the scope of Task 45 and avoids a second access mechanism.

## Comments

- 2026-12-24 — Claimed in `dsh-learn-roadmap-45 spec` on `task-dsh-learn-roadmap-45` from base `7f40af58aaf524422631d6bf09dbccd3a750f410` (`origin/main`).
- 2026-12-24 — Owner direction (19:00:17 UTC), for this and subsequent Tasks: use the documented conventions and actual implementation of DSH; do not invent alternatives or add complexity. Preparation confirmed the native Gateway boundary and left `WORKFLOW.md` unchanged.
- 2026-12-24 — Decided by Dot (19:08 UTC): split the accepted spec into seven tickets, grouped `01` → `02` → `03` → `04 + 05` → `06` → `07`. The mechanical move gates path-dependent changes; the product contract and fixture Host have disjoint files and can proceed in parallel after the shared build. The split covers all four criteria without adding product behavior. The fixture's runtime check stays in the later product check on port `43182`, with no model.
- 2026-12-24 — First product check at `68fd357` failed before fixture registration: HTTP 401, the light/dark placeholder and accessibility checks passed, and all 14 installed fixture entries matched their archive. The browser check compared an entire debugger script to `lib/client.js`; the installed DSH loader instead serves a revisioned combo and an indexed source map. The [corrected runbook](../../../tests/fixtures/rpc/stand-scenarios.md#registration-and-unary-results) requires the graph-advertised script, exact fixture-section bytes and the native callback hit. Unary, malformed input, two breaks and withdrawal were not run; no product defect or runtime pass is established. The fix step does not start the stand or change product code. Repeat the check on disposable port `43182`.
- 2026-12-24 — Second product check at `05cfb6c`: HTTP 401, both placeholder themes, accessibility and all 14 installed bytes passed. The graph, advertised script, identity section and executed bytes matched; callback capture failed before unary, stream or withdrawal. The saved result does not distinguish an absent pause from a rejected frame or capture. Offline inspection found a fixture defect: the Client lacked Cordis `inject = ['remote']` before its first service access. The fix adds that declaration and checks the packed export. The next check keeps debugger state private and reports each capture stage separately. No live verification in this fix step.
- 2026-12-24 — Third product check at `11260f8`: HTTP 401, both placeholder themes, accessibility, all 14 installed files and sandboxed launch passed. Initial navigation failed before all fixture stages. The evidence reports only “exception or timeout”; it cannot distinguish Playwright navigation from the subsequent sign-in wait. The [bounded correction](../../../tests/fixtures/rpc/stand-scenarios.md#initial-navigation-and-sign-in) uses the already successful stand-browser CDP navigation and separate sign-in poll, records fixed outcomes and keeps the pre-navigation pass-through route. Product and fixture are unchanged, prior evidence is preserved, and all runtime fixture acceptance remains pending a separate check.
- 2026-12-24 — Fourth product check at `f10dc03`: navigation was admitted and sign-in was ready. HTTP 401, placeholder themes, accessibility, all 14 installed files and cleanup passed. The checker exited before recording the graph stage; the intervening UI operations had no stage of their own and the catch block suppressed failure after the prior stage had passed. Which UI operation failed is unknown. The native loader builds the fixture graph without workspace selection, so the [next checker](../../../tests/fixtures/rpc/stand-scenarios.md#initial-navigation-and-sign-in) skips that UI path, reads the graph immediately and always reports a fixed failure reason. No product or fixture code changed; no RPC result was confirmed.
- 2026-12-24 — Fifth product check at `e214b07` passed source identity, native registration and all three unary assertions, then timed out before the first watch opened. Withdrawal was not reached. The stand-local agent-browser 0.45.1 preflight did not launch a browser: it found no documented raw debugger object commands or per-frame WebSocket gate. The fixture-only [replacement](../../../tests/fixtures/rpc/stand-scenarios.md#two-native-carrier-replacements-and-explicit-resume) uses fixed agent-browser eval actions, native `connection.reconnect()` with physical Gateway socket replacement, and Host pacing after the first handled item. The product archive excludes the probe. Two losses, distinct ready generations, final cursors and withdrawal require a separate live check.
- 2026-12-24 23:32:14 UTC — Paused by the owner for a short Gateway update. Session title: `dsh-learn-roadmap-45 build 6`. HEAD at pause request: `b303383520b8757ea4be7f16de55bf719852d083`. The agent-browser run passed stand setup, placeholder, accessibility, the 14-file installed byte comparison, sandboxing and private sign-in; the fixture registration marker did not appear within 25 seconds. Loaded fixture identity, unary calls, carrier replacement and withdrawal were not verified in that run. Before stopping, the diagnostic worker built the product and prepared a fresh fixture package locally; it did not start the stand or browser, install the fixture or inspect the page. No product defect was established or code changed. On explicit owner resume, run one bounded diagnostic on the disposable stand at port `43182`: verify the exact fixture entry and loaded script before checking native activation and marker visibility. Do not retry the unchanged acceptance check. The Task remains claimed; no automatic continuation.
- 2026-12-24 23:38:29 UTC — Resumed by the owner after the Gateway update in `dsh-learn-roadmap-45 build 6` at published `4369ccc`. Continue the bounded disposable diagnostic from the pause entry with the installed agent-browser. Preserve the prior evidence and keep runtime acceptance open until actually verified.
- 2026-12-24 — Bounded agent-browser diagnostic at `21d892d`: build, all 14 installed files, sandbox and private sign-in passed. The fixture and its dependencies were in the boot graph, its advertised script loaded as a script, same-origin combo and map fetches passed, Plugins showed it enabled, and its native marker reported registration and a ready generation. The old missing marker did not recur. Searching the map for `lib/client.js` did not find the section; this was not a byte mismatch. The [runbook](../../../tests/fixtures/rpc/stand-scenarios.md#native-registration-and-unary-results) now uses the installed DSH source naming and indexed offset. Next: verify section bytes and then run unary, both carrier replacements and withdrawal in one disposable check. No runtime RPC acceptance yet.
- 2026-12-24 — Product-check continuation at `43358b3` built the product and packed all 14 fixture files, but setup exited 1 because `pnpm run stand stop` was invoked from the fixture directory, which has no `stand` script. No stand or browser started; cleanup from the Task worktree passed. Decided by Dot: authorize one corrected run, packing in a subshell and checking the Task worktree and its `stand` script before stand operations. This is a setup failure, not a product defect or runtime acceptance result.
- 2026-12-25 — Corrected product run at `396a52f`: Task workdir, stand script, build and 14-file pack passed. Fixture install stopped at `spawnSync dsh` (`ENOENT`); browser and RPC checks did not run. Cleanup passed. Decided by Dot: preflight the executable paths and supply the verified absolute DSH executable via `DSH_LEARN_DSH` on every stand and fixture-install invocation, then make one corrected run. No product defect was established.
- 2026-12-25 — Product run at `ccbe99f`: preflight, build, 14 installed byte matches, both HTTP 401 results, sandboxed sign-in and the visible placeholder in both themes passed. The custom parser did not recognize the light-theme agent-browser accessibility report; no accessibility finding was established. Dark accessibility, page errors and RPC were not checked; cleanup passed. Decided by Dot: use the required, previously passing `pnpm run stand:browser` for the placeholder, both accessibility checks and page errors, then use agent-browser only for the native RPC fixture. No new driver or parser.
- 2026-12-25 — Two-phase product check at `7a9bd57`: fresh disposable stand at `43182` returned HTTP 401. The required `pnpm run stand:browser` exited 1 without a recognized sanitized result or new screenshots. The retained evidence does not establish the failure cause, a placeholder regression or an accessibility finding. RPC phase did not run. Prior screenshots were preserved; browser and stand cleanup passed and the key file was absent. Stopped without retry, replacement driver or PR. Product acceptance remains open pending diagnosis of the standard command failure.
- 2026-12-25 00:25:09 UTC — Waiting for the owner: how should Task 45 finish verification? Deferred under the owner's night rule until 06:00 UTC (09:00 MSK); the Task remains claimed with its branch and worktree intact, does not take an active slot during the deferral, and no dependent Task starts. Published HEAD entering deferral: `2a84b200f37e1e3effda26cf802569bfe5da6443`. The sanitized two-phase evidence at `task45-product-two-phase-20261225-0018/results.txt` records HTTP 401, then standard `stand:browser` exit 1 without a recognized report or new screenshots; the screenshot-redirection preload was present, but its effect is unknown. Cleanup passed. Offline check and package verification passed previously. No product defect was established; exact runtime identity, all unary assertions, both physical carrier losses and withdrawal have not been accepted together. No PR or lasting-stand update. Option A (recommended): a fresh independent native product-check reviewer first diagnoses the standard command failure, including whether the preload interfered, then runs the unmodified standard check and installed agent-browser RPC on disposable port `43182`. Option B: the owner explicitly revises the acceptance criteria in a separate decision; not recommended or authorized. No bypass or relaxation. Do not retry or automatically resume.
