// Starts an isolated DSH with the packed plugin on a loopback port and calls its RPC, stream, panel and storage.
// Preparation and command: docs/research/typed-rpc-and-streams.md, "How to repeat".
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import WebSocket from 'ws'

const root = resolve('stand')
const version = '0.3.0-rc.4'
const cli = `${process.env.DSH_INSTALL_DIR}/lib/bin.js`
const node = process.env.DSH_NODE_EXECUTABLE
assert.ok(node, 'Set DSH_NODE_EXECUTABLE to the Node that runs DSH')
assert.equal(JSON.parse(readFileSync(`${process.env.DSH_INSTALL_DIR}/package.json`, 'utf8')).version, version)
const origin = 'http://127.0.0.1:43967'
const port = '43967'
const env = { HOME: `${root}/home`, DSH_HOME: `${root}/dsh`, PATH: process.env.PATH }
const run = resolve(root, `run-${Date.now()}`)
mkdirSync(run, { mode: 0o700 })

function noListener() {
  assert.equal(execFileSync('ss', ['-H', '-ltn', `sport = :${port}`], { encoding: 'utf8' }), '')
}

async function boot(label, checks) {
  noListener()
  let log = '', launch
  const child = spawn(node, [cli, '--profile', 'web', '--no-open', '--host', '127.0.0.1', '--port', port], {
    cwd: `${root}/workspace`, env, stdio: ['ignore', 'pipe', 'pipe'],
  })
  const exited = once(child, 'close')
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8').on('data', text => {
      log += text
      const match = /^dsh web: (http\S+)$/m.exec(log)
      if (match) launch = new URL(match[1])
    })
  }
  try {
    for (let count = 0; count < 150 && !launch && child.exitCode === null; count++) await delay(100)
    assert.ok(launch, 'Owned Host did not reach readiness; inspect redacted log')
    assert.equal(launch.origin, origin)
    console.log(`${label}: owned Host PID ${child.pid}, ${origin}`)
    await checks(launch)
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM')
    const force = setTimeout(() => child.kill('SIGKILL'), 5000)
    try { await exited } finally { clearTimeout(force) }
    const secret = launch?.searchParams.get('token')
    writeFileSync(`${run}/${label}.log`, secret ? log.replaceAll(secret, '[REDACTED]') : log, { flag: 'wx', mode: 0o600 })
    assert.throws(() => process.kill(child.pid, 0), { code: 'ESRCH' })
    noListener()
    console.log(`${label}: PID gone; no listener on ${port}`)
  }
}

async function authenticate(launch) {
  const token = launch.searchParams.get('token')
  assert.ok(token, 'No launch token in isolated Host URL')
  const url = new URL('/connect', origin)
  url.searchParams.set('token', token)
  url.searchParams.set('interactions', 'none')
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(3000) })
  assert.equal(res.status, 302)
  const cookie = res.headers.getSetCookie().map(s => s.split(';')[0]).join('; ')
  assert.ok(cookie)
  const mux = new URL(res.headers.get('location'), origin)
  assert.equal(mux.host, launch.host)
  assert.equal(mux.pathname, '/api/remote.mux')
  console.log('GET /connect: 302; isolated API Cookie acquired (not logged)')
  mux.protocol = 'ws:'
  return { cookie, mux }
}

async function record(request, cookie) {
  const headers = { 'content-type': 'application/json' }
  if (cookie) headers.cookie = cookie
  const method = 'learn-spike/record'
  const res = await fetch(`${origin}/api/learn-spike/record`, {
    method: 'POST', headers, body: JSON.stringify({ type: 'client-request', rpcId: 'spike-record', method, payload: { args: { request } } }), signal: AbortSignal.timeout(3000),
  })
  const text = await res.text()
  let payload
  try { payload = JSON.parse(text) } catch { payload = text }
  console.log(`record HTTP ${res.status}: ${JSON.stringify(payload)}`)
  return { status: res.status, payload: payload?.result ?? payload }
}

async function stream({ cookie, mux }, after, take) {
  const socket = new WebSocket(mux, { headers: { Cookie: cookie }, origin, handshakeTimeout: 3000 })
  const closed = once(socket, 'close')
  // Keep the rejection handled until the connection reaches its cleanup path.
  void closed.catch(() => {})
  const timer = setTimeout(() => socket.terminate(), 3000)
  const items = []
  let ended = false
  try {
    await once(socket, 'open')
    socket.send(JSON.stringify({ type: 'open', streamId: 'spike', endpoint: 'learn-spike/events', payload: { args: { request: { after } } } }))
    socket.on('message', raw => {
      const frame = JSON.parse(raw.toString())
      if (frame.type === 'item') {
        items.push(frame.value.sequence)
        if (take !== undefined && items.length === take) socket.terminate()
      } else {
        ended = frame.type === 'end'
        socket.close()
      }
    })
    await closed
    assert.equal(ended, take === undefined)
    console.log(`stream after=${after}: ${JSON.stringify(items)}; ${ended ? 'end frame' : 'physical socket disconnected'}`)
    return items
  } finally {
    clearTimeout(timer)
    socket.terminate()
    await closed.catch(() => {})
  }
}

async function panelOverHttp({ cookie }) {
  const load = createRequire(cli).resolve
  const sdk = name => import(pathToFileURL(load(`@deepseek-ai/${name}`)).href)
  const { Context } = await sdk('cordis')
  const { installConnection } = await sdk('dsh-client-connection/client')
  const registry = await sdk('dsh-typert-registry/client')
  const gateway = await sdk('dsh-api-gateway/client')
  let tab, result, socket
  const ctx = new Context()
  ctx.provide('betterSidebar', { registerTab: descriptor => { tab = descriptor; return () => { tab = undefined } } })
  ctx.provide('locale', { register: () => () => {}, bind: () => key => key, subscribe: () => () => {}, getSnapshot: () => 0 })
  const connection = ctx.plugin(scope => installConnection(scope, { interactions: 'none', transport: {
    streamBaseUrl: origin,
    fetch: (input, init) => fetch(new URL(input, origin), { ...init, headers: { ...init.headers, Cookie: cookie } }),
    createWebSocket: url => (socket = new WebSocket(url, { headers: { Cookie: cookie }, origin })),
  } }))
  const registryFiber = ctx.plugin(registry)
  const gatewayFiber = ctx.plugin(gateway)
  const jsx = (type, props) => ({ type, props })
  const modules = {
    react: { useSyncExternalStore: () => 0, useState: () => ['', value => { result = value }] },
    'react/jsx-runtime': { jsx, jsxs: jsx },
  }
  let client
  const window = { __ModuleLoader__: { load: ({ id, factory }) => {
    assert.equal(id, 'dsh-learn')
    client = factory(name => { assert.ok(name in modules, name); return modules[name] })
  } } }
  try {
    const installed = `${root}/dsh/profiles/web/node_modules/dsh-learn/lib/client.js`
    const bundle = readFileSync(installed, 'utf8')
    assert.equal(bundle, readFileSync('packages/learn/lib/client.js', 'utf8'))
    runInNewContext(bundle, { window, console, AbortController, setTimeout, clearTimeout }, { filename: 'packed-client.js' })
    const panelFiber = ctx.plugin(client)
    try {
      for (let count = 0; count < 60 && !tab; count++) await delay(50)
      assert.equal(tab?.id, 'dsh-learn:panel')
      tab.component().props.children.find(child => child.type === 'button').props.onClick()
      for (let count = 0; count < 60 && !result; count++) await delay(50)
      assert.equal(typeof result, 'string', 'Panel did not report a result')
      assert.deepEqual(JSON.parse(result), {
        saved: { ok: true, value: { key: 'panel', value: 'sample' } },
        error: { code: 'learn-spike/not-found', details: { key: 'absent' } }, events: [1, 2, 3, 4],
      })
      console.log(`Installed browser artifact + native Node Client SDK with UI adapter stubs: ${result}`)
    } finally { await panelFiber.dispose() }
  } finally {
    await gatewayFiber.dispose()
    socket?.terminate()
    await registryFiber.dispose()
    await connection.dispose()
  }
}

const row = { key: 'proof', value: `persisted-${Date.now()}` }
await boot('write', async (launch) => {
  assert.equal((await record(row)).status, 401)
  const client = await authenticate(launch)
  const write = await record(row, client.cookie)
  assert.equal(write.status, 200)
  assert.deepEqual(write.payload, { ok: true, value: row })
  const missing = await record({ key: 'absent' }, client.cookie)
  assert.equal(missing.payload.error.code, 'learn-spike/not-found')
  assert.deepEqual(missing.payload.error.details, { key: 'absent' })
  const invalid = await record({ key: 42 }, client.cookie)
  assert.equal(invalid.payload.error.code, 'gateway/input-invalid')
  const items = await stream(client, 0, 2)
  assert.deepEqual(items, [1, 2])
  assert.deepEqual(await stream(await authenticate(launch), items.at(-1)), [3, 4])
})
await boot('read', async (launch) => {
  const client = await authenticate(launch)
  const result = await record({ key: row.key }, client.cookie)
  assert.deepEqual(result, { status: 200, payload: { ok: true, value: row } })
  await panelOverHttp(client)
})
const path = `${root}/dsh/learn-spike.sqlite`
const db = new DatabaseSync(path, { readOnly: true })
try {
  const record = db.prepare('SELECT value FROM u_learn_spike_records WHERE key = ?').get(row.key)
  assert.deepEqual(JSON.parse(record.value), row)
  console.log(`SQLite: ${path}, mode ${(statSync(path).mode & 0o777).toString(8)}, u_learn_spike_records ${record.value}`)
} finally {
  db.close()
}
