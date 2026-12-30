import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, test } from 'vitest'

import { isNamespaceInit } from '../../scripts/stand/disposable-namespace.ts'
import { SAMPLE_RUN_FLAG, SAMPLE_VARIANT_ENV, standLayout } from '../../scripts/stand/layout.ts'
import { launcherStopOwner, readStopFrame } from '../../scripts/stand/serve.ts'

const temp = mkdtempSync(join(tmpdir(), 'dsh-learn-serve-test-'))
afterAll(() => {
  rmSync(temp, { recursive: true, force: true })
})
// The stands run on Linux; on Windows serve starts dsh through a shell, which a node.exe path breaks.
const unix = { skip: process.platform === 'win32' }

const serve = fileURLToPath(new URL('../../scripts/stand/serve.ts', import.meta.url))
// Print the startup line and only the environment fields used by these assertions.
const fakeDsh = join(temp, 'fake-dsh.mjs')
writeFileSync(
  fakeDsh,
  [
    `console.log('booting')`,
    `console.log('dsh web: http://127.0.0.1:43181/?token=fake-login-token')`,
    `console.log('home ' + process.env.DSH_HOME + ' key ' + (process.env.OPENAI_API_KEY ?? 'absent'))`,
    `const { DSH_LEARN_SAMPLE_RUN: sampleRun, DSH_LEARN_SAMPLE_VARIANT: variant } = process.env`,
    `console.log('sample ' + (sampleRun ?? 'absent') + ' variant ' + (variant ?? 'absent'))`,
    `process.exit(Number(process.argv[2] ?? 0))`,
  ].join('\n'),
)

function runServe(root: string, code: number, fixture?: { run?: string; variant: string }) {
  const layout = standLayout(root)
  const sampleArgs = fixture?.run === undefined ? [] : [SAMPLE_RUN_FLAG, fixture.run]
  const result = spawnSync(
    process.execPath,
    [serve, root, ...sampleArgs, '--', process.execPath, fakeDsh, String(code)],
    {
      encoding: 'utf8',
      env: { OPENAI_API_KEY: 'fake-owner-key', [SAMPLE_VARIANT_ENV]: fixture?.variant },
    },
  )
  const log = readFileSync(readFileSync(join(layout.run, 'current-log'), 'utf8').trim(), 'utf8')
  return { layout, result, log }
}

test('serve keeps the login URL in run/launch-url and blanks it in the log', unix, () => {
  const { layout, result, log } = runServe(join(temp, 'stand'), 0)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(
    readFileSync(join(layout.run, 'launch-url'), 'utf8'),
    'http://127.0.0.1:43181/?token=fake-login-token\n',
  )
  assert.ok(!log.includes('fake-login-token'))
  assert.match(log, /^dsh web: http:\/\/127\.0\.0\.1:43181\/\?token=\*{16}$/m)
  assert.equal(readdirSync(layout.logs).length, 1)
  if (process.platform !== 'win32') {
    assert.equal(statSync(join(layout.run, 'launch-url')).mode & 0o777, 0o600)
  }
})

test('serve gives dsh the stand environment, not the inherited one', unix, () => {
  const variant = 'russian-reading'
  const { layout, log, result } = runServe(join(temp, 'stand-env'), 0, {
    run: 'owned-fixture-run',
    variant,
  })
  assert.equal(result.status, 0, result.stderr)
  assert.ok(log.includes(`home ${layout.home} key absent`), log)
  assert.match(log, /^sample owned-fixture-run variant russian-reading$/m)

  const inactive = runServe(join(temp, 'stand-env-inactive'), 0, { variant })
  assert.equal(inactive.result.status, 0, inactive.result.stderr)
  assert.match(inactive.log, /^sample absent variant absent$/m)
})

test('serve exits with the exit code of dsh', unix, () => {
  assert.equal(runServe(join(temp, 'stand-exit'), 3).result.status, 3)
})

const currentRun = '580d7196-dd2d-4ed8-9887-2cc918e88ac6'
const otherRun = '0239323c-385d-42b9-9f4f-878212f317bd'

test('namespace proof requires the exact owner and caller-visible PID mapped to nested init', () => {
  const owned = 'Uid:\t1201\t1201\t1201\t1201\n'
  assert.equal(isNamespaceInit(`${owned}NSpid:\t51234\t1\n`, 51234, 1201), true)
  assert.equal(isNamespaceInit(`${owned}NSpid:\t51234\n`, 51234, 1201), false)
  assert.equal(isNamespaceInit(`${owned}NSpid:\t51234\t2\n`, 51234, 1201), false)
  assert.equal(isNamespaceInit(`${owned}NSpid:\t51235\t1\n`, 51234, 1201), false)
  assert.equal(isNamespaceInit(`${owned}NSpid:\t51234\t1\n`, 51234, 1202), false)
})

test('only the live launcher accepts its own stop request and acknowledges child close', async () => {
  const receipts: string[] = []
  const owner = launcherStopOwner(currentRun, () => receipts.push('own group only'))
  assert.equal(await owner.request(otherRun), undefined)
  assert.equal(await owner.request(undefined), undefined)
  assert.equal(receipts.length, 0)
  const reply = owner.request(currentRun).then((value) => {
    receipts.push('acknowledged')
    return value
  })
  assert.equal(await owner.request(currentRun), undefined)
  assert.deepEqual(receipts, ['own group only'])
  owner.childClosed()
  assert.equal(await reply, '580d7196-dd2d-4ed8-9887-2cc918e88ac6')
  assert.equal(await owner.request(currentRun), undefined)
  assert.deepEqual(receipts, ['own group only', 'acknowledged'])
})

test('a command received after natural child close has no effect even for the same run', async () => {
  const owner = launcherStopOwner(currentRun, () => assert.fail('closed launcher cannot stop'))
  owner.childClosed()
  assert.equal(await owner.request(currentRun), undefined)
})

test('the local stop connection accepts only a complete bounded frame', async () => {
  const complete = new Socket()
  const truncated = new Socket()
  const overlong = new Socket()
  try {
    const fullReply = readStopFrame(complete, 36)
    complete.emit('data', '580d7196-dd2d-4ed8-')
    complete.emit('data', '9887-2cc918e88ac6')
    complete.emit('end')
    assert.equal(await fullReply, '580d7196-dd2d-4ed8-9887-2cc918e88ac6')

    const shortReply = readStopFrame(truncated, 36)
    truncated.emit('data', '580d7196-dd2d-4ed8-')
    truncated.emit('end')
    assert.equal(await shortReply, undefined)

    const longReply = readStopFrame(overlong, 36)
    overlong.emit('data', '580d7196-dd2d-4ed8-9887-2cc918e88ac6\n')
    assert.equal(await longReply, undefined)
  } finally {
    complete.destroy()
    truncated.destroy()
    overlong.destroy()
  }
})
