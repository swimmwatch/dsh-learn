import { expect, test } from 'vitest'

import {
  prepareStartupRecovery,
  type StartupRecoverySteps,
} from '../../packages/learn/src/host/storage/startup-recovery.ts'

test('prepares applicable slots in order and hands off only the captured leftovers', async () => {
  const trace: string[] = []
  const candidates = ['captured']
  const lifetime = new AbortController()
  const done = Promise.resolve()
  const mark = (stage: string) => () => {
    trace.push(stage)
    return done
  }
  const steps: StartupRecoverySteps = {
    captureLeftovers: (eligibility) => {
      trace.push('capture')
      expect(eligibility.canChangeCourse('refused')).toBe(false)
      const captured = [...candidates]
      return Promise.resolve((signal) => {
        expect(signal).toBe(lifetime.signal)
        trace.push(...captured)
        return done
      })
    },
    captureUnresolvedSubmissions: mark('list'),
    stopInterruptedOperations: mark('stop'),
    finishTechnicalWrites: mark('finish'),
    recoverNumberedPublications: {
      courses: () => ['refused', 'ready'],
      recover: (id) => {
        trace.push(id)
        return Promise.resolve(id === 'ready')
      },
    },
    resumeDeletions: mark('delete'),
  }
  const recovery = await prepareStartupRecovery(steps, 'current', lifetime.signal)
  const before = ['delete', 'refused', 'ready', 'finish', 'stop', 'list', 'capture']
  expect(trace).toEqual(before)
  expect(recovery.eligibility.canChangeCourse('ready')).toBe(true)
  candidates.push('too late')
  await recovery.removeLeftovers?.()
  expect(trace).toEqual([...before, 'captured'])
  lifetime.abort()
  await recovery.removeLeftovers?.()
  expect(trace).toEqual([...before, 'captured'])
})

test('skips recovery when generation is unknown and stops later slots on cancellation', async () => {
  const lifetime = new AbortController()
  const steps: StartupRecoverySteps = {
    resumeDeletions: () => {
      lifetime.abort()
      return Promise.resolve()
    },
    finishTechnicalWrites: () => Promise.reject(new Error('Unexpected technical write')),
  }
  const unknown = await prepareStartupRecovery(steps, 'missing', lifetime.signal)
  expect(unknown.eligibility.canChangeCourse('any')).toBe(false)
  expect(lifetime.signal.aborted).toBe(false)
  const interrupted = await prepareStartupRecovery(steps, 'current', lifetime.signal)
  expect(interrupted.eligibility.canChangeCourse('any')).toBe(false)
})
