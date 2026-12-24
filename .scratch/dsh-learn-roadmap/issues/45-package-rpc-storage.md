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
| Order of the checks | Access, shape, course, repeat, diagnostic, item, version, rules; the first failed step gives the code, and nothing is written before the end | [input checks](../../../docs/contracts/conventions.md#проверка-входа) |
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

## Comments

- 2026-12-24 — Claimed in `dsh-learn-roadmap-45 spec` on `task-dsh-learn-roadmap-45` from base `7f40af58aaf524422631d6bf09dbccd3a750f410` (`origin/main`).
