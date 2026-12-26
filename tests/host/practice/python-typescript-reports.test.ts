import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { classifyRunnerEvidence } from '../../../packages/learn/src/host/practice/model/runner-outcome.ts'

const archive = new URL('../../../.scratch/experiments/exercism/', import.meta.url)
const paths = {
  python: { solutionPath: 'probe.py', otherPaths: ['probe_test.py'] },
  typescript: { solutionPath: 'probe.ts', otherPaths: ['probe.test.ts'] },
}
const evidence = {
  reportBytes: 1024 * 1024,
  timedOut: false,
  stopped: false,
  oomKilled: false,
  exitCode: 0,
  stdout: '',
  stderr: '',
  outputTruncated: false,
}

const archivedRun = (profile: 'python' | 'typescript', name: string) => {
  const dir = new URL(`${profile}/${name}/`, archive)
  const path = new URL('results.json', dir)
  const run: unknown = JSON.parse(readFileSync(new URL('run.json', dir), 'utf8'))
  assert(typeof run === 'object' && run !== null)
  assert('image' in run && typeof run.image === 'string')
  assert('containerExitCode' in run && typeof run.containerExitCode === 'number')
  assert('stoppedByTimeLimit' in run && typeof run.stoppedByTimeLimit === 'boolean')
  assert('oomKilled' in run && typeof run.oomKilled === 'boolean')
  return classifyRunnerEvidence(
    {
      ...evidence,
      rawReport: existsSync(path) ? readFileSync(path) : null,
      timedOut: run.stoppedByTimeLimit,
      oomKilled: run.oomKilled,
      exitCode: run.containerExitCode,
    },
    { ...paths[profile], imageDigest: run.image.split('@')[1] ?? '' },
  )
}

test.each([
  ['python', 'correct', 'pppp'],
  ['python', 'deferred-output-wrong', 'ppww'],
  ['python', 'exception-all-tests', 'rrrr'],
  ['python', 'exception-one-test', 'prpp'],
  ['python', 'exit-one-test', 'prpp'],
  ['python', 'hidden-output', 'pppp'],
  ['python', 'hidden-output-wrong', 'wppp'],
  ['python', 'long-output', 'pppp'],
  ['python', 'recursion', 'prpp'],
  ['python', 'shared-state-wrong', 'ppww'],
  ['python', 'solution-assert', 'pwpp'],
  ['python', 'wrong', 'pwpp'],
  ['typescript', 'correct', 'pppp'],
  ['typescript', 'deferred-output', 'pppp'],
  ['typescript', 'deferred-output-wrong', 'wppp'],
  ['typescript', 'exception-all-tests', 'rrrr'],
  ['typescript', 'exception-native', 'prpp'],
  ['typescript', 'exception-one-test', 'prpp'],
  ['typescript', 'hidden-output', 'pppp'],
  ['typescript', 'hidden-output-wrong', 'wppp'],
  ['typescript', 'long-output', 'pppp'],
  ['typescript', 'missing-function', 'rrrr'],
  ['typescript', 'recursion', 'prpp'],
  ['typescript', 'tests-broken', 'rppp'],
  ['typescript', 'wrong', 'pwpp'],
  ['typescript', 'wrong-signature', 'pwww'],
] as const)('reports test outcomes for %s/%s', (profile, name, marks) => {
  const tests = Array.from(marks, (mark) => ({
    status: mark === 'p' ? 'pass' : 'fail',
    failure: mark === 'p' ? null : mark === 'w' ? 'wrong-answer' : 'runtime-error',
  }))
  expect(archivedRun(profile, name)).toMatchObject({
    kind: 'report',
    error: null,
    report: { version: 3, status: marks === 'pppp' ? 'pass' : 'fail', tests },
  })
})

const syntax = `E     File "probe.py", line 1\nE       def describe(number)\nE                           ^\nE   SyntaxError: expected ':'`
const typeError = "error TS2322: Type 'number' is not assignable to type 'string'."
const tsSyntax = "probe.ts(3,1): error TS1005: '}' expected."
test.each([
  ['python', 'import-exception', 3, 'run', 'unknown', null],
  ['python', 'missing-function', 3, 'compile', 'tests', null],
  ['python', 'syntax-error', 3, 'compile', 'solution', syntax],
  ['python', 'tests-broken', 3, 'compile', 'tests', null],
  ['python', 'tests-missing', 3, 'run', 'runner', null],
  ['typescript', 'both-files-error', 1, 'compile', 'solution', `probe.ts(2,3): ${typeError}`],
  ['typescript', 'import-exception', 3, 'run', 'unknown', null],
  ['typescript', 'syntax-error', 1, 'compile', 'solution', tsSyntax],
  ['typescript', 'tests-missing', 1, 'compile', 'runner', null],
  ['typescript', 'type-error', 1, 'compile', 'solution', `probe.ts(2,9): ${typeError}`],
] as const)(
  'attributes the pinned report error for %s/%s',
  (profile, name, version, phase, source, solutionText) => {
    expect(archivedRun(profile, name)).toMatchObject({
      kind: 'report',
      error: { phase, source, solutionText },
      report: { version, status: 'error', tests: [] },
    })
  },
)

test.each([
  ['python', 'hard-exit', { kind: 'failed', reason: 'interrupted' }],
  ['python', 'low-memory', { kind: 'limit', limit: 'memory' }],
  ['python', 'memory-limit', { kind: 'limit', limit: 'memory' }],
  ['python', 'time-limit', { kind: 'limit', limit: 'time' }],
  ['typescript', 'exit-one-test', { kind: 'failed', reason: 'report-invalid' }],
  ['typescript', 'low-memory', { kind: 'limit', limit: 'memory' }],
  ['typescript', 'memory-heap', { kind: 'limit', limit: 'memory' }],
  ['typescript', 'memory-heap-no-option', { kind: 'failed', reason: 'report-invalid' }],
  ['typescript', 'memory-limit', { kind: 'limit', limit: 'memory' }],
  ['typescript', 'time-limit', { kind: 'limit', limit: 'time' }],
] as const)('classifies early exits and limits for %s/%s', (profile, name, expected) => {
  expect(archivedRun(profile, name)).toMatchObject(expected)
})

const tsPin = 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4'
const classifyTypeScript = (raw: unknown, run = evidence, imageDigest = tsPin) =>
  classifyRunnerEvidence(
    { ...run, rawReport: Buffer.from(JSON.stringify(raw)) },
    { ...paths.typescript, imageDigest },
  )

test('preserves bounded precedence and does not finish unknown pins', () => {
  const raw = {
    version: 1,
    status: 'error',
    message: '\u001B[31m/tmp/probe.test.ts(1,1): error TS1234\u001B[0m',
  }
  expect(classifyTypeScript(raw, { ...evidence, outputTruncated: true })).toMatchObject({
    kind: 'report',
    outputTruncated: true,
    error: { phase: 'compile', source: 'tests', solutionText: null },
    report: { message: 'probe.test.ts(1,1): error TS1234' },
  })
  expect(classifyTypeScript(raw, { ...evidence, oomKilled: true })).toMatchObject({
    kind: 'limit',
    limit: 'memory',
  })
  expect(classifyTypeScript(raw, evidence, 'unpinned')).toMatchObject({ kind: 'parsed' })
})

test.each([
  ['tests', ['probe.test.ts(1,1): error TS1234'], null],
  ['solution', ['probe.test.ts(1,1): error TS1234', tsSyntax], tsSyntax],
] as const)(
  'strips the official TypeScript root and attributes %s',
  (source, lines, solutionText) => {
    const raw = {
      version: 1,
      status: 'error',
      message: lines.map((line) => `/opt/test-runner/solution/${line}`).join('\n'),
    }
    expect(classifyTypeScript(raw)).toMatchObject({
      kind: 'report',
      error: { phase: 'compile', source, solutionText },
      report: { message: lines.join('\n') },
    })
  },
)

test('sanitises and caps output on a reported test interruption', () => {
  const raw = {
    version: 3,
    status: 'fail',
    tests: [{ name: '\u0000one', status: 'error', output: `<solution>${'😀'.repeat(501)}` }],
  }
  expect(classifyTypeScript(raw, { ...evidence, stderr: '\u0000/solution/env' })).toMatchObject({
    kind: 'report',
    environmentOutput: 'env',
    outputTruncated: true,
    report: { tests: [{ name: 'one', failure: 'runtime-error', output: '😀'.repeat(500) }] },
  })
})
