import { lstatSync } from 'node:fs'
import { mkdir, mkdtempDisposable, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { recordAssetOwnership } from '../../../packages/learn/src/host/materials/service/processing-asset-layout.ts'
import {
  createProcessingRestore,
  type ProcessingRestorePorts,
} from '../../../packages/learn/src/host/materials/service/restore-processing.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

type Ports = ProcessingRestorePorts<{ state: string }>
type Snapshot = Extract<Awaited<ReturnType<Ports['read']>>, { kind: 'snapshot' }>
type Runner = ReturnType<Ports['openProcess']>
const unavailable = {
  state: 'unready',
  fault: 'processor-unavailable',
  missingAssets: [],
} as const
const ready = { state: 'ready' } as const
const confirmed = { kind: 'confirmed' } as const
const caller = () => new AbortController().signal
const live = { host: '127.0.0.1', port: 43208, isOwned: () => Promise.resolve(true) } as const
const identity = {
  kind: 'native',
  port: 43208,
  pid: 473,
  executable: 'fixture-qdrant',
  instance: 'checked-owner',
} as const
const liveProof = {
  identity,
  observe: () => Promise.resolve({ identity, listener: 'owned' } as const),
}
const OK = 200
const UNAUTHORIZED = 401
const INSUFFICIENT_STORAGE = 507
const bytes = {
  url: 'https://artifacts.example.invalid/weights',
  byteLength: 3,
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  version: 'fixture',
  license: { id: 'Apache-2.0', url: 'https://artifacts.example.invalid/license' },
}
const binary = { ...bytes, target: { os: 'linux', arch: 'x64', label: 'fixture' } }
const pair = {
  vectorStore: { installation: 'native', pin: binary, requirements: [] },
  searchModel: { installation: 'native', pin: binary, weights: bytes, requirements: [] },
  minimumTotalMemoryBytes: 16,
  minimumFreeDiskBytes: 8,
} as const

/**
 * Model settled profile observations and acknowledgements at the production port.
 * @param initial Override the initial environment or evidence for the given case.
 * @param additions Supply an existing transport or file ownership collaborator when needed.
 * @returns The request, visible profile observations and controllable effect ports.
 */
function fixture(initial: Partial<Snapshot> = {}, additions: Partial<Ports> = {}) {
  let facts: Snapshot = {
    kind: 'snapshot',
    basis: 'snapshot-1',
    state: 'not-installed',
    pendingChange: null,
    parts: { 'vector-store': unavailable, 'search-model': unavailable },
    eligibility: null,
    ...initial,
  }
  const replace = (next: Partial<Snapshot>) => {
    facts = { ...facts, ...next }
  }
  const ended = Promise.withResolvers<string>()
  const vectorHttp = vi.fn<NonNullable<Ports['checks']['vectorHttp']>>()
  const ports = {
    read: vi.fn<Ports['read']>(() => Promise.resolve(facts)),
    withinProfile<T>(work: (active: AbortSignal) => Promise<T>, signal: AbortSignal) {
      return work(signal)
    },
    writeConfirmation: vi.fn<Ports['writeConfirmation']>().mockResolvedValue(confirmed),
    declineInstall: vi.fn<Ports['declineInstall']>().mockResolvedValue(confirmed),
    decide: vi.fn<Ports['decide']>(async ({ plan }) => {
      replace({ pendingChange: { kind: 'restore', operationId: 'approved-restore' } })
      return await Promise.resolve({
        kind: 'confirmed',
        effect: { operationId: 'approved-restore', plan },
      })
    }),
    readAfterReopen: vi.fn<Ports['readAfterReopen']>().mockResolvedValue({ kind: 'read' }),
    readEnvironment: vi.fn<Ports['readEnvironment']>(() =>
      Promise.resolve({ kind: 'view', view: { state: facts.state } }),
    ),
    publishRecheck: vi.fn<Ports['publishRecheck']>((_, observations, state) => {
      const parts = { ...facts.parts }
      for (const observation of observations) parts[observation.part] = ready
      replace({ parts, state })
      return Promise.resolve(confirmed)
    }),
    recordPart: vi.fn<Ports['recordPart']>((_, observation) => {
      if (observation.state === 'ready')
        replace({ parts: { ...facts.parts, [observation.part]: ready } })
      return Promise.resolve(confirmed)
    }),
    finish: vi.fn<Ports['finish']>((_, state) => {
      replace({ state, pendingChange: null })
      ended.resolve(state)
      return Promise.resolve(confirmed)
    }),
    openProcess: vi.fn<Ports['openProcess']>(),
    profile: { path: '/unused', verify: vi.fn() },
    staging: {},
    checks: {
      model: { key: 'fake', ports: { nowMs: () => 0, request: vi.fn() } },
      vectorCredentials: { readRecord: () => Promise.resolve({ kind: 'api-key', key: 'fake' }) },
      vectorHttp,
    },
  } satisfies Ports
  const interaction = {
    sessionId: 'live-chat',
    callId: 'restore-call',
    ask: vi.fn().mockResolvedValue({ kind: 'approved', shown: 'Восстановить?' }),
    approve: vi.fn().mockResolvedValue(true),
  }
  return {
    ports,
    interaction,
    vectorHttp,
    ended,
    replace,
    restore: createProcessingRestore({ ...ports, ...additions }),
  }
}

test('a not-installed environment cannot request repair or use any repair effect', async () => {
  const { ports, interaction, restore } = fixture()
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'precondition-failed',
    failedChecks: [
      {
        code: 'environment-not-ready',
        detail: 'Среда не установлена. Сначала установите среду обработки.',
      },
    ],
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

test('a different exact pair or prerequisite after permission invalidates the shown repair', async () => {
  const { restore, ports, interaction, replace } = fixture({
    state: 'unavailable',
    eligibility: pair,
  })
  interaction.approve.mockImplementation(() => {
    replace({ eligibility: null })
    return Promise.resolve(true)
  })
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'answer',
    answer: { result: 'consequences-changed', confirmationId: null },
  })
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

const ok = (result: unknown) => ({ status: OK, body: JSON.stringify({ status: 'ok', result }) })
const denied = { status: UNAUTHORIZED, body: 'key required' }
const completed = ok({ status: 'completed' })

test('repair cannot start when its acknowledged ID no longer owns the pending slot', async () => {
  const { restore, ports, interaction, replace } = fixture({
    state: 'unavailable',
    eligibility: pair,
  })
  ports.decide.mockImplementation(({ plan }) => {
    replace({ pendingChange: { kind: 'remove', operationId: 'other-change' } })
    return Promise.resolve({ kind: 'confirmed', effect: { operationId: 'approved-restore', plan } })
  })
  await restore.request(interaction, caller())
  await expect(restore.compensate('approved-restore')).resolves.toEqual({ kind: 'stale' })
  expect(ports.openProcess).not.toHaveBeenCalled()
  expect(ports.finish).not.toHaveBeenCalled()
})

test.each(['initial read', 'admission read'] as const)(
  'a protected store is not a missing installation or permission to compensate: %s',
  async (when) => {
    const { restore, ports, interaction } = fixture()
    const blocked = { kind: 'storage-unavailable', reason: 'not-open' } as const
    ports.read.mockResolvedValue(blocked)
    if (when === 'admission read')
      ports.read.mockResolvedValueOnce({
        kind: 'snapshot',
        basis: 'valid-initial',
        state: 'ready',
        eligibility: pair,
        pendingChange: null,
        parts: { 'vector-store': ready, 'search-model': ready },
      })
    await expect(restore.request(interaction, caller())).resolves.toEqual(blocked)
    await expect(restore.compensate('old-operation')).resolves.toEqual(blocked)
    expect(interaction.ask).not.toHaveBeenCalled()
    expect(ports.openProcess).not.toHaveBeenCalled()
  },
)

test('a missing asset without an exact identified slot authorizes neither a download nor a restart', async () => {
  const { restore, ports, interaction } = fixture({
    state: 'unavailable',
    eligibility: pair,
    parts: { 'vector-store': ready, 'search-model': { ...unavailable, fault: 'missing-assets' } },
  })
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'precondition-failed',
    failedChecks: [
      {
        code: 'environment-not-ready',
        detail: 'Модель поиска Qwen: Файлы компонента отсутствуют или не прошли проверку',
      },
    ],
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

test.each(['read', 'not-open', 'stale'] as const)(
  'settles recheck acknowledgement without restarting: %s',
  async (resolution) => {
    const { restore, ports, vectorHttp, interaction, replace } = fixture({
      state: 'unavailable',
      eligibility: pair,
      parts: { 'vector-store': { ...unavailable, live: liveProof }, 'search-model': ready },
    })
    const blocked = { kind: 'storage-unavailable', reason: 'not-open' } as const
    ports.publishRecheck.mockImplementation(() => {
      if (resolution !== 'stale') return Promise.resolve({ kind: 'unknown' })
      replace({ state: 'ready', parts: { 'vector-store': ready, 'search-model': ready } })
      return Promise.resolve({ kind: 'stale' })
    })
    if (resolution === 'not-open') ports.readAfterReopen.mockResolvedValue(blocked)
    responds(vectorHttp)
    const result = await restore.request(interaction, caller())
    expect(result).toMatchObject(
      {
        read: { kind: 'TOOL_OUTCOME_UNKNOWN' },
        'not-open': blocked,
        stale: { kind: 'answer', answer: { result: 'already-applied' } },
      }[resolution],
    )
    expect(interaction.ask).not.toHaveBeenCalled()
    expect(ports.decide).not.toHaveBeenCalled()
    expect(ports.openProcess).not.toHaveBeenCalled()
  },
)

test.each(['before', 'during'] as const)(
  'cancel %s recheck does not publish or ask',
  async (when) => {
    const { restore, ports, vectorHttp, interaction } = fixture({
      state: 'unavailable',
      eligibility: pair,
      parts: { 'vector-store': { ...unavailable, live: liveProof }, 'search-model': ready },
    })
    const controller = new AbortController()
    if (when === 'before') controller.abort()
    vectorHttp.mockImplementationOnce(() => {
      controller.abort()
      return Promise.resolve(denied)
    })
    await expect(restore.request(interaction, controller.signal)).resolves.toEqual({
      kind: 'ABORTED',
    })
    expect(ports.publishRecheck).not.toHaveBeenCalled()
    expect(interaction.ask).not.toHaveBeenCalled()
    expect(ports.openProcess).not.toHaveBeenCalled()
  },
)

test('a successful recheck preserves a separate blocked part and becomes partially ready', async () => {
  const { restore, ports, vectorHttp, interaction } = fixture({
    state: 'unavailable',
    eligibility: pair,
    parts: {
      'vector-store': { ...unavailable, live: liveProof },
      'search-model': { ...unavailable, fault: 'free-memory' },
    },
  })
  responds(vectorHttp)
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'precondition-failed',
  })
  expect(ports.publishRecheck).toHaveBeenCalledExactlyOnceWith(
    'snapshot-1',
    [{ part: 'vector-store', state: 'ready' }],
    'partially-ready',
    expect.any(AbortSignal),
  )
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

test('a confirmed repair can succeed partially without touching a separate blocked part', async () => {
  const { restore, ports, vectorHttp, interaction, ended } = fixture({
    state: 'unavailable',
    eligibility: pair,
    parts: {
      'vector-store': unavailable,
      'search-model': { ...unavailable, fault: 'free-memory' },
    },
  })
  responds(vectorHttp)
  ports.openProcess.mockReturnValue(ownedRunner())
  await restore.request(interaction, caller())
  await expect(ended.promise).resolves.toBe('partially-ready')
  expect(interaction.ask.mock.calls[0]?.[1]).toContain(
    'Модель поиска Qwen: Сейчас недостаточно свободной памяти',
  )
  expect(ports.openProcess).toHaveBeenCalledExactlyOnceWith('approved-restore', 'vector-store', {})
})
function responds(http: ReturnType<typeof fixture>['vectorHttp']) {
  http
    .mockResolvedValueOnce(denied)
    .mockResolvedValueOnce(ok({ collections: [{ name: 'dsh_learn_trial' }] }))
    .mockResolvedValueOnce(completed)
    .mockResolvedValueOnce(ok({ points: [{ id: 1, score: 1 }] }))
    .mockResolvedValueOnce(completed)
    .mockResolvedValueOnce(ok({ points: [] }))
}

const ownedRunner = () =>
  ({
    async withProcess<T>(
      use: (target: typeof live, signal: AbortSignal) => T | Promise<T>,
      signal = caller(),
    ) {
      return { kind: 'ok', value: await use(live, signal) } as const
    },
    stop: vi.fn<Runner['stop']>().mockResolvedValue({ kind: 'ok', value: undefined }),
  }) satisfies Runner

const blockedRunner = (reason: 'free-memory' | 'unavailable') => ({
  ...ownedRunner(),
  withProcess: () => Promise.resolve({ kind: 'failed', reason } as const),
})

test('a responding unready Qdrant returns through the authenticated in-place check without asking or starting', async () => {
  const { restore, ports, vectorHttp, interaction } = fixture({
    state: 'unavailable',
    parts: { 'vector-store': { ...unavailable, live: liveProof }, 'search-model': ready },
  })
  responds(vectorHttp)
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'answer',
    answer: {
      result: 'already-applied',
      confirmationId: null,
      processingEnvironment: { state: 'ready' },
    },
  })
  expect(ports.publishRecheck).toHaveBeenCalledExactlyOnceWith(
    'snapshot-1',
    [{ part: 'vector-store', state: 'ready' }],
    'ready',
    expect.any(AbortSignal),
  )
  expect(vectorHttp.mock.calls.map(([, { path }]) => path)).toEqual([
    '/collections',
    '/collections',
    '/collections/dsh_learn_trial/points?wait=true',
    '/collections/dsh_learn_trial/points/query',
    '/collections/dsh_learn_trial/points/delete?wait=true',
    '/collections/dsh_learn_trial/points/query',
  ])
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

test.each([
  ['free-memory', 'Сейчас недостаточно свободной памяти'],
  ['missing-processor-instructions', 'Процессору не хватает инструкций'],
] as const)('reports %s on the installed part without offering repair', async (fault, detail) => {
  const { restore, ports, interaction } = fixture({
    state: 'unavailable',
    eligibility: pair,
    parts: { 'vector-store': ready, 'search-model': { ...unavailable, fault } },
  })
  const partReason: unknown = expect.stringContaining(`Модель поиска Qwen: ${detail}`)
  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'precondition-failed',
    failedChecks: [
      {
        code: 'environment-not-ready',
        detail: partReason,
      },
    ],
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

test('declining DSH permission leaves the original state and downloads nothing; confirmation stages only the missing pin', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-restore-pin-'))
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValue(new Response('abc'))
  const { restore, ports, interaction, ended } = fixture(
    {
      state: 'partially-ready',
      eligibility: pair,
      parts: {
        'vector-store': ready,
        'search-model': {
          state: 'unready',
          fault: 'missing-assets',
          missingAssets: ['search-weights'],
        },
      },
    },
    { profile: { path: temp.path, verify() {} }, staging: { transport } },
  )
  ports.openProcess.mockReturnValue(blockedRunner('free-memory'))
  interaction.approve.mockResolvedValueOnce(false)
  await expect(restore.request(interaction, caller())).resolves.toEqual({
    kind: 'permission-denied',
    action: 'restore-processing',
  })
  expect(transport).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()

  await expect(restore.request(interaction, caller())).resolves.toMatchObject({
    kind: 'answer',
    answer: { result: 'applied' },
  })
  await expect(ended.promise).resolves.toBe('partially-ready')
  expect(interaction.ask.mock.calls[0]?.[1]).toContain('веса Qwen (3 байт)')
  expect(transport.mock.calls.map(([request]) => request.url)).toEqual([
    'https://artifacts.example.invalid/weights',
  ])
  const weightsPlacement: unknown = expect.stringContaining(join('search-weights', 'asset-'))
  expect(ports.openProcess).toHaveBeenCalledExactlyOnceWith('approved-restore', 'search-model', {
    'search-weights': weightsPlacement,
  })
  expect(ports.recordPart).toHaveBeenCalledWith(
    'approved-restore',
    {
      part: 'search-model',
      state: 'unavailable',
      reason: 'free-memory',
    },
    expect.any(Object),
  )
})

test('an unknown download length is disclosed and a failed exact transfer cannot fall back or launch', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-restore-transfer-'))
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockRejectedValue(new Error('private upstream detail'))
  const eligible = {
    ...pair,
    searchModel: { ...pair.searchModel, weights: { ...bytes, byteLength: null } },
  }
  const { restore, ports, interaction, ended } = fixture(
    {
      state: 'partially-ready',
      eligibility: eligible,
      parts: {
        'vector-store': ready,
        'search-model': {
          state: 'unready',
          fault: 'missing-assets',
          missingAssets: ['search-weights'],
        },
      },
    },
    { profile: { path: temp.path, verify() {} }, staging: { transport } },
  )
  await restore.request(interaction, caller())
  await expect(ended.promise).resolves.toBe('partially-ready')
  expect(interaction.ask.mock.calls[0]?.[1]).toContain('веса Qwen (размер неизвестен)')
  expect(transport.mock.calls.map(([request]) => request.url)).toEqual([
    'https://artifacts.example.invalid/weights',
  ])
  expect(ports.openProcess).not.toHaveBeenCalled()
  expect(ports.recordPart).toHaveBeenCalledExactlyOnceWith(
    'approved-restore',
    { part: 'search-model', state: 'unavailable', reason: 'processor-unavailable' },
    {},
  )
})

test('stop drains only the unacknowledged second part; a repeat does not touch the checked first part', async () => {
  const { restore, ports, interaction, vectorHttp, ended } = fixture({
    state: 'unavailable',
    eligibility: pair,
  })
  const waiting = Promise.withResolvers<AbortSignal>()
  const modelRunner = {
    ...ownedRunner(),
    withProcess(_use: unknown, signal = caller()) {
      waiting.resolve(signal)
      return new Promise<{ kind: 'cancelled' }>((resolve) => {
        signal.addEventListener(
          'abort',
          () => {
            resolve({ kind: 'cancelled' })
          },
          { once: true },
        )
      })
    },
  } satisfies Runner
  const vectorRunner = ownedRunner()
  ports.openProcess.mockReturnValueOnce(vectorRunner).mockReturnValueOnce(modelRunner)
  responds(vectorHttp)
  const chat = new AbortController()
  await restore.request(interaction, chat.signal)
  const effectSignal = await waiting.promise
  chat.abort()
  expect(effectSignal.aborted).toBe(false)
  await expect(restore.compensate('other-operation')).resolves.toEqual({ kind: 'stale' })
  await expect(restore.compensate('approved-restore')).resolves.toEqual({ kind: 'confirmed' })
  await expect(ended.promise).resolves.toBe('unavailable')
  expect(ports.recordPart.mock.calls.map(([, part]) => part)).toEqual([
    { part: 'vector-store', state: 'ready' },
  ])
  expect(vectorRunner.stop).not.toHaveBeenCalled()
  expect(modelRunner.stop).toHaveBeenCalledOnce()
  expect(modelRunner.stop.mock.invocationCallOrder[0]).toBeLessThan(
    ports.finish.mock.invocationCallOrder[0] ?? 0,
  )

  const startedAgain = Promise.withResolvers<null>()
  ports.openProcess.mockImplementation(() => {
    startedAgain.resolve(null)
    return blockedRunner('free-memory')
  })
  await restore.request(interaction, caller())
  await startedAgain.promise
  await restore.compensate('approved-restore')
  expect(ports.openProcess.mock.calls.map(([, part]) => part)).toEqual([
    'vector-store',
    'search-model',
    'search-model',
  ])
})

test('an unknown part acknowledgement fences stop without undoing a possibly acknowledged repair', async () => {
  const { restore, ports, interaction, vectorHttp } = fixture({
    state: 'unavailable',
    eligibility: pair,
    parts: { 'vector-store': unavailable, 'search-model': ready },
  })
  const runner = ownedRunner()
  ports.openProcess.mockReturnValue(runner)
  const entered = Promise.withResolvers<null>()
  ports.recordPart.mockImplementation(() => {
    entered.resolve(null)
    return Promise.resolve({ kind: 'unknown' })
  })
  responds(vectorHttp)
  await restore.request(interaction, caller())
  await entered.promise
  await expect(restore.compensate('approved-restore')).resolves.toEqual({ kind: 'unknown' })
  expect(runner.stop).not.toHaveBeenCalled()
  expect(ports.finish).not.toHaveBeenCalled()
})

test.each(['last part', 'before another part'] as const)(
  'stop during a ready acknowledgement preserves it and the previous aggregate: %s',
  async (position) => {
    const model = position === 'last part' ? ready : unavailable
    const { restore, ports, interaction, vectorHttp, replace } = fixture({
      state: 'unavailable',
      eligibility: pair,
      parts: { 'vector-store': unavailable, 'search-model': model },
    })
    const entered = Promise.withResolvers<null>()
    const release = Promise.withResolvers<null>()
    ports.recordPart.mockImplementation(async () => {
      entered.resolve(null)
      await release.promise
      replace({ parts: { 'vector-store': ready, 'search-model': model } })
      return confirmed
    })
    const runner = ownedRunner()
    ports.openProcess.mockReturnValue(runner)
    responds(vectorHttp)
    await restore.request(interaction, caller())
    await entered.promise
    const stopped = restore.compensate('approved-restore')
    release.resolve(null)
    await expect(stopped).resolves.toEqual({ kind: 'confirmed' })
    expect(ports.openProcess).toHaveBeenCalledOnce()
    expect(runner.stop).not.toHaveBeenCalled()
    expect(ports.finish).toHaveBeenCalledExactlyOnceWith('approved-restore', 'unavailable')
    if (position === 'last part') {
      await expect(restore.request(interaction, caller())).resolves.toMatchObject({
        kind: 'answer',
        answer: {
          result: 'already-applied',
          confirmationId: null,
          processingEnvironment: { state: 'unavailable' },
        },
      })
      expect(ports.publishRecheck).not.toHaveBeenCalled()
      expect(interaction.ask).toHaveBeenCalledOnce()
    }
  },
)

test('a reopened marker without a live attempt blocks cleanup and duplicate repair', async () => {
  const { restore, ports, interaction } = fixture({
    state: 'unavailable',
    eligibility: pair,
    pendingChange: { kind: 'restore', operationId: 'old-restore' },
    parts: { 'vector-store': ready, 'search-model': unavailable },
  })
  await expect(restore.compensate('old-restore')).resolves.toEqual({ kind: 'stop-unconfirmed' })
  await expect(restore.request(interaction, caller())).resolves.toEqual({
    kind: 'environment-busy',
    environment: 'processing',
    pendingChange: { kind: 'restore' },
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.recordPart).not.toHaveBeenCalled()
  expect(ports.finish).not.toHaveBeenCalled()
  expect(ports.openProcess).not.toHaveBeenCalled()
})

const settlementRetries = {
  'same pending repair': 'confirmed',
  'temporarily unreadable pending repair': 'confirmed',
  'different pending change': 'stale',
  'opening already closed': 'stop-unconfirmed',
  'opening closes during recheck': 'stop-unconfirmed',
} as const

test.each(Object.entries(settlementRetries))(
  'a known unwritten Stop can settle only the exact repair in an open profile: %s',
  async (condition, outcome) => {
    const queue = new CourseWriteQueue()
    const { restore, ports, interaction, vectorHttp, replace } = fixture(
      {
        state: 'unavailable',
        eligibility: pair,
        parts: { 'vector-store': unavailable, 'search-model': ready },
      },
      { withinProfile: queue.withinProfile },
    )
    const entered = Promise.withResolvers<null>()
    const release = Promise.withResolvers<null>()
    const record = ports.recordPart.getMockImplementation()
    ports.recordPart.mockImplementationOnce(async (...args) => {
      entered.resolve(null)
      await release.promise
      if (!record) throw new Error('Part observation writer is absent')
      return record(...args)
    })
    const runner = ownedRunner()
    ports.openProcess.mockReturnValue(runner)
    responds(vectorHttp)
    const failure = { kind: 'write-failed', reason: 'disk-full' } as const
    ports.finish.mockResolvedValueOnce(failure)

    await restore.request(interaction, caller())
    await entered.promise
    const stopping = restore.compensate('approved-restore')
    release.resolve(null)
    await expect(stopping).resolves.toEqual(failure)

    if (condition === 'temporarily unreadable pending repair') {
      const unreadable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
      ports.read.mockResolvedValueOnce(unreadable)
      await expect(restore.compensate('approved-restore')).resolves.toEqual(unreadable)
      expect(ports.finish).toHaveBeenCalledExactlyOnceWith('approved-restore', 'unavailable')
    }
    if (condition === 'different pending change')
      replace({ pendingChange: { kind: 'remove', operationId: 'other-change' } })
    if (condition === 'opening already closed') await queue.dispose()
    let closing: Promise<void> | undefined
    if (condition === 'opening closes during recheck') {
      const read = ports.read.getMockImplementation()
      if (!read) throw new Error('Pending repair reader is absent')
      ports.read.mockImplementationOnce((signal) => {
        closing = queue.dispose()
        return read(signal)
      })
    }
    await expect(
      Promise.all([restore.compensate('approved-restore'), restore.compensate('approved-restore')]),
    ).resolves.toEqual([{ kind: outcome }, { kind: outcome }])
    await closing
    if (outcome === 'confirmed') {
      await expect(restore.request(interaction, caller())).resolves.toMatchObject({
        kind: 'answer',
        answer: { result: 'already-applied', processingEnvironment: { state: 'unavailable' } },
      })
      expect(ports.finish.mock.calls).toEqual([
        ['approved-restore', 'unavailable'],
        ['approved-restore', 'unavailable'],
      ])
    } else {
      expect(ports.finish).toHaveBeenCalledExactlyOnceWith('approved-restore', 'unavailable')
    }
    expect(ports.openProcess).toHaveBeenCalledOnce()
    expect(ports.recordPart).toHaveBeenCalledOnce()
    expect(interaction.ask).toHaveBeenCalledOnce()
    expect(runner.stop).not.toHaveBeenCalled()
  },
)

test.each(['ok', 'failed'] as const)(
  'a known failed part write requires confirmed retirement: %s',
  async (retirement) => {
    const { restore, ports, interaction, vectorHttp } = fixture({
      state: 'unavailable',
      eligibility: pair,
      parts: { 'vector-store': unavailable, 'search-model': ready },
    })
    const runner = ownedRunner()
    const retiring = Promise.withResolvers<null>()
    runner.stop.mockImplementation(() => {
      retiring.resolve(null)
      return Promise.resolve(
        retirement === 'ok'
          ? { kind: 'ok', value: undefined }
          : { kind: 'failed', reason: 'ownership-unproven' },
      )
    })
    ports.openProcess.mockReturnValue(runner)
    ports.recordPart.mockResolvedValue({ kind: 'write-failed', reason: 'disk-full' })
    responds(vectorHttp)
    await restore.request(interaction, caller())
    await retiring.promise
    await expect(restore.compensate('approved-restore')).resolves.toEqual({
      kind: retirement === 'ok' ? 'confirmed' : 'stop-unconfirmed',
    })
    if (retirement === 'ok')
      expect(ports.finish).toHaveBeenCalledExactlyOnceWith('approved-restore', 'unavailable')
    else expect(ports.finish).not.toHaveBeenCalled()
  },
)

test.each(['cancelled', 'failed', 'damaged'] as const)(
  'an independently %s runner remains pending if retirement is unproven',
  async (kind) => {
    const lock = vi.fn().mockResolvedValue(undefined)
    const corroborateDamage = vi.fn()
    const fault = kind === 'damaged' ? 'damaged-vector-data' : 'processor-unavailable'
    const { restore, ports, interaction } = fixture(
      {
        state: 'unavailable',
        eligibility: pair,
        parts: { 'vector-store': { ...unavailable, fault }, 'search-model': ready },
      },
      { vectorData: { parent: { path: '/unused', verify: vi.fn() }, lock, corroborateDamage } },
    )
    const admitted = Promise.withResolvers<null>()
    ports.openProcess.mockReturnValue({
      withProcess: () =>
        Promise.resolve(
          kind === 'cancelled' ? { kind } : { kind: 'failed', reason: 'unavailable' },
        ),
      stop: () => {
        admitted.resolve(null)
        return Promise.resolve({ kind: 'failed', reason: 'ownership-unproven' })
      },
    })
    await restore.request(interaction, caller())
    await admitted.promise
    await expect(restore.compensate('approved-restore')).resolves.toEqual({
      kind: 'stop-unconfirmed',
    })
    expect(ports.recordPart).not.toHaveBeenCalled()
    expect(ports.finish).not.toHaveBeenCalled()
    expect(lock).not.toHaveBeenCalled()
  },
)

async function vectorFiles(path: string, owner: boolean) {
  const parent = { path: join(path, 'vector-store'), verify() {} }
  const directory = join(parent.path, 'data')
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'damaged-collection'), 'saved vector data')
  const learnerFile = join(path, 'learner-material')
  await writeFile(learnerFile, 'saved primary material')
  const identity = lstatSync(directory, { bigint: true })
  if (owner) recordAssetOwnership(parent, 'data', join(directory, '.dsh-learn-owner'), identity)
  return { parent, directory, learnerFile, identity }
}

const damagedCases = {
  owned: 'ready',
  foreign: 'unavailable',
  'changed-generation': 'unavailable',
  'disk-full': 'unavailable',
} as const

test.each(['no-lock', 'busy-slot', 'no-proof', 'missing', 'replacement'] as const)(
  'an unavailable directory is not moved without current process and physical proof: %s',
  async (condition) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-restore-fence-'))
    const { parent, directory, identity } = await vectorFiles(temp.path, true)
    const slot = {
      read: () =>
        Promise.resolve(condition === 'busy-slot' ? ('unknown' as const) : ('empty' as const)),
      begin: vi.fn(),
      save: vi.fn(),
      clear: vi.fn(),
      release: vi.fn(),
    }
    const displaced = join(temp.path, 'original')
    const corroborateDamage = async () => {
      if (condition === 'no-proof') return
      if (condition === 'missing' || condition === 'replacement') await rename(directory, displaced)
      if (condition === 'replacement') await mkdir(directory)
      return identity
    }
    const { restore, ports, interaction, ended } = fixture(
      {
        state: 'unavailable',
        eligibility: pair,
        parts: {
          'vector-store': { ...unavailable, fault: 'damaged-vector-data' },
          'search-model': ready,
        },
      },
      {
        vectorData: {
          parent,
          lock: () => Promise.resolve(condition === 'no-lock' ? undefined : slot),
          corroborateDamage,
        },
      },
    )
    ports.openProcess.mockReturnValue(blockedRunner('unavailable'))
    await restore.request(interaction, caller())
    await expect(ended.promise).resolves.toBe('unavailable')
    expect(await readdir(parent.path)).toEqual(condition === 'missing' ? [] : ['data'])
    expect(ports.openProcess).toHaveBeenCalledOnce()
  },
)

test.each(Object.entries(damagedCases))(
  'sets aside Qdrant data only for exact confirmed corruption: %s',
  async (scenario, finalState) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-restore-data-'))
    const { parent, directory, learnerFile, identity } = await vectorFiles(
      temp.path,
      scenario !== 'foreign',
    )
    const slot = {
      read: () => Promise.resolve('empty' as const),
      begin: vi.fn(),
      save: vi.fn(),
      clear: vi.fn(),
      release: vi.fn(),
    }
    const corroborateDamage = vi.fn(() => Promise.resolve(identity))
    const lock = vi.fn(() => Promise.resolve(slot))
    const { restore, ports, interaction, vectorHttp, ended } = fixture(
      {
        state: 'unavailable',
        eligibility: pair,
        parts: {
          'vector-store': { ...unavailable, fault: 'damaged-vector-data' },
          'search-model': ready,
        },
      },
      { vectorData: { parent, lock, corroborateDamage } },
    )
    const fenced = Promise.withResolvers<null>()
    if (scenario === 'changed-generation') {
      corroborateDamage.mockImplementation(() => {
        ports.read.mockResolvedValue({
          kind: 'storage-unavailable',
          reason: 'not-open',
        })
        fenced.resolve(null)
        return Promise.resolve(identity)
      })
    }
    const first = scenario === 'disk-full' ? ownedRunner() : blockedRunner('unavailable')
    ports.openProcess.mockReturnValueOnce(first).mockReturnValueOnce(ownedRunner())
    if (scenario === 'disk-full')
      vectorHttp
        .mockResolvedValueOnce(denied)
        .mockResolvedValueOnce({ status: INSUFFICIENT_STORAGE, body: 'disk full' })
    if (scenario === 'owned') responds(vectorHttp)

    await restore.request(interaction, caller())
    if (scenario === 'changed-generation') {
      await fenced.promise
      await expect(restore.compensate('approved-restore')).resolves.toEqual({
        kind: 'storage-unavailable',
        reason: 'not-open',
      })
      expect(ports.recordPart).not.toHaveBeenCalled()
      expect(ports.finish).not.toHaveBeenCalled()
    } else await expect(ended.promise).resolves.toBe(finalState)
    expect(await readFile(learnerFile, 'utf8')).toBe('saved primary material')
    if (scenario === 'owned') {
      const [moved] = await readdir(parent.path)
      expect(moved).toMatch(/^damaged-data-/u)
      expect(
        await readFile(join(parent.path, String(moved), 'data', 'damaged-collection'), 'utf8'),
      ).toBe('saved vector data')
      expect(ports.openProcess).toHaveBeenCalledTimes(2)
      expect(first.stop.mock.invocationCallOrder[0]).toBeLessThan(
        corroborateDamage.mock.invocationCallOrder[0] ?? 0,
      )
    } else {
      expect(await readdir(parent.path)).toEqual(['data'])
      expect(await readFile(join(directory, 'damaged-collection'), 'utf8')).toBe(
        'saved vector data',
      )
      expect(ports.openProcess).toHaveBeenCalledOnce()
    }
    if (scenario === 'disk-full') {
      expect(lock).not.toHaveBeenCalled()
      expect(ports.recordPart).toHaveBeenCalledWith(
        'approved-restore',
        { part: 'vector-store', state: 'unavailable', reason: 'storage-error' },
        {},
      )
    }
  },
)
