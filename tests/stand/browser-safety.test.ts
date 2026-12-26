import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import {
  assertLocalBrowserEnvironment,
  browserErrorDetail,
  redactBrowserDetail,
  redactStandEvidence,
} from '../../scripts/stand/browser-safety.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))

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
