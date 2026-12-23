import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseReport, validateInput } from '../src/server/runner.js'

test('accepts only supported languages and bounded source', () => {
  for (const language of ['python', 'go', 'typescript']) assert.equal(validateInput({ language, code: 'x' }), true)
  assert.equal(validateInput({ language: '__proto__', code: 'x' }), false)
  assert.equal(validateInput({ language: 'python', code: 'x'.repeat(70_000) }), false)
})

test('parses Exercism reports and preserves solution error', () => {
  assert.deepEqual(parseReport({ version: 2, status: 'error', message: 'SyntaxError', tests: null }), { status: 'error', message: 'SyntaxError', tests: [] })
  assert.deepEqual(parseReport({ version: 2, status: 'pass', tests: [{ name: 'example', status: 'pass' }] }), {
    status: 'pass', message: '', tests: [{ name: 'example', status: 'pass', message: '', output: '' }],
  })
})

test('rejects malformed reports', () => {
  assert.throws(() => parseReport({ version: 2, status: 'pass' }))
  assert.throws(() => parseReport({ version: 2, status: 'pass', tests: [{ name: 'x', status: 'unknown' }] }))
  assert.throws(() => parseReport({ version: 2, status: 'other', tests: [] }))
})
