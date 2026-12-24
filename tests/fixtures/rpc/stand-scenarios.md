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

Require the byte comparison to pass and the stand to report ready. Use the worker's installed CloakBrowser `playwright-core` 1.64.1 with the provisioned Chromium, `chromiumSandbox: true` and a separate stand-local profile; stop if sandboxed launch fails. Install the route below before the first navigation. Sign in only through the private check-script flow in [`stand-browser.ts`](../../../scripts/stand-browser.ts); keep the launch URL in the script, with tracing and raw capture off. There is no fixture screen.

### Initial navigation and sign-in

Start on the blank page in the fresh sandboxed profile. Register the real `/api/remote.mux` pass-through route and `Debugger.scriptParsed` listener first. Then use the same CDP sequence as `stand-browser.ts`: `Page.navigate` with the privately read launch URL, followed by a separate `Runtime.evaluate` sign-in poll. Do not combine navigation and page-load waiting in `page.goto`.

- **Navigation admission:** Bound the `Page.navigate` reply to 10 seconds. Require no `errorText` or download. Record `admitted`, `cdp-rejected`, `cdp-timeout`, `unexpected-download` or `navigation-error`; only the fixed codes `net::ERR_ABORTED`, `net::ERR_CONNECTION_REFUSED` and `net::ERR_TIMED_OUT` may replace `navigation-error` when the entire error field equals that code.
- **Sign-in redirect readiness:** Poll every 250 ms, for at most 20 seconds including evaluation replies. The browser returns only whether the origin is `http://127.0.0.1:43182`, the query is empty and `document.readyState === 'complete'`. Retry transient evaluation errors within that same deadline. Record `ready`, `redirect-timeout`, `poll-timeout` or `poll-unavailable`. Proceed only after `ready`. Do not record locations, protocol error text or page contents.

After `ready`, read the fixture graph directly with a 10-second bound. Do not dismiss onboarding dialogs or select a workspace first. The installed `dsh-client-modules/src/index.ts` injects `__DSH_BOOT__` into the index, and `src/client/entries.ts` creates the Client entries from that manifest during boot. The fixture's only Client service dependency is `remote`; none of its Host methods uses a workspace. The separate placeholder browser check still exercises the UI.

Assign a stage before each awaited operation. Write a separate `failure` stage and fixed reason (`timeout`, `operation-error`, `unexpected-result`, or a fixed CDP outcome) even if an earlier assertion for that stage passed. Cleanup has its own fixed results. Never serialize exception text.

## Registration and unary results

The fixture's Client exports `inject = ['remote']` to Cordis before `apply` can read `ctx.remote`. `dsh.client.inject` declares package load order instead; it does not grant service access. The inner `ctx.inject(['remote', 'remote.rpc-fixture'], …)` runs only after the one native `$mount` has resolved and the namespace is available. See the installed `@deepseek-ai/cordis/src/reflect.ts` (`locate`, `ReflectService.handler`) and `@deepseek-ai/cordis-plugin-loader/src/config/entry.ts` (`_init`).

Match the executed **fixture section**, not the whole debugger script. In DSH `0.3.0-rc.4`, `dsh-client-modules` serves revisioned `/plugins/` combo scripts, separately from the Vite shell entry. Even a single-resource combo has a separator and a source-map trailer. The installed `dsh/docs/subsystems/client-modules.md` (The wire; The bundle route and index injection) and `dsh-client-modules/src/index.ts` (`prepareSource`, `buildComboScript`, `buildComboSourceMap`) describe this mapping. The first check's whole-script hash comparison could not match this representation; an install-byte match alone does not establish that the fixture was loaded.

1. Enable CDP `Debugger` and observe `scriptParsed` before navigation. From `window.__DSH_BOOT__`, read only the `dsh-learn-rpc-fixture` entry and its application batch descriptor. Require the exact fixture id in the graph and in one batch. Match `scriptParsed.url` to the batch's resolved URL (or the entry's advertised single-resource fallback if that is what loaded), on the disposable origin. Do not select by package-name substring, a Vite path, or a revision alone.
2. Resolve `scriptParsed.sourceMapURL` relative to the matched script URL; read only its same-origin `/plugins/` indexed map, without following redirects. Use the ordered batch entries (or single fallback entry) and section offsets; require the corresponding section to have the identity source `/plugins/dsh-learn-rpc-fixture/client.js` and `sourcesContent` exactly equal to the archive-verified installed `lib/client.js`. The fixture build emits LF-terminated UTF-8 with no debug trailer or authored Client map. Also require `Debugger.getScriptSource` to contain those exact bytes at that section's zero-based offset, followed by the loader's `;\n` separator. A map match without the executed-source match does not pass.
3. Find the `if (scope.get('remote.rpc-fixture') === undefined)` guard inside `observeFixture` in those verified bytes, not its conditional `throw`. Add its zero-based line to the section offset and arm `Debugger.setBreakpointByUrl` for that exact combo URL and location before reloading once. Record separate fixed results for breakpoint resolution, pause, verified frame and capture; do not retry reloads if one fails. On the pause, require the expected breakpoint ID, the top frame in `observeFixture`, and the same verified section in that frame's current script; a script ID from before reload is not proof.

4. Capture only the fixed scenario operations in a private CDP object group (`Debugger.evaluateOnCallFrame`, `returnByValue: false`), closing over `scope`, the mounted `fixtureRemote`, `retainedEcho`, and the native `connection`. Do not put these in `globalThis`, serialize the object or enumerate context properties. Resume, then invoke only the predetermined registration, unary, watch and withdrawal checks using `Runtime.callFunctionOn`; return booleans, handled cursors and fixed outcome labels only. Reject evaluation exceptions. Always resume a paused page and release the object group in cleanup. Confirm `scope.get('remote.rpc-fixture')` and the `echo`, `fail`, and `watch` methods after resuming.

Stop at the first unmet condition. Record only the fixed results for graph entry, advertised script, identity section, byte match, breakpoint resolution, pause, verified callback frame and capture. Distinguish a missing graph entry or callback from a source-match failure. Do not retain graph configuration, script bodies, URLs or raw traffic. Use the captured operations, not a second mount or transport:

| Call | Expected result |
| --- | --- |
| `await fixtureRemote.echo({ text: 'sample' })` | `{ ok: true, value: { text: 'sample' } }` |
| `await fixtureRemote.fail({ text: 'sample' })` | `ok: false`; `error.code === 'rpc-fixture/rejected'`; `error.details` equals `{ text: 'sample' }` |
| `await fixtureRemote.echo({ text: 42 })` (intentional invalid wire data from JavaScript) | `ok: false`; `error.code === 'gateway/input-invalid'`; `error.details.endpoint === 'rpc-fixture/echo'` and `error.details.field === 'request'` |

## Two physical breaks and explicit resume

Install a pass-through WebSocket test route with `page.routeWebSocket` **before** navigation, limited to `/api/remote.mux` on the stand; connect it to the real server with `connectToServer()`. Because `onMessage` disables automatic forwarding in its direction, send each received frame unchanged to the opposite side except for the first two watch gates. Track the current downstream socket and the `streamId` from the outgoing `rpc-fixture/watch` open frame. Deliver its first item, hold every later frame for that ID, and wait until the browser consumer has recorded that item and updated its handled cursor. Then close the physical socket on both sides and discard the held frames. Do not inject a fake item, inject an end frame or dispose the iterator to simulate a break. This gate avoids a race with the fixture's fast finite stream.

In the pinned Gateway (`src/stream-protocol.ts`, `src/client/remote-events.ts`), match `type: 'open'` and `endpoint: '$events'` on each socket, and count readiness only on its matching downstream `type: 'item'` with `value.type === 'ready'`. Count only the three sockets carrying the asserted watch attempts, not sockets opened for debugger discovery or reload. The first check script would also arm the gate for cursor `2`; leave the third attempt ungated, or its terminal frame can never reach the browser.

1. Start `fixtureRemote.watch({ cursor: 0 })` and handle cursor `1`. Break the connection as above. Assert that the first iterator fails with `gateway/carrier-lost`, not normal completion, and that no other cursor was handled in that attempt.
2. Wait for a new physical socket and its normal `$events` readiness frame. Start `fixtureRemote.watch({ cursor: lastHandled })`; verify the outgoing cursor is `1`. Handle `2` and repeat the break. Assert a second `gateway/carrier-lost`, not normal completion.
3. Wait for the next socket and readiness. Start `fixtureRemote.watch({ cursor: lastHandled })`; verify the outgoing cursor is `2`. Forward all frames; expect `3`, then `4`, then normal completion. Assert that the combined handled cursor list is exactly `[1, 2, 3, 4]`, with three distinct carrier connections and two breaks.

Advance `lastHandled` only after handling an item, not when it arrives at the route. Record only the connection ordinals, open cursors, handled cursors and terminal outcomes.

## Withdrawal and cleanup

Disable the fixture via the stand's native Plugins controls without reloading the page or disabling Gateway. Wait until `scope.get('remote.rpc-fixture') === undefined`; unlike the injected property, this lookup does not throw on withdrawal. Then verify `fixtureRemote.echo === undefined` and `await retainedEcho({ text: 'sample' })` returns `ok: false` with `gateway/internal` (method no longer mounted, rejected locally before dispatch).

While still off, use the retained native connection: `await connection.rpc.call('/api', 'rpc-fixture/echo', { args: { request: { text: 'sample' } } })`. This sends the native unary request without the Client namespace; require a Host result with `ok: false` and `gateway/definition-unavailable`, `gateway/service-unavailable` or `gateway/method-unavailable`. A local denial or transport failure is not proof of Host withdrawal.

Record the expected and actual sanitized results in a new attempt directory under `.local/stand/evidence/`; keep the first failure evidence intact. On error record fixed stage/status labels, not browser exception text. Close the owned browser and remove the test route, then stop and reset the disposable stand following the isolation guide. Do not touch the owner's profile or lasting stand.
