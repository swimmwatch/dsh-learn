# Native RPC fixture scenarios

Run this only in the later product check, from the Task worktree. Follow the [disposable stand isolation rules](../../../docs/agents/task-runs.md#disposable-stand). Use only `127.0.0.1:43182`, the stand's `web` profile and a separate sandboxed browser. Do not pass `--with-model`. Never print or retain a launch URL, cookie, credential, or raw browser traffic.

## Build and install

Prepare the service and Web bundle with the same build as the product, in a fresh directory under `.local`:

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
DSH_HOME="$(pwd -P)/.local/stand/dsh-home" dsh plugin --profile web add "$fixture/dsh-learn-rpc-fixture-0.0.0.tgz"
pnpm run stand start --port 43182
```

Verify the installed archive is under the stand home and the stand reports ready. Sign in through the existing private stand sign-in path. Open the Web Client under a debugger; there is no fixture screen.

## Registration and unary results

Set a breakpoint inside the built `observeFixture` callback and reload the stand page. On the first enabled mount, capture `scope.remote` as `remoteService`, `scope.remote['rpc-fixture']` as `fixtureRemote`, and `scope.get('connection')` as `connection` in temporary page debugger variables. Resume execution. The callback running proves native injection activated; check that the namespace exposes `echo`, `fail`, and `watch`. Use these handles for the following checks, not a second mount or transport:

| Call | Expected result |
| --- | --- |
| `await fixtureRemote.echo({ text: 'sample' })` | `{ ok: true, value: { text: 'sample' } }` |
| `await fixtureRemote.fail({ text: 'sample' })` | `ok: false`; `error.code === 'rpc-fixture/rejected'`; `error.details` equals `{ text: 'sample' }` |
| `await fixtureRemote.echo({ text: 42 })` (intentional invalid wire data from JavaScript) | `ok: false`; `error.code === 'gateway/input-invalid'`; `error.details.endpoint === 'rpc-fixture/echo'` and `error.details.field === 'request'` |

## Two physical breaks and explicit resume

Install a pass-through WebSocket test route **before** navigation, limited to `/api/remote.mux` on the stand; connect it to the real server. Track the current downstream socket and the `streamId` from the outgoing `rpc-fixture/watch` open frame. Forward all frames unchanged except for gating that stream's downstream messages in the first two attempts. Deliver its first item, hold every later frame for that ID, and wait until the browser consumer has recorded that item and updated its handled cursor. Then close the physical socket on both sides and discard the held frames. Do not inject a fake item, inject an end frame or dispose the iterator to simulate a break. This gate avoids a race with the fixture's fast finite stream.

1. Start `fixtureRemote.watch({ cursor: 0 })` and handle cursor `1`. Break the connection as above. Assert that the first iterator fails with `gateway/carrier-lost`, not normal completion, and that no other cursor was handled in that attempt.
2. Wait for a new physical socket and its normal `$events` readiness frame. Start `fixtureRemote.watch({ cursor: lastHandled })`; verify the outgoing cursor is `1`. Handle `2` and repeat the break. Assert a second `gateway/carrier-lost`, not normal completion.
3. Wait for the next socket and readiness. Start `fixtureRemote.watch({ cursor: lastHandled })`; verify the outgoing cursor is `2`. Forward all frames; expect `3`, then `4`, then normal completion. Assert that the combined handled cursor list is exactly `[1, 2, 3, 4]`, with three distinct carrier connections and two breaks.

Advance `lastHandled` only after handling an item, not when it arrives at the route. Record only the connection ordinals, open cursors, handled cursors and terminal outcomes.

## Withdrawal and cleanup

Disable the fixture via the stand's native Plugins controls, without closing the browser or disabling Gateway. Wait for the change to apply. Assert `remoteService['rpc-fixture']` is absent and a retained `fixtureRemote.echo` cannot return success. While still off, use the captured native connection to call `await connection.rpc.call('/api', 'rpc-fixture/echo', { args: { request: { text: 'sample' } } })`. It must return `ok: false` with `gateway/service-unavailable`, `gateway/definition-unavailable` or `gateway/method-unavailable`; a Client-local withdrawal alone does not prove the Host result.

Record the expected and actual sanitized results under `.local/stand/evidence/`; keep failure evidence as well. Close the owned browser and remove the test route, then stop and reset the disposable stand following the isolation guide. Do not touch the owner's profile or lasting stand.
