import { lstatSync, mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import type { ProcessingInteraction } from '../../../packages/learn/src/host/materials/model/processing-change.ts'
import { projectProcessorsView } from '../../../packages/learn/src/host/materials/model/processors-view.ts'
import {
  createProcessingRemoval,
  type ProcessingRemovalPorts,
} from '../../../packages/learn/src/host/materials/service/remove-processing.ts'
import { bindProcessingToolOperations } from '../../../packages/learn/src/host/materials/tools/processing-tool-dispatch.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const view = projectProcessorsView({
  lastCheck: null,
  eligibility: { kind: 'ineligible', missingRequirements: ['No approved pair'] },
  cloudOptions: [],
  consents: [],
  selections: [],
})

const confirmed = { kind: 'confirmed' } as const
const inactive = { kind: 'ok', value: undefined } as const
const foreignProcess = { kind: 'failed', reason: 'ownership-unproven' } as const

function chat() {
  return {
    sessionId: 'chat',
    callId: 'call',
    ask: vi.fn<ProcessingInteraction['ask']>((_, detail) =>
      Promise.resolve({ kind: 'approved', shown: detail }),
    ),
    approve: vi.fn<ProcessingInteraction['approve']>(() => Promise.resolve(true)),
  }
}

test('composes the real removal reply and compatible-version refusals at the tool adapter', async () => {
  const queue = new CourseWriteQueue()
  const writeConfirmation = vi.fn()
  const dispatch = vi.fn()
  const readRemoval = vi
    .fn<ProcessingRemovalPorts['readRemoval']>()
    .mockResolvedValue({ kind: 'absent' })
  const read = vi.fn<ProcessingRemovalPorts['readEnvironment']>(() =>
    Promise.resolve({ kind: 'view', view }),
  )
  const removal = createProcessingRemoval({
    withinProfile: queue.withinProfile,
    readEnvironment: read,
    readRemoval,
    writeConfirmation,
    decide: vi.fn(),
    dispatch,
    complete: vi.fn(),
    readAfterReopen: vi.fn(),
  })
  const tools = bindProcessingToolOperations(
    { read, stop: read, change: (_, interaction, signal) => removal.remove(interaction, signal) },
    { userQuestions: undefined, approval: undefined },
  )
  const caller = { agent: { session: { id: 'tool-chat' } }, callId: 'remove', signal: queue.signal }
  const remove = () => tools.environmentChange({ kind: 'remove-processing' }, caller)
  await expect(remove()).resolves.toMatchObject({
    answer: {
      result: 'already-applied',
      confirmationId: null,
      processingEnvironment: view.environment,
    },
  })
  read.mockResolvedValueOnce({ kind: 'storage-unavailable', reason: 'read-failed' })
  await expect(remove()).rejects.toMatchObject({
    code: 'dsh-learn/storage-unavailable',
    details: { reason: 'read-failed' },
  })
  for (const [pluginVersion, expected] of [
    ['4.1.0-rc.2', { reason: 'record-newer', pluginVersion: '4.1.0-rc.2' }],
    ['/private/fixture 127.0.0.1:49021', { reason: 'record-newer' }],
    [undefined, { reason: 'record-newer' }],
  ] as const) {
    readRemoval.mockResolvedValueOnce({
      kind: 'content-unavailable',
      reason: 'record-newer',
      pluginVersion,
    })
    const error: unknown = await remove().catch((failure: unknown) => failure)
    expect(error).toHaveProperty('code', 'dsh-learn/content-unavailable')
    expect(error).toHaveProperty('details', expected)
  }
  expect(writeConfirmation).not.toHaveBeenCalled()
  expect(dispatch).not.toHaveBeenCalled()
})

/**
 * Observe the removal through its ordinary profile, process and engine effects.
 * @param path A disposable profile directory.
 * @returns The admitted work, observed effects and a failure-control surface at the same ports.
 */
function installed(path: string) {
  const queue = new CourseWriteQueue()
  const interaction = chat()
  const steps: string[] = []
  const root = 'processing-environment'
  const name = `${root}/weights.gguf`
  const file = join(path, name)
  mkdirSync(join(path, root))
  writeFileSync(file, 'weights', { flag: 'wx' })
  const stop = vi.fn<() => Promise<typeof inactive | typeof foreignProcess>>(() => {
    steps.push('stop')
    return Promise.resolve(inactive)
  })
  const retireOrphan = vi.fn<() => Promise<typeof inactive | typeof foreignProcess>>(() => {
    steps.push('orphan')
    return Promise.resolve(inactive)
  })
  const image = { id: 'installed-image-id', digest: `sha256:${'a'.repeat(64)}` }
  const imageEngine = {
    inspect: vi.fn<NonNullable<ProcessingRemovalPorts['imageEngine']>['inspect']>(() =>
      Promise.resolve('owned'),
    ),
    remove: vi.fn<NonNullable<ProcessingRemovalPorts['imageEngine']>['remove']>(() => {
      steps.push('image')
      return Promise.resolve('removed')
    }),
  }
  const plan = {
    profile: { path, verify() {} },
    files: [
      { kind: 'parent', name: root, identity: lstatSync(join(path, root), { bigint: true }) },
      { kind: 'file', name, identity: lstatSync(file, { bigint: true }) },
    ],
    processes: [{ stop, retireOrphan }],
    images: [image],
  } as const
  const verified = vi.fn(() => {})
  const selections = [
    { processingKind: 'documents', processorId: 'chosen', location: 'cloud' },
  ] as const
  const original = { ...view, selections: [...selections] }
  const state = { value: 'ready' as 'ready' | 'removing' | 'not-installed' }
  const exists = () => lstatSync(file, { throwIfNoEntry: false }) !== undefined
  const ports = {
    withinProfile: queue.withinProfile,
    readRemoval: vi.fn<ProcessingRemovalPorts['readRemoval']>(() => {
      if (state.value === 'not-installed') return Promise.resolve({ kind: 'absent' })
      return Promise.resolve({
        kind: state.value === 'removing' ? 'resume' : 'new',
        basis: 'observed profile revision',
        freeableBytes: null,
        plan,
      })
    }),
    readEnvironment: vi.fn<ProcessingRemovalPorts['readEnvironment']>(() =>
      Promise.resolve({
        kind: 'view',
        view: {
          ...original,
          environment: {
            ...original.environment,
            choice: 'accepted',
            state: state.value,
            pendingChange: state.value === 'removing' ? { kind: 'remove' } : null,
          },
        },
      }),
    ),
    writeConfirmation: vi.fn<ProcessingRemovalPorts['writeConfirmation']>(() => {
      steps.push('confirmation')
      return Promise.resolve(confirmed)
    }),
    decide: vi.fn<ProcessingRemovalPorts['decide']>(() => {
      steps.push('decision')
      state.value = 'removing'
      return Promise.resolve({ kind: 'confirmed', effect: { verify: verified } })
    }),
    dispatch: vi.fn<ProcessingRemovalPorts['dispatch']>(),
    complete: vi.fn<ProcessingRemovalPorts['complete']>(() => {
      expect(exists()).toBe(false)
      steps.push('completion')
      state.value = 'not-installed'
      return Promise.resolve(confirmed)
    }),
    readAfterReopen: vi.fn<ProcessingRemovalPorts['readAfterReopen']>(() =>
      Promise.resolve({ kind: 'read' }),
    ),
    imageEngine,
  } satisfies ProcessingRemovalPorts
  const removal = createProcessingRemoval(ports)
  const remove = (signal = queue.signal) => removal.remove(interaction, signal)
  const finish = (signal = queue.signal) => ports.dispatch.mock.lastCall?.[0](signal)
  return {
    interaction,
    ports,
    verified,
    image,
    plan,
    remove,
    finish,
    steps,
    exists,
    stop,
    retireOrphan,
  }
}

test('shows unknown space and starts owned removal only after both acknowledgements', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { interaction, remove, finish, steps, ports, image, exists } = installed(temp.path)
  const caller = new AbortController()
  await expect(remove(caller.signal)).resolves.toMatchObject({
    answer: {
      result: 'applied',
      processingEnvironment: { state: 'removing', affectedCourses: [] },
    },
  })
  const shown = interaction.ask.mock.lastCall?.[1]
  expect(shown).toContain('Освобождаемое место: неизвестно.')
  expect(shown).toContain('Затронутые курсы: список пуст.')
  expect(shown).toContain('Останутся готовый текст и поиск по словам.')
  expect(shown).toContain('за использование облачной модели придётся заплатить снова')
  expect(interaction.approve).toHaveBeenCalledExactlyOnceWith('remove-processing', caller.signal)
  expect(steps).toEqual(['confirmation', 'decision'])
  expect(exists()).toBe(true)
  caller.abort()
  await expect(finish()).resolves.toEqual({ kind: 'confirmed' })
  expect(ports.imageEngine.remove).toHaveBeenCalledExactlyOnceWith(image)
  expect(steps).toEqual(['confirmation', 'decision', 'stop', 'orphan', 'image', 'completion'])
  expect(ports.complete.mock.lastCall?.[1]).toEqual({ state: 'not-installed', pendingChange: null })
  await expect(ports.readEnvironment()).resolves.toMatchObject({
    view: {
      selections: [{ processingKind: 'documents', processorId: 'chosen', location: 'cloud' }],
      environment: { state: 'not-installed', pendingChange: null, choice: 'accepted' },
    },
  })
})

test('does not continue on a stale preview or when the independent permission is denied', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { interaction, ports, plan, remove, exists } = installed(temp.path)
  ports.readRemoval.mockResolvedValueOnce({ kind: 'new', basis: 'old', freeableBytes: 127, plan })
  await expect(remove()).resolves.toMatchObject({ answer: { result: 'consequences-changed' } })
  expect(interaction.ask.mock.lastCall?.[1]).toContain('Освобождаемое место: 127 байт.')
  interaction.approve.mockResolvedValueOnce(false)
  await expect(remove()).resolves.toEqual({
    kind: 'permission-denied',
    action: 'remove-processing',
  })
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
  expect(exists()).toBe(true)
})

test('unknown generation or an unproved image prevents even the question', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { interaction, ports, remove, exists } = installed(temp.path)
  ports.readRemoval.mockResolvedValueOnce({
    kind: 'content-unavailable',
    reason: 'record-newer',
    pluginVersion: 'next',
  })
  await expect(remove()).resolves.toEqual({
    kind: 'content-unavailable',
    reason: 'record-newer',
    pluginVersion: 'next',
  })
  expect(ports.imageEngine.inspect).not.toHaveBeenCalled()
  ports.imageEngine.inspect.mockResolvedValueOnce('unproved')
  await expect(remove()).resolves.toEqual({ kind: 'content-unavailable', reason: 'altered' })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
  expect(exists()).toBe(true)
})

test('refuses to ask when no engine can prove the recorded image', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { ports, interaction, exists } = installed(temp.path)
  const { imageEngine, ...withoutEngine } = ports
  const removal = createProcessingRemoval(withoutEngine)
  await expect(removal.remove(interaction, new AbortController().signal)).resolves.toEqual({
    kind: 'content-unavailable',
    reason: 'altered',
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(imageEngine.inspect).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
  expect(exists()).toBe(true)
})

test('preserves a busy profile or unreadable inventory without issuing a question', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { ports, remove, interaction, exists } = installed(temp.path)
  const busy = {
    kind: 'environment-busy',
    environment: 'processing',
    pendingChange: { kind: 'update' },
  } as const
  ports.readRemoval.mockResolvedValueOnce(busy)
  await expect(remove()).resolves.toEqual(busy)
  ports.readRemoval.mockRejectedValueOnce(new Error('inventory read interrupted'))
  await expect(remove()).rejects.toThrow('inventory read interrupted')
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
  expect(exists()).toBe(true)
})

test('never starts deletion on an uncertain deciding write or invalidated authority', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { ports, verified, steps, remove, finish, exists } = installed(temp.path)
  ports.decide.mockResolvedValueOnce({ kind: 'unknown' })
  await expect(remove()).resolves.toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('remove-processing')
  expect(ports.dispatch).not.toHaveBeenCalled()

  await remove()
  verified.mockImplementationOnce(() => {
    throw new Error('Unproved generation')
  })
  await expect(finish()).resolves.toEqual({ kind: 'interrupted' })
  expect(steps).toEqual(['confirmation', 'confirmation', 'decision'])
  expect(ports.complete).not.toHaveBeenCalled()
  expect(exists()).toBe(true)
})

test.each(['live', 'orphan'] as const)(
  'keeps removing on unproved %s process retirement and resumes',
  async (process) => {
    using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
    const { interaction, ports, stop, retireOrphan, remove, finish, exists } = installed(temp.path)
    const retire = process === 'live' ? stop : retireOrphan
    retire.mockResolvedValueOnce(foreignProcess)
    await remove()
    await expect(finish()).resolves.toEqual({ kind: 'interrupted' })
    expect(ports.imageEngine.remove).not.toHaveBeenCalled()
    expect(ports.complete).not.toHaveBeenCalled()
    expect(exists()).toBe(true)
    await expect(ports.readEnvironment()).resolves.toMatchObject({
      view: { environment: { state: 'removing' } },
    })
    await expect(remove()).resolves.toMatchObject({
      answer: { result: 'applied', confirmationId: null },
    })
    expect(interaction.ask).toHaveBeenCalledTimes(1)
    expect(interaction.approve).toHaveBeenCalledTimes(1)
    expect(ports.writeConfirmation).toHaveBeenCalledTimes(1)
    await expect(finish()).resolves.toEqual({ kind: 'confirmed' })
    expect(exists()).toBe(false)
  },
)

test('keeps files after uncertain image removal and completes on confirmed image absence', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { interaction, ports, remove, finish, exists } = installed(temp.path)
  ports.imageEngine.remove.mockResolvedValueOnce('unproved').mockResolvedValueOnce('absent')
  await remove()
  await expect(finish()).resolves.toEqual({ kind: 'interrupted' })
  expect(ports.complete).not.toHaveBeenCalled()
  expect(exists()).toBe(true)

  await remove()
  await expect(finish()).resolves.toEqual({ kind: 'confirmed' })
  expect(interaction.ask).toHaveBeenCalledTimes(1)
  expect(exists()).toBe(false)
})

test('reopens after losing completion acknowledgement, then resumes only remaining effects', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { interaction, ports, remove, finish, exists } = installed(temp.path)
  ports.complete.mockResolvedValueOnce({ kind: 'unknown' })
  await remove()
  await expect(finish()).resolves.toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('remove-processing')
  expect(exists()).toBe(false)
  await expect(ports.readEnvironment()).resolves.toMatchObject({
    view: { environment: { state: 'removing' } },
  })
  ports.imageEngine.inspect.mockResolvedValue('absent')
  await remove()
  await expect(finish()).resolves.toEqual({ kind: 'confirmed' })
  expect(ports.imageEngine.remove).toHaveBeenCalledTimes(1)
  expect(interaction.ask).toHaveBeenCalledTimes(1)
  expect(ports.complete).toHaveBeenCalledTimes(2)
})

test('unavailable reopen after unacknowledged completion is not success', async () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { ports, remove, finish } = installed(temp.path)
  const unavailable = { kind: 'storage-unavailable', reason: 'not-open' } as const
  ports.complete.mockResolvedValueOnce({ kind: 'unknown' })
  ports.readAfterReopen.mockResolvedValueOnce(unavailable)
  await remove()
  await expect(finish()).resolves.toEqual(unavailable)
  expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('remove-processing')
  await expect(ports.readEnvironment()).resolves.toMatchObject({
    view: { environment: { state: 'removing' } },
  })
})
