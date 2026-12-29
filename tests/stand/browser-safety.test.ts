import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import {
  assertLocalBrowserEnvironment,
  browserErrorDetail,
  prepareDsl83Observation,
  redactBrowserDetail,
  redactStandEvidence,
} from '../../scripts/stand/browser-safety.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const observationCheckout = resolve('/example', 'checkout')
const observationRoot = join(observationCheckout, '.local', 'stand')
const observationOrigin = 'http://127.0.0.1:43184'

function procStat(pid: number, parent: number, birth: number) {
  // Use starttime at its Linux stat field position, including a tricky comm field.
  const intervening = Array<string>(15).fill('0').join(' ')
  return `${String(pid)} (example ) task) S ${String(parent)} 120 120 ${intervening} ${String(birth)} 0`
}

/**
 * Model one matched launcher and child listener so each refusal case can replace only the fact
 * it challenges, without consulting the test host or letting it choose a test outcome.
 * @param launcher - The synthetic launcher path, overridden by the mismatched-launcher case.
 * @returns Synthetic evidence for the owned-stand navigation decision.
 */
function observationFixture(launcher = join(observationCheckout, 'scripts', 'stand', 'serve.ts')) {
  return {
    uid: 1000,
    readState: () => '{"pid":120,"port":43184,"other":"fixture-only"}',
    readProcess: (pid: number) => ({
      stat: pid === 120 ? procStat(120, 1, 200) : procStat(121, 120, 211),
      status: `Uid:\t1000\t1000\t1000\t1000\nPPid:\t${pid === 120 ? '1' : '120'}\n`,
      cwd: join(observationRoot, 'workspace'),
    }),
    readLauncherArgs: () =>
      [
        resolve('/example', 'node'),
        launcher,
        observationRoot,
        '--',
        'dsh',
        '--profile',
        'web',
        '--no-open',
        '--host',
        '127.0.0.1',
        '--port',
        '43184',
        '',
      ].join('\0'),
    readListener: () =>
      'LISTEN 0 511 127.0.0.1:43184 0.0.0.0:* users:(("node",pid=121,fd=29)) uid:1000 ino:3456 sk:61',
    readSocket: () => 'socket:[3456]',
  }
}

// Failure changes the browser preflight, not the kernel or the stand launcher.
test('allows only the fixed signed navigation after proving the matching listener', () => {
  const verifyNavigation = prepareDsl83Observation(observationRoot, observationFixture())
  assert.doesNotThrow(() => {
    verifyNavigation(new URL(`${observationOrigin}/?sample=fixture`))
  })
  assert.throws(
    () => {
      verifyNavigation(new URL('http://127.0.0.1:43180/?sample=fixture'))
    },
    { message: 'Launch file origin is not allowed for DSL-83 observation' },
  )
})

const bindingError = { message: 'Cannot prove the owned DSL-83 observation listener' }

test.each<[string, Partial<ReturnType<typeof observationFixture>>]>([
  ['a state for another port', { readState: () => '{"pid":120,"port":43180}' }],
  ['a nonnumeric state PID', { readState: () => '{"pid":"120","port":43184}' }],
  [
    'an unreadable PID',
    {
      readProcess: () => {
        throw new Error('private fixture detail')
      },
    },
  ],
  ['an unowned UID', { uid: 1001 }],
  ['no listener', { readListener: () => '' }],
  [
    'a wildcard listener',
    { readListener: () => observationFixture().readListener().replace('127.0.0.1', '0.0.0.0') },
  ],
  [
    'two listeners',
    {
      readListener: () =>
        `${observationFixture().readListener()}\n${observationFixture().readListener()}`,
    },
  ],
  [
    'an unreadable listener socket',
    {
      readSocket: () => {
        throw new Error('private fixture detail')
      },
    },
  ],
  ['an unrelated listener socket', { readSocket: () => 'socket:[5678]' }],
  [
    'an unrelated launcher script',
    {
      readLauncherArgs: observationFixture(resolve('/other', 'scripts', 'stand', 'serve.ts'))
        .readLauncherArgs,
    },
  ],
  [
    'an unrelated workspace',
    {
      readProcess: (pid) => ({
        ...observationFixture().readProcess(pid),
        cwd: resolve('/other', 'workspace'),
      }),
    },
  ],
  [
    'a listener with a different parent',
    {
      readProcess: (pid) => {
        const child = observationFixture().readProcess(pid)
        return pid === 120
          ? child
          : { ...child, status: child.status.replace('PPid:\t120', 'PPid:\t119') }
      },
    },
  ],
])('refuses %s before the caller can read the launch file', (_case, evidence) => {
  assert.throws(() => {
    prepareDsl83Observation(observationRoot, { ...observationFixture(), ...evidence })
  }, bindingError)
})

test('refuses a replacement with the same PID and socket after preflight', () => {
  const evidence = observationFixture()
  const checkNavigation = prepareDsl83Observation(observationRoot, evidence)
  const readProcess = evidence.readProcess
  evidence.readProcess = (pid) => {
    const snapshot = readProcess(pid)
    return pid === 120 ? snapshot : { ...snapshot, stat: procStat(121, 120, 212) }
  }
  assert.throws(() => {
    checkNavigation(new URL(observationOrigin))
  }, bindingError)
})

test.each(['PW_TEST_CONNECT_WS_ENDPOINT', 'PW_TEST_REPORTER'])(
  '%s is rejected by both entry points before any browser operation',
  (key) => {
    for (const args of [['scripts/stand-browser.ts', '--invalid'], ['playwright.config.ts']]) {
      const result = spawnSync(process.execPath, args, {
        cwd: root,
        env: { ...process.env, [key]: 'fixture-value-not-for-output' },
        encoding: 'utf8',
      })
      assert.equal(result.status, 1)
      assert.match(result.stderr, /External Playwright controls are not allowed/)
      assert.doesNotMatch(result.stdout + result.stderr, /fixture-value-not-for-output/)
    }
  },
)

test('rejects case variants and preserves normal worker environment', () => {
  assert.throws(() => {
    assertLocalBrowserEnvironment({ pw_test_connect_headers: '' })
  })
  assert.doesNotThrow(() => {
    assertLocalBrowserEnvironment({ TEST_WORKER_INDEX: '1' })
  })
})

test('login errors retain the useful summary and stack but not raw call logs or URLs', () => {
  const error = new Error(
    'page.goto: net::ERR_ABORTED at http://127.0.0.1:43182/?value=fake\nCall log:',
  )
  error.stack = `${error.message}\n  - navigating to a private fixture\n    at signIn (/local/stand.spec.ts:31:5)`
  assert.equal(
    browserErrorDetail(error, []),
    'Error: page.goto: net::ERR_ABORTED at [url]\n    at signIn (/local/stand.spec.ts:31:5)',
  )
})

test('console detail drops sensitive values and keeps surrounding messages', () => {
  const detail =
    'Response refused\nAuthorization: Bearer sample\nValue login%20value\nThe operation failed'
  assert.equal(
    redactBrowserDetail(detail, ['login value']),
    'Response refused\n[credential]\nValue [private]\nThe operation failed',
  )
})

// Failure changes scripts/stand/browser-safety.ts, not the command transport.
test('preserves diagnostics after the browser summary limit in owned CLI evidence', () => {
  const normal = 'fixture command is waiting\n'.repeat(60)
  const detail = `${normal}failed at http://127.0.0.1:1234/?private=fixture\nmarker=fixture%20secret\n`
  assert.equal(
    redactStandEvidence(detail, ['fixture secret']),
    `${normal}failed at [url]\nmarker=[private]\n`,
  )
})
