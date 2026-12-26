import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { classifyRunnerEvidence } from '../../../packages/learn/src/host/practice/model/runner-outcome.ts'

const archive = new URL('../../../.scratch/experiments/exercism/go/', import.meta.url)
const paths = { solutionPath: 'probe.go', otherPaths: ['probe_test.go'] }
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

const archivedRun = (name: string) => {
  const dir = new URL(`${name}/`, archive)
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
    { ...paths, imageDigest: run.image.split('@')[1] ?? '' },
  )
}

const wrongType = 'cannot use number (variable of type int) as string value'
test.each([
  ['both-files-error', 'compile', 'solution', `./probe.go:4:9: ${wrongType} in return statement`],
  ['correct-module-index', 'run', 'unknown', null],
  ['missing-function', 'compile', 'tests', null],
  [
    'package-init-panic',
    'run',
    'solution',
    'panic: runtime error: slice bounds out of range [3:0]\nprobe.go:3 +0x9',
  ],
  ['syntax-error', 'compile', 'solution', './probe.go:4:14: newline in string'],
  ['tests-broken', 'compile', 'tests', null],
  ['tests-missing', 'run', 'runner', null],
  ['type-error', 'compile', 'solution', `./probe.go:4:20: ${wrongType} in variable declaration`],
  ['wrong-signature', 'compile', 'tests', null],
] as const)('attributes the pinned Go report error for %s', (name, phase, source, solutionText) => {
  expect(archivedRun(name)).toMatchObject({
    kind: 'report',
    error: { phase, source, solutionText },
    report: { version: 3, status: 'error', tests: [] },
  })
})

const testOutcomes = {
  p: { status: 'pass', failure: null },
  w: { status: 'fail', failure: 'wrong-answer' },
  r: { status: 'fail', failure: 'runtime-error' },
  e: { status: 'error', failure: 'runtime-error' },
}
test.each([
  ['correct', 'pppp'],
  ['correct-empty-cache', 'pppp'],
  ['deferred-output', 'pppp'],
  ['deferred-output-wrong', 'ppww'],
  ['exception-all-tests', 'r'],
  ['exception-all-tests-2', 'r'],
  ['exception-last-test', 'pppr'],
  ['exception-one-test', 'pr'],
  ['exception-one-test-2', 'pr'],
  ['exception-one-test-3', 'pr'],
  ['exception-one-test-empty-cache', 'pr'],
  ['exception-one-test-taskids', 'pr'],
  ['exit-one-test', 'pe'],
  ['exit-zero', 'pr'],
  ['hidden-output', 'pppp'],
  ['hidden-output-wrong', 'wppp'],
  ['long-output', 'pppp'],
  ['stderr-output-wrong', 'wppp'],
  ['wrong', 'pwpp'],
] as const)('reports only executed tests from the Go archive case %s', (name, marks) => {
  const tests = Array.from(marks, (mark) => {
    assert(mark === 'p' || mark === 'w' || mark === 'r' || mark === 'e')
    return testOutcomes[mark]
  })
  expect(archivedRun(name)).toMatchObject({
    kind: 'report',
    error: null,
    report: { version: 3, status: marks === 'pppp' ? 'pass' : 'fail', tests },
  })
})

test.each([
  ['low-memory', 'memory'],
  ['low-memory-empty-cache', 'memory'],
  ['memory-limit', 'memory'],
  ['recursion', 'memory'],
  ['time-limit', 'time'],
] as const)('takes the confirmed limit before the Go report for %s', (name, limit) => {
  expect(archivedRun(name)).toEqual({
    kind: 'limit',
    limit,
    stdout: '',
    stderr: '',
    outputTruncated: false,
  })
})

test('preserves the executed test identities and task IDs after panic', () => {
  expect(archivedRun('exception-one-test-taskids')).toMatchObject({
    kind: 'report',
    report: {
      tests: [
        { name: 'TestDescribe/ open zero', taskId: 1 },
        { name: 'TestDescribeHidden/ hidden negative', taskId: 2 },
      ],
    },
  })
})

test('separates recorded Go diagnostics and output and bounds the captured output', () => {
  expect(archivedRun('hidden-output-wrong')).toMatchObject({
    kind: 'report',
    report: {
      tests: [
        { message: 'probe_test.go:13: Describe(0) = "nil", want "zero"', output: 'INPUT 0' },
        { message: null, output: 'INPUT -7' },
        { message: null, output: 'INPUT 1000001' },
        { message: null, output: 'INPUT 5' },
      ],
    },
  })
  const run = archivedRun('long-output')
  assert(run.kind === 'report')
  expect(run.outputTruncated).toBe(true)
  expect(run.report.tests.map(({ output }) => output)).toEqual(Array(4).fill('x'.repeat(500)))
})

const goPin = 'sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565'
const classifyGo = (raw: unknown, exitCode = 0) =>
  classifyRunnerEvidence(
    { ...evidence, exitCode, rawReport: raw === null ? null : Buffer.from(JSON.stringify(raw)) },
    { ...paths, imageDigest: goPin },
  )

test('uses the pinned report, not the process exit code, and cleans container paths and controls', () => {
  expect(classifyGo(null, 3)).toMatchObject({ kind: 'failed', reason: 'interrupted' })
  const message = '\u001B[31m/tmp/probe_test.go:7:12: undefined: Describe\u001B[0m\n[build failed]'
  expect(classifyGo({ version: 3, status: 'error', message }, 3)).toMatchObject({
    kind: 'report',
    error: { phase: 'compile', source: 'tests', solutionText: null },
    report: { message: 'probe_test.go:7:12: undefined: Describe\n[build failed]' },
  })
})

test('keeps multiline Go diagnostics with the panic line rather than in output', () => {
  const message = [
    '=== RUN   TestDescribe',
    '    /solution/probe_test.go:7: mismatch',
    '',
    '        second line',
    'printed \u001B[31m/tmp/example\u001B[0m',
    '--- FAIL: TestDescribe (0.00s)',
    'panic: example',
  ].join('\n')
  expect(
    classifyGo({ version: 3, status: 'fail', tests: [{ name: 'one', status: 'fail', message }] }),
  ).toMatchObject({
    kind: 'report',
    report: {
      tests: [
        {
          failure: 'runtime-error',
          message: 'probe_test.go:7: mismatch\nsecond line\npanic: example',
          output: 'printed example',
        },
      ],
    },
  })
})
