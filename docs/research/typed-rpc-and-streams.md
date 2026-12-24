# Typed RPC, a stream and SQLite in a plugin outside the DSH repository

Date: **2026-12-24**. Trial of a throwaway plugin on the installed DSH `0.3.0-rc.4`, and facts read in its packages. It is evidence, not a requirement: the rules for DSH Learn are in the [conventions of the contracts](../contracts/conventions.md), the recipe to build from is in [Task 45](../../.scratch/dsh-learn-roadmap/issues/45-package-rpc-storage.md). Code: [experiments, RPC](../../.scratch/experiments/README.md#rpc).

## Result

- **Yes:** generated unary RPC, a typed business error, a strict check of the input on the Host and a stream over the WebSocket of the Gateway work in a plugin outside the DSH repository. One npm package is delivered; a copy of the published declarations of the protocol is needed for the build only.
- **No** for a flat repository: the generator looks for projects under `packages/`.
- **Yes:** an ordinary bundle installs `@deepseek-ai/dsh-storage-sqlite`, and a record written over RPC is read after a full restart of DSH and in the database file itself.

## What was run

- **Computer:** a laptop, Ubuntu 24.04 x86_64. macOS and Windows were not tried.
- **Versions:** DSH CLI, Typert generator, protocol and registry, API Gateway, Connection, `dsh-storage-domain` and `dsh-storage-sqlite` `0.3.0-rc.4`; Cordis 4.2.1; Better Sidebar 0.36.0; Node 24.22.3; TypeScript 6.0.3; esbuild 0.28.2; Zod 4.6.6; npm 11.19.1; pnpm 11.9.0 inside the installer of DSH.
- **Isolation:** own `HOME`, `DSH_HOME`, working directory and port on 127.0.0.1; no model, no browser, no data of the owner.
- **Repeated on the same day from the copy in this repository**, in an empty directory: `npm ci`, generation, type checks, build, packing, installation and the probe. The five generated files were identical, and the probe ended with 0 ([output](../../.scratch/experiments/rpc/recorded/probe.txt)).

| Step of the probe | Seen |
| --- | --- |
| Call without the cookie | HTTP 401 |
| Write and read a record | `{ ok: true, value }` |
| Read a missing record | `{ ok: false, error }` with the code `learn-spike/not-found` and typed `details` |
| A number instead of a string | `gateway/input-invalid` with `endpoint` and `field` |
| Stream from 0, socket cut after two items, new cookie, stream from 2 | 1, 2, then 3, 4 and the end |
| Restart of DSH, read again | The same record |
| The installed browser bundle on the real client SDK, with stubs for the interface | Write, typed error, stream with a break and a cursor |
| Database | File mode `0600`, table `u_learn_spike_records`, one JSON document a row |

## What did not work first

| Attempt | Result |
| --- | --- |
| Flat repository | `typert-generator: cannot find workspace root above …` |
| Declarations of the protocol under `vendor/`, or not registered as a project | No error and no methods: the analysis accepts `@Remote` only from a registered project with the name of the package |
| Request types exported from the root | `Remote boundary type … must be exported from a public non-root type subpath` |
| `@Remote()` with brackets | `Expected 1-2 arguments, but got 0` |
| `ctx.on('dispose')` | Not an event: use `ctx.effect` |
| `writeWorkspaceArtifacts(artifacts)` | `artifacts is not iterable`: the root is the first argument |
| HTTP body with `args` only | `gateway/bad-request`: the carrier adds the envelope `client-request`, the arguments lie under `payload.args` |
| Client check with `tsc` and a found `tsconfig.json` | `TS5112`; `--ignoreConfig` helps |

## How to repeat

In a copy of [the folder](../../.scratch/experiments/rpc) outside the repository. `DSH_INSTALL_DIR` is the folder of the installed `@deepseek-ai/dsh`, `DSH_NODE_EXECUTABLE` the Node that runs it; DSH sets both in its Sessions.

```sh
npm ci --ignore-scripts --registry https://registry.npmjs.org
mkdir -p packages/protocol-build-only
cp -r node_modules/@deepseek-ai/dsh-typert-protocol/lib node_modules/@deepseek-ai/dsh-typert-protocol/package.json packages/protocol-build-only/
echo '{"files":["lib/types/index.d.ts"]}' > packages/protocol-build-only/tsconfig.json
node generate.mjs
node_modules/.bin/tsc -p packages/learn/tsconfig.host.json
node packages/learn/scripts/build.ts
node_modules/.bin/tsc --ignoreConfig --noEmit --module NodeNext --target ES2022 --strict --skipLibCheck \
  --jsx react-jsx --allowImportingTsExtensions packages/learn/src/client/index.ts

umask 077
root="$PWD/stand"; mkdir -p "$root/home" "$root/dsh" "$root/workspace" "$root/package"
npm pack --ignore-scripts --pack-destination "$root/package" ./packages/learn
(cd "$root/workspace" && env -i HOME="$root/home" DSH_HOME="$root/dsh" PATH="$PATH" \
  npm_config_registry=https://registry.npmjs.org "$DSH_NODE_EXECUTABLE" "$DSH_INSTALL_DIR/lib/bin.js" \
  plugin --profile web add dsh-better-sidebar@0.36.0 "$root/package/dsh-learn-0.0.0.tgz")
node probe.mjs
```

The probe starts DSH on 127.0.0.1:43967 twice, stops it and checks that the port is free. It calls `ss`, so it runs on Linux.

## Facts read in the packages of DSH

Read in `0.3.0-rc.4`, not run unless it is said. Paths are relative to `node_modules/@deepseek-ai/`. What DSH Learn makes of them stands in the [platform conditions](../contracts/conventions.md#платформенные-условия).

| Fact | Where |
| --- | --- |
| DSH registers `./typert` of a mounted package by itself; the client mounts `./remote` with `ctx.remote.$mount()` (run) | `dsh-typert-loader/README.md`, `dsh/docs/api-gateway.md` |
| Unknown fields of an object are dropped, extra parameters of the envelope refused; limits are the plugin's job. An unknown exception becomes `gateway/internal` | `dsh-api-gateway/README.md` |
| A last argument `AbortSignal` is supplied by DSH. Stopping is cooperative and undoes nothing | `dsh-api-gateway/README.md` |
| A buffered request may have 300 MiB by default, with the envelope. No limit of the answer was found | `dsh-client-connection/src/http-bridge.ts` |
| All streams of a browser share one socket. Defaults: 1 MiB waiting for the client, 256 KiB per stream to the Host; items to the Host are checked, items to the client are not | `dsh-api-gateway/README.md`, `src/stream-server.ts` |
| `$stream()` connects again, but nothing is replayed: the opening state or the cursor is the job of the domain | `dsh-api-gateway/README.md` |
| A route of the web server takes any HTTP method and requires sign-in by default. Range requests are not promised for a resource of our own | `dsh-host-webserver/src/index.ts`, `README.md` |
| `ctx.fileUpload` serves the attachments of a conversation, not files of a course; an upload cannot be resumed | `dsh-client-file-upload/README.md` |
| All records of a domain are in memory; one queue of writes; no SQL, index or transaction over several records. The schema is checked when the domain opens, not at `put` | `dsh-storage-domain/src/domain.ts`, `src/spec.ts` |
| One upsert is one SQLite statement; `deleteMany` and the first write after a change of the version run in `BEGIN IMMEDIATE`. After a failed rollback the backend refuses to work | `dsh-storage-sqlite/src/unit.ts` |
| A tool needs a schema of its input and of its output. `exec.agent` may be missing in a call from a program | `dsh-tools/src/contracts.ts` |
| A question goes to a live agent; a subagent is refused. A skipped question is not a consent | `dsh-user-questions/README.md` |
| The draft of a chat is state of the client: `insertQuote` adds a quote without sending | `dsh-client-ui-conversation/src/client/contract/input.ts` |

## Overtaken by later findings

- **The route in the shared row.** The trial sent its domain to SQLite by a patch of the shared row `storage-domain`. A patch replaces the whole `config` of the row, and with the plugin off, or in a second process without the lock, no domain of DSH would open. This way is **rejected**; the candidate is an isolated pair, see [storage and the lock](storage-and-lock.md) and the [contract](../contracts/conventions.md#как-направить-домен-на-sqlite).
- **The path of the database** was inside `DSH_HOME` without the name of the profile. The contract demands the name.
- **The probe takes any key and value.** Names of the namespace, the domain and the codes in DSH Learn follow the [names of the contract](../contracts/conventions.md#имена).

## Limits

Not tried: a browser, the tab in Better Sidebar, recovery by `$stream()` in an answering client, access of others than the owner, uploads and media, load, a crash or loss of power, a change of the schema, `pnpm` as the installer of the workspace (the trial used npm), macOS and Windows. What still has to be proved on a running DSH stands in the [list of the contracts](../contracts/README.md#что-проверить-на-работающем-dsh).
