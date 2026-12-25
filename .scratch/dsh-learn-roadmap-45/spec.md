# Task 45: Package and typed RPC foundation

**Status:** ready-for-agent

Source: [Task 45](../dsh-learn-roadmap/issues/45-package-rpc-storage.md), including its [preparation](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#preparation) and [owner answer](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#owner-answers). This is the status of the spec; the Task run remains `claimed`.

## Problem Statement

DSH Learn opens a placeholder in Better Sidebar, but its flat package has no typed Remote build. Later work needs to add panel operations without inventing a transport, duplicating server rules, or changing the package layout for every operation. This foundation must not change anything the learner sees.

## Solution

Keep one installable `dsh-learn` package and the existing placeholder. Prepare its build and one server service for native DSH RPC. Prove generation, packaging and Remote behavior with a separate test fixture, without adding a product endpoint or a store. The fixture and the copied protocol declarations stay out of the delivered archive.

## User Stories

1. As a learner, I want the existing Better Sidebar placeholder to remain unchanged, so that a foundation update does not add unfinished controls or text.
2. As a maintainer, I want one archive from a clean checkout, so that I can install the main plugin without test or build-only material.
3. As a maintainer, I want to add one typed method and its boundary types without changing the build, so that later tasks can add operations through the same pipeline.
4. As a maintainer, I want panel RPC, later HTTP routes and agent tools to share one server service, so that future adapters do not duplicate course rules.
5. As a client developer, I want typed success and error details from native RPC, so that the panel can distinguish failures without interpreting English diagnostics.
6. As a service developer, I want DSH to reject malformed input and DSH Learn to report all applicable limit violations together, so that callers can correct invalid values without silent trimming or coercion.
7. As the DSH owner, I want native admission preserved, so that a denied call never reaches operation logic and no new transport policy is needed.
8. As a client developer, I want to mount and withdraw a native Remote contribution with the fixture, so that its methods follow the plugin lifecycle.
9. As a client developer, I want the fixture stream to continue from its last handled cursor after a break, so that transport recovery is not mistaken for automatic replay.
10. As a maintainer, I want failed generation and package checks to identify missing artifacts or invalid exports, so that a broken archive is caught before installation.
11. As a maintainer, I want exact platform pins and a documented build recipe and dependency licences, so that an upgrade does not silently invalidate the evidence.
12. As a maintainer, I want the same checks and coverage floors after the move on Linux, macOS and Windows, so that the layout change does not hide a regression.

## Implementation Decisions

- Move the plugin into the workspace's `packages/` layout; keep the published protocol declaration copy beside it as a generated, build-only project, not a pnpm workspace member. Register its declarations in the workspace Host TypeScript configuration and resolve the protocol alias in both Host configurations. Keep the mechanical move in one ticket; it may exceed the file limit as Task 45 allows. Preserve existing behavior and verification.
- Use the [Task build recipe](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract): generate the Host face with `WorkspaceTypertGenerator.generateContributors(['host'])`, then call `writeWorkspaceArtifacts(root, artifacts)`. Emit TypeScript declarations next, then run esbuild: external Host packages, separate types output, and a wrapped Web client bundle. The Host build must not clear the generated output. Generate the protocol copy from the installed package rather than editing or committing it. Document the recipe and the observed failure modes in the README or its linked document.
- The single delivered package retains the Host and Web entries, bundle metadata, locales and icon, and adds the root Host declaration target and `./types` declaration and JS targets. The [fixture manifest recipe](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) declares its generated `./typert` and `./remote` JS and declarations, the Remote declaration map and its referenced files. The archive check verifies declared files and export targets. The delivered package does **not** export `./typert` or `./remote` until Task 05 adds the first product operation; there is no dummy product method.
- Follow the [technical design](../dsh-learn/technical-design.md#4-разделение-ответственности-и-взаимодействие): native RPC for panel operations, protected HTTP when needed for files, and one shared server implementation. Start the `dshLearn` Cordis service with RPC namespace `dsh-learn`, without waiting for a store. The fixture uses native `TypertRemoteService`, `@Remote`, and the stream decorator option. DSH discovers the fixture's Host contribution; the fixture client awaits `ctx.remote.$mount()` before the first call, consumes the mounted namespace through Cordis injection and returns its disposer.
- Follow the [public types](../../docs/contracts/conventions.md#публичные-типы) and [formats](../../docs/contracts/conventions.md#форматы-значений). A call takes one `request` object and may take a final DSH-supplied `AbortSignal`. Public boundary types are under `dsh-learn/types`, not the root; use JSON-safe types and `kind` for a discriminated union. A successful call returns `{ ok: true, value }`; native `RemoteError` yields `{ ok: false, error: { code, message, details } }`. Register the nine initial codes named by Task 45 in `RemoteErrorDetailsMap` with the [specified details](../../docs/contracts/conventions.md#подробности-ошибок). Diagnostics are English; later panel text is localized by code and details.
- Keep the [owner-approved Gateway boundary](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#owner-answers). Native DSH checks wire shape before its own access decision: malformed shape is `gateway/input-invalid` with `endpoint` and `field`, and unknown object fields are discarded by the platform. Refusal is before receiver resolution and invocation. Do not add a non-owner policy, a second transport or an ordering workaround. Inside DSH Learn, preserve the [documented order](../../docs/contracts/conventions.md#проверка-входа). Return applicable limit violations together as `dsh-learn/invalid-input` with `issues` (`path`, `reason`, `limit`); treat whitespace-only input as empty, do not silently alter values, and enforce the 4 MiB RPC request limit. No product data is written by this Task.
- Pin DSH, generator, protocol and the verified API Gateway baseline to `0.3.0-rc.4`, and Better Sidebar to `0.36.0`. Follow the Task recipe for protocol as a peer supplied by DSH, Zod as a runtime dependency of generated Host code, and Client injection of API Gateway alongside Better Sidebar where the fixture mounts Remote. Record added dependencies and licences. Recheck platform conditions before changing a pin.

## PRD and Screen Mapping

No [PRD §11 scenario](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) is accepted end to end by Task 45. The table maps the foundation it supplies and distinguishes that from later product behavior.

| PRD §11 scenarios | Foundation delivered here and what remains |
| --- | --- |
| 4–9, 14, 17–18, 21: study actions, practice, scoring and corrections | Stories 3–7 and criteria 2–3 establish a shared typed boundary and error behavior. No study, scoring, attempt or correction rule is implemented. |
| 10, 12, 19: continuity, version preservation and isolated installed copies | Story 4 keeps the service independent of storage; story 9 and criterion 2 prove only explicit fixture cursor recovery. Records are Task 54; files and write recovery are Task 60. No learner state or durable replay is proved. |
| 13: right sidebar and separation from chat | Stories 1 and 4, criteria 2 and 4: keep the current Better Sidebar placeholder and prove native Client-to-Host calls in the fixture. The library, its `listCourses` and `watchChanges`, and its real screen states start in Task 05. No chat actions or UI are added. |
| 23, 30: the main plugin independent of optional execution and checked across platforms | Stories 2, 11–12, criteria 1 and 4: one main package with no execution environment added and existing cross-platform CI preserved. No optional environment, onboarding or live language/installation workflow is accepted here. |
| 1–3, 11, 15–16, 20, 22, 24–29: planning, diagnosis, materials, export, quoting, search and optional practice environments | No Task 45 behavior or acceptance criterion requires these scenarios. The relevant product Tasks retain them. |

The [screen group map](../dsh-learn-roadmap/screens.md#screen-groups) and [component map](../dsh-learn-roadmap/screens.md#components) assign Task 45 no group, state name or component sheet. The existing placeholder is a regression baseline, not a new design state. The Task 05 library groups `LIB-LIST`, `LIB-LOAD` and `LIB-ERROR` are not Task 45 acceptance targets.

## Testing Decisions

- Reuse the existing test boundaries: component tests through `apply(ctx)` and the existing accessibility assertion for the placeholder; tooling tests and a temporary copy of the fixture workspace for build and archive behavior; and the existing disposable stand for native lifecycle and RPC behavior. Assert observable registration, outputs, errors, archive contents and stream items rather than internal helper calls. No new test boundary or real model is required.
- In tooling tests, cover the recorded generation failures, a build over old output, a path containing spaces and Cyrillic, a new fixture method without a build change, and a missing generated file. Check frozen pnpm installation before and after the protocol copy exists, and compare the pinned generator, installed protocol, copied declarations and DSH versions. Test the input limit checker for multiple violations in one response, their `path` and `limit`, whitespace-only input and a request over 4 MiB.
- On the Task 45 disposable stand, use port `43182` for every start. Install the separately packed fixture and check native mount/unmount, typed unary success, typed error details, malformed input, and explicit cursor continuation after **two** connection breaks. Check a call while the plugin is off: the platform reports an unavailable method, service or definition, not an empty success. No other stand is part of this test.

### Acceptance Criteria

1. From a clean checkout one command produces the generated files, declarations and one `dsh-learn` npm archive with its declared contents, excluding the build-only protocol copy and the fixture. Generated Remote exports are proved in the fixture, not declared by the product before Task 05.
2. The fixture built with the same pipeline and installed on the disposable stand proves native Client mount/unmount, a typed call, a typed error with `details`, rejection of malformed input, and continuation from the last handled cursor across two breaks.
3. Adding a fixture method and its types requires no build change: generator, type check and client see it after one build. A boundary type exported from the root and a missing generated file each fail the build with a diagnostic.
4. The placeholder, `pnpm run check`, `pnpm run check:package`, stand commands and Linux/macOS/Windows CI keep working after the move with the same checks and coverage floors.

## Out of Scope

- No product RPC operation, panel change, HTTP route, tool or skill. [Task 05](../dsh-learn-roadmap/issues/05-course-library.md#contract) owns the first two product RPC operations; HTTP routes and tools start in Tasks 08 and 13 respectively.
- No course storage, schema, files or recovery. These belong to [Task 54](../dsh-learn-roadmap/issues/54-safe-storage.md) and [Task 60](../dsh-learn-roadmap/issues/60-write-and-recover.md). The fixture's explicit cursor is not a product stream protocol or browser replay guarantee.
- No additional admission mechanism, transport workaround, installation into the owner's DSH or change to the lasting stand.

## Further Notes

- [Preparation](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#facts-from-the-project) distinguishes the installed CLI, protocol, loader and Gateway source from the npm-confirmed generator and Better Sidebar pins. The [prior trial](../../docs/research/typed-rpc-and-streams.md#what-was-run) used npm and observed five stable generated files, unary RPC, typed errors, malformed input rejection and explicit-cursor continuation. It does not prove the moved pnpm build, the two-break fixture, the product panel, or cross-platform results. Those checks belong to implementation, not publication of this spec.
