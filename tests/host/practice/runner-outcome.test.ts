import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { classifyRunnerEvidence } from '../../../packages/learn/src/host/practice/model/runner-outcome.ts'

const archive = new URL('../../../.scratch/experiments/exercism/', import.meta.url)
const report = (path: string) => readFileSync(new URL(`${path}/results.json`, archive))
const encode = (value: unknown) => Buffer.from(JSON.stringify(value))
const evidence = {
  reportBytes: 1024 * 1024,
  timedOut: false,
  stopped: false,
  oomKilled: false,
  exitCode: 0,
  stdout: 'stdout\n',
  stderr: 'stderr\n',
  outputTruncated: true,
}

test('chooses time, stop and OOM before inspecting even a valid Go report', () => {
  const memory = { ...evidence, rawReport: report('go/memory-limit'), oomKilled: true }
  expect(classifyRunnerEvidence({ ...memory, timedOut: true, stopped: true })).toEqual({
    kind: 'limit',
    limit: 'time',
    stdout: 'stdout\n',
    stderr: 'stderr\n',
    outputTruncated: true,
  })
  expect(classifyRunnerEvidence({ ...memory, stopped: true })).toEqual({ kind: 'stopped' })
  expect(classifyRunnerEvidence(memory)).toEqual({
    kind: 'limit',
    limit: 'memory',
    stdout: 'stdout\n',
    stderr: 'stderr\n',
    outputTruncated: true,
  })
  expect(
    classifyRunnerEvidence({ ...memory, stdout: '', stderr: '', outputTruncated: false }),
  ).toEqual({ kind: 'limit', limit: 'memory', stdout: '', stderr: '', outputTruncated: false })
  expect(classifyRunnerEvidence({ ...memory, reportBytes: 0 })).toMatchObject({
    kind: 'limit',
    limit: 'memory',
  })
})

test('distinguishes missing, oversized and parsed reports independently of exit code', () => {
  const rawReport = report('go/correct')
  for (const exitCode of [0, 9]) {
    const run = { ...evidence, exitCode }
    expect(classifyRunnerEvidence({ ...run, rawReport: null, reportBytes: 0 })).toMatchObject({
      kind: 'failed',
      reason: 'interrupted',
    })
    expect(
      classifyRunnerEvidence({ ...run, rawReport, reportBytes: rawReport.length - 1 }),
    ).toMatchObject({
      kind: 'failed',
      reason: 'report-invalid',
    })
    expect(
      classifyRunnerEvidence({ ...run, rawReport, reportBytes: rawReport.length }),
    ).toMatchObject({
      kind: 'parsed',
      report: { version: 3, status: 'pass', message: null },
    })
  }
})

const valid = { version: 3, status: 'fail', tests: [{ name: 'one', status: 'error' }] }
test.each([
  new Uint8Array([255]),
  Buffer.from('{'),
  report('typescript/exit-one-test'),
  encode(null),
  encode(42),
  encode([]),
  encode({ ...valid, version: 4 }),
  encode({ ...valid, status: 'success' }),
  encode({ ...valid, tests: null }),
  encode({ ...valid, status: 'error' }),
  encode({ ...valid, message: 4 }),
  ...[
    null,
    {},
    { name: 'one' },
    { ...valid.tests[0], task_id: '1' },
    { ...valid.tests[0], task_id: 0.5 },
  ].map((entry) => encode({ ...valid, tests: [entry] })),
])('rejects invalid raw evidence %#', (rawReport) => {
  expect(classifyRunnerEvidence({ ...evidence, rawReport })).toEqual({
    kind: 'failed',
    reason: 'report-invalid',
    detail: 'Invalid report',
  })
})

test('normalises optional raw fields and keeps only validated test data', () => {
  const rawReport = encode({
    ...valid,
    version: 2,
    tests: [
      {
        name: 'one',
        status: 'error',
        test_code: 'test()',
        task_id: 1,
        output: '',
        message: null,
        ignored: [],
      },
    ],
  })
  expect(classifyRunnerEvidence({ ...evidence, rawReport })).toMatchObject({
    kind: 'parsed',
    report: {
      version: 2,
      status: 'fail',
      message: null,
      tests: [
        {
          name: 'one',
          status: 'error',
          testCode: 'test()',
          taskId: 1,
          output: null,
          message: null,
        },
      ],
    },
  })
})

test('accepts the archived empty test list in go/syntax-error without a profile', () => {
  expect(
    classifyRunnerEvidence({ ...evidence, rawReport: report('go/syntax-error') }),
  ).toMatchObject({
    kind: 'parsed',
    report: { version: 3, status: 'error', tests: [] },
  })
})
