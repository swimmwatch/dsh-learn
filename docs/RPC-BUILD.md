# Native RPC build

## From a clean checkout

Run `pnpm install --frozen-lockfile`, then `pnpm run check:package`. This builds, packs and validates one `dsh-learn` archive in a temporary directory. To retain an archive, run `pnpm run build`, then `pnpm --dir packages/learn pack`. `pnpm run check:package [archive]` also accepts an explicit archive.

1. [Preparation](../scripts/prepare-rpc-protocol.ts) copies the installed protocol `package.json` and `lib/types` to `packages/protocol-build-only/` and writes a `tsconfig.json` whose `files` names `lib/types/index.d.ts`. The copy must be under `packages/`, not `vendor/`. It is neither a pnpm workspace member nor an archive input. Never edit or commit the copy or any generated files.
2. The [root Host config](../tsconfig.host.json) registers the plugin and the copied project. Both that config and the [package Host config](../packages/learn/tsconfig.host.json) alias the protocol import to the copied entry. The generator uses the root compiler options; declaration emit uses the package config.
3. [The shared build](../scripts/build.ts) clears the package's old `lib/` once, runs `new WorkspaceTypertGenerator(root).generateContributors(['host'])`, and passes the result to `writeWorkspaceArtifacts(root, artifacts)`. It then emits declarations with `tsc -p tsconfig.host.json` from the package directory.
4. esbuild bundles the Host and the separate public types entry with packages external, then bundles the Web client and wraps it for the DSH loader. Nothing clears `lib/` after generation. The Web entry includes the generated `./remote` descriptors and their pure `remote-info` factory; the archive gate permits that exact helper in `lib/client.js`, not the rest of the protocol or Gateway. React, Zod and the public UI primitive subpath resolve through the shell.

## Grow the fixture, not the product archive

In a temporary fixture workspace, add a method to the [fixture Host](../tests/fixtures/rpc/packages/rpc-fixture/src/host/index.ts) and export its request and result interfaces from `src/host/types.ts`, the source of `./types`. Use one request object, `@Remote` for unary methods and `@Remote({ mode: 'stream' })` for streams. Invoke the same `buildPlugin(root, pkg)` once. The [growth regression](../tests/tooling/rpc-generator.test.ts) checks the generated Host and Remote descriptors, then compiles the changed Client against the real generated declaration, verifying that the compiler rejects a malformed request and use of a numeric result as text. The [fixture Client](../tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts) awaits `ctx.remote.$mount()` with the generated contribution, consumes `remote.rpc-fixture` via Cordis injection and returns the disposer. Its manifest injects API Gateway alongside Better Sidebar.

The [product manifest](../packages/learn/package.json) exports declarations and JavaScript at `.` and `./types`, has a string `./client` export, and ships its bundle patch, locales and icon. Its generated `./typert` and `./remote` exports describe the owner-panel reads `dsh-learn/getCourse`, `dsh-learn/getProgram`, `dsh-learn/getSource`, `dsh-learn/getStep` and `dsh-learn/listCourses`, the write [`dsh-learn/markStudied`](contracts/reading.md#markstudied), and the stream `dsh-learn/watchChanges`. The [separate fixture manifest](../tests/fixtures/rpc/packages/rpc-fixture/package.json) uses the same export layout for its probe operations. List `lib/typert.host.{js,d.ts}` and `lib/typert.remote-client.{js,d.ts,d.ts.map}` individually in `files`; include the declaration map's referenced sources. The product map needs `src/host/rpc.ts`, not the rest of the Host sources.

The [product archive test](../tests/tooling/package.test.ts) verifies packed export targets and types, and excludes sample files and content, RPC fixture paths and markers, and build-only protocol paths. The [fixture archive test](../tests/tooling/rpc-fixture-package.test.ts) separately builds, typechecks and packs the fixture, verifies its generated exports and declaration map, and checks that the product archive checker rejects its bundled protocol module.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `cannot find workspace root above …` | Root discovery needs both `tsconfig.host.json` and `packages/`. Pass the prepared workspace root to the shared build. |
| `Could not resolve ../../lib/typert.remote-client.js` | The generator can omit methods if the protocol project is not registered or the root alias is missing. Check both Host configs and the generated copy before debugging the Client. |
| `Remote boundary type … must be exported from a public non-root type subpath` | Export the type from `./types`, not just `.`. |
| `publishes Remote artifacts but has no Remote methods` | Do not declare Remote artifacts for a contribution without `@Remote` methods. |
| `Expected 1-2 arguments, but got 0` | Write `@Remote`, not `@Remote()`. |
| `artifacts is not iterable` | Call `writeWorkspaceArtifacts(root, artifacts)`; do not omit `root`. |
| Missing generated output or `package files must include …` | Rebuild before checking Client types or packing. Check both the `files` list and export targets; a stale JS file cannot replace its generated declaration or map. |

## Dependencies and licences

Versions and SPDX licence identifiers from the installed package manifests:

| Package | Version | Licence | Role |
| --- | --- | --- | --- |
| `@deepseek-ai/dsh-typert-generator` | `0.3.0-rc.4` | MIT | Workspace build dependency |
| `@deepseek-ai/dsh-typert-protocol` | `0.3.0-rc.4` | MIT | Build-only declaration source and Host runtime peer supplied by DSH |
| `@deepseek-ai/dsh-api-gateway` | `0.3.0-rc.4` | MIT | Fixture Client types and DSH-provided runtime service |
| `@deepseek-ai/dsh-client-ui-primitives` | `0.3.0-rc.4` | MIT | Development-only types and published Client primitive for the component test; the browser uses the shell's existing module |
| `zod` | `4.6.6` | MIT | Runtime dependency of the generated Host and Remote JavaScript; the product Web bundle uses the shell's Zod, while the separate fixture builds its existing private copy |
| `esbuild` / `typescript` | `0.28.2` / `6.0.3` | MIT / Apache-2.0 | Existing build tools |

## Evidence and limits

The Task 45 baseline checked the frozen install before and after the protocol copy existed. Offline regressions exercise a path with spaces and Cyrillic, a second build over existing output and broken inputs or artifacts. Local `pnpm run check` and `pnpm run check:package` use the existing floors and packaging rules. The [Linux, macOS and Windows CI matrix](../.github/workflows/check.yml) is unchanged; local results are not results on all three runners.

The [earlier generator trial](research/typed-rpc-and-streams.md#limits) used npm and did not verify pnpm or cross-platform execution. The [library RPC test](../tests/integration/library/native-rpc.test.ts) exercises the built Host and the actual generated Client in one isolated in-process composition. It uses the public entrypoints of the matching DSH installation named by `DSH_INSTALL_DIR`; without them it explicitly skips. The [product Web Client test](../tests/client/panel.test.tsx) exercises the actual `apply` and generated contribution with typed Remote and Better Sidebar substitutes and the published UI primitive. Physical carrier evidence is separate and follows the [fixture runtime scenarios](../tests/fixtures/rpc/stand-scenarios.md).

This verifies the native RPC build boundary in [Technical Design §4.1](../.scratch/dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению), not the product scenarios in [PRD §11](../.scratch/dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) or [the onboarding flow](../.scratch/dsh-learn/onboarding.md#ход-онбординга). The [Glossary's Language section](../GLOSSARY.md#language) defines the product terms; the fixture has no course data.
