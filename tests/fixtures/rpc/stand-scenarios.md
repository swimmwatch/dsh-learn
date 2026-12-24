# Native RPC fixture scenarios

Run this only in the later product check, from the Task worktree. Follow the [disposable stand isolation rules](../../../docs/agents/task-runs.md#disposable-stand). Use only `127.0.0.1:43182`, the stand's `web` profile and a separate sandboxed browser. Do not pass `--with-model`. Never print or retain a launch URL, cookie, credential, or raw browser traffic.

## Build and install

Prepare the service and Web bundle with the same build as the product, in a fresh directory under `.local`:

The fixture's Client type check uses the pinned devDependency `@deepseek-ai/dsh-api-gateway@0.3.0-rc.4` (MIT); Gateway itself is supplied by Harness at runtime.

```sh
pnpm run build
node --input-type=module <<'JS'
import { cpSync, mkdirSync, mkdtempSync, symlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPlugin } from './scripts/build.ts'

mkdirSync('.local', { recursive: true })
const root = mkdtempSync(resolve('.local/rpc fixture-'))
const pkg = join(root, 'packages', 'rpc-fixture')
const protocol = join(root, 'packages', 'protocol-build-only')
cpSync('tests/fixtures/rpc/packages/rpc-fixture', pkg, { recursive: true })
cpSync('tests/fixtures/rpc/tsconfig.host.json', join(root, 'tsconfig.host.json'))
cpSync('packages/protocol-build-only', protocol, { recursive: true })
const installed = new URL(import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
symlinkSync(fileURLToPath(new URL('../../', installed)), join(protocol, 'node_modules'), 'junction')
mkdirSync(join(root, 'node_modules'))
symlinkSync(dirname(createRequire(installed).resolve('zod/package.json')), join(root, 'node_modules', 'zod'), 'junction')
await buildPlugin(root, pkg)
console.log(pkg)
JS
```

Set `fixture` to the absolute package directory printed above. Pack it with `(cd "$fixture" && pnpm pack)`. Stop and reset the disposable stand, then run `pnpm run stand start --port 43182` to provision the normal product. Stop it, install only the fixture into that provisioned stand, and start again:

```sh
node --input-type=module - "$fixture/dsh-learn-rpc-fixture-0.0.0.tgz" <<'JS'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readArchive } from './scripts/package-check/archive.ts'
import { installedMismatches, standEnv, standLayout, STAND_PROFILE } from './scripts/stand/layout.ts'

const layout = standLayout('.local/stand')
const archive = resolve(process.argv[2])
const result = spawnSync(process.env.DSH_LEARN_DSH ?? 'dsh', ['plugin', '--profile', STAND_PROFILE, 'add', archive], {
  cwd: layout.workspace,
  env: standEnv(layout, process.env),
  stdio: 'inherit',
})
if (result.error) throw result.error
assert.equal(result.status, 0, 'Fixture installation failed')
const packed = readArchive(readFileSync(archive))
const root = join(layout.home, 'profiles', STAND_PROFILE, 'node_modules', 'dsh-learn-rpc-fixture')
const installed = new Map([...packed.keys()].map((path) => [path, readFileSync(join(root, path))]))
assert.deepEqual(installedMismatches(packed, installed), [], 'Installed fixture differs from archive')
JS
pnpm run stand start --port 43182
```

Require the byte comparison and a ready stand. Use the stand-local `agent-browser` 0.45.1 CLI in a dedicated session with a fresh stand-local Chromium profile, following the Task 01 sandboxed browser flow. If attaching, attach only to the independently sandboxed disposable Chromium's loopback CDP port, never the owner's browser. Stop if sandboxing cannot be confirmed. Use the private stand sign-in script; pass the signed navigation expression through `agent-browser eval --stdin`, not command arguments or output, and do not capture its input, output or errors. Wait for the authorized origin, empty query and complete document before beginning. The product placeholder and accessibility remain separate checks.

## Native registration and unary results

Use `agent-browser eval` for fixed expressions only. Read `globalThis.__dshLearnRpcFixture?.status()` and require `registered: true`, an empty `attempts` list and empty `handled` list. The probe is installed only on `127.0.0.1:43182`, in the native injected callback after the single awaited `$mount`. It exposes fixed fixture actions and sanitized results, not a context, Remote namespace, credentials or arbitrary RPC. Do not mount it manually or reload to make a missing marker pass.

Require the exact fixture entry in the native boot graph. Before fetching any verification resources, identify the exact advertised combo or fallback requested by the current page as a script. Use its script resource timing or a capturing `load` listener for script elements registered before navigation with agent-browser's documented init-script support, so reuse of a preload does not look like missing execution. A preload entry alone does not count. Verify that this combo contains the byte-verified installed `lib/client.js` at the matching indexed-map offset. Resolve the map reference against the combo and fetch both only on the authorized origin, with redirects rejected. Return only matches, never script bodies or raw URLs. The native callback marker proves activation, not just download. The DSH mapping is documented in the installed `dsh/docs/subsystems/client-modules.md`, **The bundle route and index injection**.

For this fixture, the indexed-map identity source is exactly `/plugins/dsh-learn-rpc-fixture/client.js`, not a path ending in `lib/client.js`. In the installed `dsh-client-modules/src/index.ts`, `buildCombo` assigns `fileName: 'client.js'` and `prepareSource` uses `/plugins/<id>/<fileName>` for a bundle without a `sourceURL` trailer. Select the section at the fixture's position in the advertised batch order (index zero for the single-resource fallback). Require its sole source to equal that identity and its sole `sourcesContent` to equal the installed file. Use the section's zero-based line and column to verify that the served combo contains exactly those bytes there, followed by `;\n` (`buildComboScript`, `buildComboSourceMap`). Do not search by suffix or compare the entire combo to the installed file.

Run `globalThis.__dshLearnRpcFixture.unary()` and require `{ echo: true, failure: true, malformed: true }`. It checks exact echo data, typed `rpc-fixture/rejected` details and `gateway/input-invalid` with the fixture endpoint and field. Null or any false result fails.

## Two native carrier replacements and explicit resume

Use only `status()`, `startWatch()` and `breakCarrier()` on the same probe. A non-null native generation means Gateway's `$events` readiness handshake succeeded. No WebSocket interception, offline simulation or additional socket is needed: the installed `dsh-client-connection/README.md` **Connection generation** and `src/client/connection.ts` show that `connection.reconnect()` starts a fresh physical attempt. `dsh-api-gateway/src/client/index.ts` wires that callback to `streams.reconnect()`; `src/client/stream-client.ts` fails active streams with `gateway/carrier-lost`, closes the old WebSocket and opens a fresh one. Require both the errors and the newer ready generations; a reconnect command alone is not evidence.

1. Wait for a ready generation, invoke `startWatch()` and require `true`, then wait for the real first item. Require cursor `0` in attempt 1, `handled: [1]`, and outcome `running`. The Host's fixture-only `pauseAfterFirst` keeps the generator open until cancellation. Invoke `breakCarrier()` once; require `true`, then `gateway/carrier-lost`, unchanged `handled`, and a strictly newer ready generation.
2. Repeat from the last handled cursor with `startWatch()`. Require cursor `1`, `handled: [1, 2]`, and `running`. Invoke `breakCarrier()` once; require the second `gateway/carrier-lost`, unchanged `handled`, and a third strictly newer ready generation.
3. Invoke `startWatch()` again. Require cursor `2`, `handled: [1, 2, 3, 4]`, outcome `complete`, exactly three distinct attempt generations and two requested breaks. The third stream is not paused. The probe derives each request cursor from its actual iterator, not from the Check Session's expectation.

Bound each wait; on failure keep only the fixed stage, generations, cursors and outcomes. Do not retain CLI error text or raw evaluation errors. Do not send an item, inject an error or cancel a logical iterator to simulate physical loss.

## Withdrawal and cleanup

Use `agent-browser` native snapshot/click commands to disable the fixture in Plugins without reloading or disabling Gateway. Wait for `status().registered` to become false, then call `withdrawal()` once and require `{ namespaceAbsent: true, client: true, host: true }`. It checks the missing Client method, retained call rejected locally, and a real unavailable result from the Host through the same native Connection. The fixture removes the probe before issuing these final checks. Null is not a pass.

Save only sanitized statuses in a fresh attempt directory; preserve earlier evidence. Close only the dedicated browser session, then stop and reset the disposable stand. Do not touch the owner's profile or lasting stand.
