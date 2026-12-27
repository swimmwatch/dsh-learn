import { test } from 'node:test'
import assert from 'node:assert/strict'
import { languages } from '../src/languages.js'
import { parseReport, validateInput } from '../src/server/runner.js'

test('preserves the selector order, first-option default, labels and solution filenames', () => {
  assert.deepEqual(Object.entries(languages), [
    ['python', { label: 'Python', filename: 'two_fer.py' }],
    ['go', { label: 'Go', filename: 'two_fer.go' }],
    ['typescript', { label: 'TypeScript', filename: 'two-fer.ts' }],
  ])
})

test('accepts the exact demo request language IDs and refuses unknown IDs', () => {
  assert.equal(validateInput({ language: 'python', code: 'pass' }), true)
  assert.equal(validateInput({ language: 'go', code: 'package twofer' }), true)
  assert.equal(validateInput({ language: 'typescript', code: 'export {}' }), true)
  assert.equal(validateInput({ language: 'javascript', code: 'x' }), false)
  assert.equal(validateInput({ language: 'Python', code: 'x' }), false)
  assert.equal(validateInput({ language: '__proto__', code: 'x' }), false)
  assert.equal(validateInput({ language: 'constructor', code: 'x' }), false)
  assert.equal(validateInput({ code: 'x' }), false)
})

test('requires a string source within the existing UTF-8 byte limit', () => {
  assert.equal(validateInput({ language: 'python', code: '' }), true)
  assert.equal(validateInput({ language: 'python', code: 'é'.repeat(32_768) }), true)
  assert.equal(validateInput({ language: 'python', code: 'é'.repeat(32_769) }), false)
  assert.equal(validateInput({ language: 'python', code: 'x'.repeat(70_000) }), false)
  assert.equal(validateInput({ language: 'python', code: 123 }), false)
  assert.equal(validateInput({ language: 'python' }), false)
  assert.equal(validateInput([]), false)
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
