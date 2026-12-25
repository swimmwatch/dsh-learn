import { expect, test, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const request = {
  language: 'python',
  runId: 'run-1',
  exerciseSlug: 'exercise',
  solutionPath: 'solution.py',
  files: [{ path: 'solution.py', contentBase64: 'cGFzcwo=' }],
} as const
const owned = {
  kind: 'container',
  id: 'check-1',
  runId: 'run-1',
  installationId: 'current',
} as const
const exited = { oomKilled: false, exitCode: 0 }
const next = { ...request, runId: 'run-2' }
const busy = { outcome: { kind: 'busy' }, failures: [] }

function fixture() {
  const driver = {
    create: vi.fn(() => Promise.resolve('check-1')),
    startCheck: vi.fn<DockerReportDriver['startCheck']>((_container, started, io) => {
      started()
      io.exited()
      return Promise.resolve(exited)
    }),
    inspect: vi.fn<DockerReportDriver['inspect']>(() => Promise.resolve(owned)),
    stop: vi.fn<DockerReportDriver['stop']>(() => Promise.resolve()),
    remove: vi.fn(() => Promise.resolve()),
  } satisfies DockerReportDriver
  return { driver, runner: checkRunner(driver, 'current') }
}

test('keeps check admission closed after exit when exact ownership cannot be confirmed', async () => {
  const { driver, runner } = fixture()
  driver.inspect.mockResolvedValueOnce({ ...owned, installationId: 'foreign' })
  const check = runner.run(request)
  const action = vi.fn(() => Promise.resolve())
  const removal = runner.withInactive(action)
  expect((await check).failures).toEqual([])
  expect(await removal).toBe(false)
  expect(await runner.withInactive(action)).toBe(false)
  expect(action).not.toHaveBeenCalled()
  expect(await runner.run(next)).toEqual(busy)
  expect(driver.create).toHaveBeenCalledOnce()
  expect(driver.stop).not.toHaveBeenCalled()
  expect(driver.remove).not.toHaveBeenCalled()
})

test('waits for owned termination and fences new checks through the removal scope', async () => {
  const { driver, runner } = fixture()
  const attached = Promise.withResolvers<undefined>()
  const detached = Promise.withResolvers<undefined>()
  const terminating = Promise.withResolvers<undefined>()
  const terminated = Promise.withResolvers<undefined>()
  const removing = Promise.withResolvers<undefined>()
  const removed = Promise.withResolvers<undefined>()
  driver.startCheck.mockImplementationOnce(async (_container, started, io) => {
    started()
    attached.resolve(undefined)
    await detached.promise
    io.exited()
    return exited
  })
  driver.stop.mockImplementationOnce(async () => {
    terminating.resolve(undefined)
    await terminated.promise
  })
  const check = runner.run(request)
  await attached.promise
  const action = vi.fn(async () => {
    removing.resolve(undefined)
    await removed.promise
  })
  const removal = runner.withInactive(action)
  expect(await runner.run(next)).toEqual(busy)
  detached.resolve(undefined)
  await terminating.promise
  expect(action).not.toHaveBeenCalled()
  terminated.resolve(undefined)
  await check
  await removing.promise
  expect(await runner.run(next)).toEqual(busy)
  expect(await runner.withInactive(action)).toBe(false)
  await runner.runProof('python', 'proof')
  expect(driver.create).toHaveBeenCalledOnce()
  removed.resolve(undefined)
  expect(await removal).toBe(true)
  driver.inspect.mockResolvedValueOnce({ ...owned, runId: next.runId })
  expect((await runner.run(next)).outcome.kind).not.toBe('busy')
  expect(driver.create).toHaveBeenCalledTimes(2)
})
