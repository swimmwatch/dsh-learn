import assert from 'node:assert/strict'

import { test } from 'vitest'

import { stopRecordedStand } from '../../scripts/stand.ts'

const scope = {
  runner: '/fixture/checkout/scripts/stand/serve.ts',
  root: '/fixture/checkout/.local/stand',
  home: '/fixture/checkout/.local/stand/dsh-home',
  defaultPort: 43180,
}
const state = {
  pid: 51234,
  port: 43210,
  log: '',
  stopRun: 'd4961b6f-11fd-4f58-bf55-088f7bb8e03b',
  sampleRun: 'fixture-sample',
}
const launcher = {
  pid: 51234,
  group: 51234,
  session: 51234,
  birth: '544981',
  runner: '/fixture/checkout/scripts/stand/serve.ts',
  root: '/fixture/checkout/.local/stand',
  home: '/fixture/checkout/.local/stand/dsh-home',
  stopRun: 'd4961b6f-11fd-4f58-bf55-088f7bb8e03b',
}

type StopEffects = Parameters<typeof stopRecordedStand>[2]

function standFixture(overrides: Partial<StopEffects> = {}) {
  const receipts: string[] = []
  const effects: StopEffects = {
    inspect: (pid) => (pid === 51234 ? launcher : undefined),
    sessionMembers: () => [],
    processInfo: () => undefined,
    signal: (pid, signal) => receipts.push(`${signal}:${String(pid)}`),
    waitGone: (pids) => Promise.resolve(pids().length === 0),
    hasLaunchUrl: () => false,
    portFree(port) {
      receipts.push(`port:${String(port)}`)
      return Promise.resolve(true)
    },
    cleanup: (target) => receipts.push(`delete-state:${target.sampleRun ?? ''}`),
    reportStopped: () => receipts.push('report-success'),
    ...overrides,
  }
  return { receipts, effects }
}

const refused = { message: 'stand process ownership could not be verified; refusing to stop' }

test('a live unproved disposable process gets no stop effects', async () => {
  const { receipts, effects } = standFixture({ inspect: () => undefined })
  await assert.rejects(stopRecordedStand(state, scope, effects), refused)
  assert.deepEqual(receipts, [])
})

test.each([
  ['a recycled PID from the same checkout', { stopRun: 'cf846e7d-9270-48d3-9377-1b7a99596abc' }],
  ['another reported PID', { pid: 51235 }],
  ['another group', { group: 51235 }],
  ['another session', { session: 51235 }],
  ['another launcher', { runner: '/fixture/foreign/scripts/stand/serve.ts' }],
  ['another root', { root: '/fixture/foreign/.local/stand' }],
  ['another home', { home: '/fixture/foreign/.local/stand/dsh-home' }],
  ['a missing process run mark', { stopRun: undefined }],
])('refuses %s without effects', async (_label, mismatch) => {
  const { receipts, effects } = standFixture({ inspect: () => ({ ...launcher, ...mismatch }) })
  await assert.rejects(stopRecordedStand(state, scope, effects), refused)
  assert.deepEqual(receipts, [])
})

test('refuses stale, legacy and invalid records without effects', async () => {
  const stale = standFixture({ inspect: () => undefined })
  await assert.rejects(stopRecordedStand(state, scope, stale.effects), refused)
  assert.deepEqual(stale.receipts, [])

  const { receipts, effects } = standFixture({
    inspect: () => assert.fail('an invalid record must not select a process'),
  })
  const legacy = { pid: 51234, port: 43210, log: '' }
  await assert.rejects(stopRecordedStand(legacy, scope, effects), refused)
  await assert.rejects(stopRecordedStand({ ...state, pid: -51234 }, scope, effects), refused)
  await assert.rejects(stopRecordedStand({ ...state, port: 0 }, scope, effects), refused)
  assert.deepEqual(receipts, [])
})

test('stops only the exact disposable launcher and then clears that run', async () => {
  const { receipts, effects } = standFixture()
  await stopRecordedStand(state, scope, effects)
  assert.deepEqual(receipts, [
    'SIGTERM:-51234',
    'port:43210',
    'delete-state:fixture-sample',
    'report-success',
  ])
})

test('a process change between selection and signaling prevents every stop effect', async () => {
  let observations = 0
  const { receipts, effects } = standFixture({
    inspect: () => (observations++ === 0 ? launcher : { ...launcher, birth: '544999' }),
  })
  await assert.rejects(stopRecordedStand(state, scope, effects), refused)
  assert.deepEqual(receipts, [])
})

const sessionMember = { pid: 51238, group: 51238, session: 51234, birth: '544982' }

test('a surviving exact session member can be stopped without signaling its new group', async () => {
  let remaining = true
  const { receipts, effects } = standFixture({
    sessionMembers: () => (remaining ? [sessionMember] : []),
    processInfo: () => sessionMember,
  })
  const signal = effects.signal
  effects.signal = (pid, kind) => {
    signal(pid, kind)
    if (kind === 'SIGKILL') remaining = false
  }
  await stopRecordedStand(state, scope, effects)
  assert.deepEqual(receipts, [
    'SIGTERM:-51234',
    'SIGTERM:51238',
    'SIGKILL:51238',
    'port:43210',
    'delete-state:fixture-sample',
    'report-success',
  ])
})

test('a replaced or newly observed session member is not signaled and blocks cleanup', async () => {
  const nextMember = { ...sessionMember, birth: '544997' }
  let inventories = 0
  const newMember = standFixture({
    sessionMembers: () => [inventories++ === 0 ? sessionMember : nextMember],
  })
  await assert.rejects(stopRecordedStand(state, scope, newMember.effects), refused)
  assert.deepEqual(newMember.receipts, ['SIGTERM:-51234'])

  const replaced = standFixture({
    sessionMembers: () => [sessionMember],
    processInfo: () => nextMember,
  })
  await assert.rejects(stopRecordedStand(state, scope, replaced.effects), refused)
  assert.deepEqual(replaced.receipts, ['SIGTERM:-51234'])
})

test('retains the recorded run if signaling fails or the port remains occupied', async () => {
  const unconfirmed = standFixture({
    signal() {
      throw new Error('no receipt')
    },
  })
  await assert.rejects(stopRecordedStand(state, scope, unconfirmed.effects), {
    message: 'no receipt',
  })
  assert.deepEqual(unconfirmed.receipts, [])

  const { receipts, effects } = standFixture({ portFree: () => Promise.resolve(false) })
  await assert.rejects(stopRecordedStand(state, scope, effects), {
    message: 'port 43210 still in use',
  })
  assert.deepEqual(receipts, ['SIGTERM:-51234'])
})

test('an absent record never selects a process or deletes state', async () => {
  const { receipts, effects } = standFixture({
    inspect: () => assert.fail('without a record there is no target'),
  })
  await assert.rejects(
    stopRecordedStand(undefined, scope, { ...effects, hasLaunchUrl: () => true }),
    refused,
  )
  assert.deepEqual(receipts, [])
  await stopRecordedStand(undefined, scope, effects)
  assert.deepEqual(receipts, ['port:43180'])
})
