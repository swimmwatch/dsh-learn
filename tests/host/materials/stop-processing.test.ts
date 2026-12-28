import { expect, it, vi } from 'vitest'

import {
  createProcessingStop,
  type ProcessingStopPorts,
} from '../../../packages/learn/src/host/materials/service/stop-processing.ts'

const view = { state: 'partially-ready' } as const

/**
 * Observe delegation and the separate reply read without implementing any compensation in the test.
 * @param pending Exact installed profile operation, or idle.
 * @returns The dispatcher and its observed ports.
 */
function fixture(
  pending: Extract<Awaited<ReturnType<Ports['inspect']>>, { kind: 'current' }>['pending'],
) {
  const steps: string[] = []
  const ports = {
    inspect: vi.fn<Ports['inspect']>().mockResolvedValue({ kind: 'current', pending }),
    stopInstall: vi.fn<Ports['stopInstall']>().mockResolvedValue({ kind: 'confirmed' }),
    stopRestore: vi.fn<Ports['stopRestore']>(() => {
      steps.push('restore')
      return Promise.resolve({ kind: 'confirmed' })
    }),
    stopUpdate: vi.fn<Ports['stopUpdate']>(() => {
      steps.push('update')
      return Promise.resolve({ kind: 'confirmed' })
    }),
    readAfterReopen: vi.fn<Ports['readAfterReopen']>().mockResolvedValue({ kind: 'read' }),
    readEnvironment: vi.fn<Ports['readEnvironment']>(() => {
      steps.push('view')
      return Promise.resolve({ kind: 'view', view })
    }),
  } satisfies Ports
  return {
    ports,
    steps,
    stop: (signal = new AbortController().signal) => createProcessingStop(ports)(signal),
  }
}

type Ports = ProcessingStopPorts<typeof view>

it('delegates restoring the exact repair before returning the current processor view', async () => {
  const { ports, steps, stop } = fixture({ kind: 'restore', operationId: 'repair-1' })
  expect(await stop()).toEqual({ kind: 'view', view: { state: 'partially-ready' } })
  expect(steps).toEqual(['restore', 'view'])
  expect(ports.stopRestore).toHaveBeenCalledExactlyOnceWith('repair-1')
  expect(ports.stopInstall).not.toHaveBeenCalled()
  expect(ports.stopUpdate).not.toHaveBeenCalled()
})

it.each([null, { kind: 'remove', operationId: 'remove-1' }] as const)(
  'returns the current view without effects while pending is %j',
  async (pending) => {
    const { ports, steps, stop } = fixture(pending)
    expect(await stop()).toEqual({ kind: 'view', view: { state: 'partially-ready' } })
    expect(steps).toEqual(['view'])
    expect(ports.stopInstall).not.toHaveBeenCalled()
    expect(ports.stopRestore).not.toHaveBeenCalled()
    expect(ports.stopUpdate).not.toHaveBeenCalled()
  },
)

it('preserves an unknown update stop acknowledgement after readback and does not retry compensation', async () => {
  const { ports, stop } = fixture({ kind: 'update', operationId: 'migration-1' })
  ports.stopUpdate.mockResolvedValueOnce({ kind: 'unknown' })
  expect(await stop()).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(ports.stopUpdate).toHaveBeenCalledExactlyOnceWith('migration-1')
  expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('update-processing')
  expect(ports.readEnvironment).not.toHaveBeenCalled()
})

it('does not present a stopped outcome when owned compensation cannot prove inactivity', async () => {
  const { ports, stop } = fixture({ kind: 'install', operationId: 'install-1' })
  ports.stopInstall.mockResolvedValueOnce({ kind: 'stop-unconfirmed' })
  expect(await stop()).toEqual({ kind: 'stop-unconfirmed' })
  expect(ports.stopInstall).toHaveBeenCalledExactlyOnceWith('install-1')
  expect(ports.readEnvironment).not.toHaveBeenCalled()
  expect(ports.readAfterReopen).not.toHaveBeenCalled()
})

it.each(['before', 'during'] as const)(
  'does not dispatch when the caller cancels %s Stop admission',
  async (when) => {
    const { ports, stop } = fixture({ kind: 'install', operationId: 'install-1' })
    const caller = new AbortController()
    if (when === 'before') caller.abort()
    else
      ports.inspect.mockImplementationOnce(() => {
        caller.abort()
        return Promise.resolve({
          kind: 'current',
          pending: { kind: 'install', operationId: 'install-1' },
        })
      })
    expect(await stop(caller.signal)).toEqual({ kind: 'ABORTED' })
    expect(ports.inspect).toHaveBeenCalledTimes(when === 'before' ? 0 : 1)
    expect(ports.stopInstall).not.toHaveBeenCalled()
    expect(ports.readEnvironment).not.toHaveBeenCalled()
  },
)

it.each(['inspection', 'reopen'] as const)(
  'preserves storage unavailability at Stop %s',
  async (boundary) => {
    const { ports, stop } = fixture({ kind: 'install', operationId: 'install-1' })
    const unavailable = { kind: 'storage-unavailable', reason: 'not-open' } as const
    if (boundary === 'inspection') ports.inspect.mockResolvedValueOnce(unavailable)
    else {
      ports.stopInstall.mockResolvedValueOnce({ kind: 'unknown' })
      ports.readAfterReopen.mockResolvedValueOnce(unavailable)
    }
    expect(await stop()).toEqual({ kind: 'storage-unavailable', reason: 'not-open' })
    expect(ports.stopInstall).toHaveBeenCalledTimes(boundary === 'inspection' ? 0 : 1)
    expect(ports.readEnvironment).not.toHaveBeenCalled()
  },
)
