import { expect, test, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

test('keeps check admission closed after exit when exact ownership cannot be confirmed', async () => {
  const request = {
    language: 'python',
    runId: 'run-1',
    exerciseSlug: 'exercise',
    solutionPath: 'solution.py',
    files: [{ path: 'solution.py', contentBase64: 'cGFzcwo=' }],
  } as const
  const driver = {
    create: vi.fn(() => Promise.resolve('check-1')),
    startCheck: (_container, started, io) => {
      started()
      io.exited()
      return Promise.resolve({ oomKilled: false, exitCode: 0 })
    },
    inspect: () =>
      Promise.resolve({
        kind: 'container',
        id: 'check-1',
        runId: 'run-1',
        installationId: 'foreign-installation',
      }),
    stop: vi.fn(() => Promise.resolve()),
    remove: vi.fn(() => Promise.resolve()),
  } satisfies DockerReportDriver
  const runner = checkRunner(driver, 'current-installation')

  expect((await runner.run(request)).failures).toEqual([])
  expect(await runner.run({ ...request, runId: 'run-2' })).toEqual({
    outcome: { kind: 'busy' },
    failures: [],
  })
  expect(driver.create).toHaveBeenCalledOnce()
  expect(driver.stop).not.toHaveBeenCalled()
  expect(driver.remove).not.toHaveBeenCalled()
})
