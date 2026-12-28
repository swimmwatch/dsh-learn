import { describe, expect, it, vi } from 'vitest'

import type { ProcessingPairPlan } from '../../../packages/learn/src/host/materials/model/processing-eligibility.ts'
import { createProcessingAdmission } from '../../../packages/learn/src/host/materials/service/admit-processing-change.ts'
import { ProcessingAssetFailure } from '../../../packages/learn/src/host/materials/service/processing-asset-layout.ts'
import {
  createProcessingUpdate,
  inspectProcessingUpdate,
} from '../../../packages/learn/src/host/materials/service/update-processing.ts'
import { bindProcessingToolOperations } from '../../../packages/learn/src/host/materials/tools/processing-tool-dispatch.ts'

const previous = {
  slot: 'serving',
  state: 'partially-ready',
  versions: { vectorStore: '1.20.1', searchModel: 'b100', weights: 'weights-r1' },
} as const
const bytePin = {
  url: 'fixture-only',
  sha256: '0'.repeat(64),
  byteLength: 100,
  license: { id: 'fixture', url: 'fixture-only' },
}
const target = { os: 'linux', arch: 'x64', label: 'controlled' }
const vectorStorePin = { ...bytePin, target, version: '1.21.0' }
const plan: ProcessingPairPlan = {
  vectorStore: {
    installation: 'native',
    pin: vectorStorePin,
    requirements: [],
  },
  searchModel: {
    installation: 'native',
    pin: { ...bytePin, target, version: 'b100' },
    weights: { ...bytePin, version: 'weights-r1' },
    requirements: [],
  },
  minimumTotalMemoryBytes: 16,
  minimumFreeDiskBytes: 100,
}
const successor = {
  versions: { vectorStore: '1.21.0', searchModel: 'b100', weights: 'weights-r1' },
  eligibility: { state: 'not-installed', installation: plan, missingRequirements: [] },
} as const
const space = {
  downloadBytes: 100,
  stagedArtifactBytes: 200,
  currentDataBytes: 400,
  freeDiskBytes: 1_000,
}

type Ports = Parameters<typeof createProcessingUpdate>[0]
type Authority = Parameters<Parameters<Ports['withinProfile']>[0]>[0]
type Placement = Awaited<ReturnType<Ports['staging']['createStage']>>
const operation = { operationId: 'approved', previous, installation: plan, nextSlot: 'staged' }
const serving = {
  slot: 'serving',
  dataIdentity: 'old-directory',
  verify() {},
}
const staged = {
  slot: 'staged',
  dataIdentity: 'new-directory',
  verify() {},
}

/**
 * Fake acknowledged state, verified placement receipts and private scoped runtime calls.
 * @returns The production ports and independently observable effects.
 */
function updateFixture() {
  const events: string[] = []
  let state: 'pending' | 'switched' | 'stale' = 'pending'
  const locations = new Map<string, Placement>([['serving', serving]])
  const read = vi.fn<Authority['read']>(async () => {
    await Promise.resolve()
    return state === 'stale' ? { kind: 'stale' } : { kind: state, operation }
  })
  const switchTo = vi.fn<Authority['switchTo']>(async () => {
    await Promise.resolve()
    expect(state).toBe('pending')
    expect(locations.get('serving')).toBe(serving)
    expect(locations.get('staged')).toBe(staged)
    events.push('switch')
    state = 'switched'
    return { kind: 'confirmed' }
  })
  const rollBack = vi.fn<Authority['rollBack']>(async () => {
    await Promise.resolve()
    events.push('rollback')
    state = 'stale'
    return { kind: 'confirmed' }
  })
  const createStage = vi.fn<Ports['staging']['createStage']>((slot) => {
    events.push('stage')
    expect(slot).toBe('staged')
    locations.set('staged', staged)
    return Promise.resolve(staged)
  })
  const stageArtifact = vi.fn<Ports['staging']['stageArtifact']>((_place, artifact) => {
    events.push(`stage:${artifact.slot}`)
    return Promise.resolve({ kind: 'native', directory: `fixture-${artifact.slot}` })
  })
  const checkModel = vi.fn<Ports['staging']['checkModel']>().mockResolvedValue({
    state: 'ready',
    speed: { unit: 'search-text', seconds: 1 },
  })
  const stop = vi.fn<Ports['staging']['stop']>(({ slot }) => {
    events.push(`stop:${slot}`)
    return Promise.resolve(true)
  })
  const remove = vi.fn<Ports['staging']['remove']>(({ slot }) => {
    events.push(`remove:${slot}`)
    return Promise.resolve(locations.delete(slot))
  })
  const write = vi.fn(() => {
    events.push('write-new')
    expect(state).toBe('pending')
    expect(locations.get('serving')).toBe(serving)
    return Promise.resolve()
  })
  const destinationCount = vi.fn().mockResolvedValue(1)
  const query = vi.fn<ReturnType<Ports['staging']['destination']>['query']>(() => {
    events.push('search-new')
    return Promise.resolve([{ id: 'existing', score: 1 }])
  })
  const ports: Ports = {
    withinProfile: (work) => work({ read, switchTo, rollBack }),
    staging: {
      locate: (slot) => {
        const placement = locations.get(slot)
        return Promise.resolve(placement ? { kind: 'owned', placement } : { kind: 'absent' })
      },
      createStage,
      stageArtifact,
      checkModel,
      vectorStore: ({ slot }) => ({
        async withProcess(use, signal = new AbortController().signal) {
          events.push(`lease:${slot}`)
          const target = { host: '127.0.0.1' as const, port: slot === 'serving' ? 5101 : 5102 }
          return {
            kind: 'ok',
            value: await use({ ...target, isOwned: () => Promise.resolve(true) }, signal),
          }
        },
      }),
      source: () => ({
        collections: () =>
          Promise.resolve([{ name: 'confirmed', vectorSize: 2, configuration: {} }]),
        count: () => Promise.resolve(1),
        scroll: () =>
          Promise.resolve({
            points: [{ id: 'existing', vector: [1, 0], payload: null }],
            next: null,
          }),
      }),
      destination: () => ({
        create: () => Promise.resolve(),
        write,
        count: destinationCount,
        query,
      }),
      stop,
      remove,
    },
  }
  const setState = (next: typeof state) => {
    state = next
  }
  return {
    ports,
    events,
    locations,
    read,
    switchTo,
    rollBack,
    createStage,
    stageArtifact,
    checkModel,
    stop,
    remove,
    destinationCount,
    query,
    setState,
  }
}

describe('update admission inspection', () => {
  it.each([
    {
      prerequisite: 'disk shortage for two copies',
      candidate: successor,
      freeDiskBytes: 699,
      detail:
        'Free disk space for the new copy while keeping the current version, then retry the update.',
    },
    {
      prerequisite: 'no approved route for the pinned successor',
      candidate: { ...successor, eligibility: { ...successor.eligibility, installation: null } },
      freeDiskBytes: 1_000,
      detail:
        'Keep the current version. Retry only when an approved installation route is available for both pinned components.',
    },
  ])(
    'explains $prerequisite without asking to replace the ready pair',
    async ({ candidate, freeDiskBytes, detail }) => {
      const ready = {
        state: 'ready' as const,
        choice: 'accepted' as const,
        parts: [],
        pendingChange: null,
        freeableBytes: null,
        affectedCourses: [],
        updateAvailable: true,
      }
      const view = { available: [], selections: [], consents: [], environment: ready }
      const read = () => Promise.resolve({ kind: 'view' as const, view })
      const refuse = inspectProcessingUpdate({ ...previous, state: 'ready' }, candidate, {
        ...space,
        freeDiskBytes,
      })
      const decide = vi.fn()
      const change = createProcessingAdmission({
        inspect: () => Promise.resolve(refuse),
        withinProfile: (work, signal) => work(signal),
        writeConfirmation: vi.fn(),
        declineInstall: vi.fn(),
        decide,
        readAfterReopen: vi.fn(),
        readEnvironment: () => Promise.resolve({ kind: 'view', view: ready }),
        dispatch: vi.fn(),
      })
      const operations = bindProcessingToolOperations(
        { read, stop: read, change },
        { userQuestions: undefined, approval: undefined },
      )
      await expect(
        operations.environmentChange(
          { kind: 'update-processing' },
          {
            agent: { session: { id: 'tool-chat' } },
            callId: 'update',
            signal: new AbortController().signal,
          },
        ),
      ).rejects.toMatchObject({
        code: 'dsh-learn/precondition-failed',
        details: {
          failedChecks: [
            {
              code: 'environment-not-ready',
              detail,
              moduleIds: [],
              stepIds: [],
            },
          ],
        },
      })
      expect(decide).not.toHaveBeenCalled()
    },
  )

  it('distinguishes no source, no successor, and a newer pin with no proved route', () => {
    expect(inspectProcessingUpdate(null, successor, space)).toMatchObject({
      kind: 'precondition-failed',
      failedChecks: [{ code: 'environment-not-ready', moduleIds: [], stepIds: [] }],
    })
    expect(inspectProcessingUpdate(previous, null, space)).toEqual({ kind: 'already-applied' })
    const unproved = { ...successor, eligibility: { ...successor.eligibility, installation: null } }
    expect(inspectProcessingUpdate(previous, unproved, space)).toMatchObject({
      kind: 'precondition-failed',
      failedChecks: [{ code: 'environment-not-ready', moduleIds: [], stepIds: [] }],
    })
  })

  it('describes exact versions, incremental and two-copy cost before approval', () => {
    const offer = inspectProcessingUpdate(previous, successor, space)
    expect(offer).toMatchObject({
      kind: 'new',
      detail:
        'Qdrant: 1.20.1 → 1.21.0. Сервер модели: b100 → b100. Веса: weights-r1 → weights-r1. ' +
        'Загрузка: 100 байт. Две копии базы, оценка: 800 байт. Дополнительное место на время обновления: 700 байт. ' +
        'До проверки работает прежняя версия; точки переносятся без новых эмбеддингов.',
    })
    const unknownCost = inspectProcessingUpdate(previous, successor, {
      ...space,
      currentDataBytes: null,
    })
    expect(unknownCost.kind).toBe('new')
    if (unknownCost.kind === 'new')
      expect(unknownCost.detail).toContain('Две копии базы, оценка: неизвестно')
    expect(
      inspectProcessingUpdate(previous, successor, { ...space, freeDiskBytes: 699 }),
    ).toMatchObject({ kind: 'precondition-failed' })
  })

  it('does not offer a substitute and captures private pin changes in the consent basis', () => {
    const anotherPin = { ...vectorStorePin, sha256: '1'.repeat(64) }
    const anotherRoute = { ...plan.vectorStore, installation: 'native' as const, pin: anotherPin }
    const changedPlan = { ...plan, vectorStore: anotherRoute }
    const changed = {
      ...successor,
      eligibility: { ...successor.eligibility, installation: changedPlan },
    }
    const invalid = { ...successor, versions: { ...successor.versions, vectorStore: '9.0.0' } }

    const before = inspectProcessingUpdate(previous, successor, space)
    const after = inspectProcessingUpdate(previous, changed, space)

    expect(inspectProcessingUpdate(previous, invalid, space).kind).toBe('precondition-failed')
    expect(before.kind).toBe('new')
    expect(after.kind).toBe('new')
    if (before.kind !== 'new' || after.kind !== 'new') throw new Error('Expected two offers')
    expect(after.detail).toBe(before.detail)
    expect(after.basis).not.toBe(before.basis)
  })

  it('mentions the rebuild consequence of changed weights without promising to start it', () => {
    const earlier = { ...previous, versions: { ...successor.versions, weights: 'older-revision' } }
    const offer = inspectProcessingUpdate(earlier, successor, {
      ...space,
      currentDataBytes: Number.MAX_SAFE_INTEGER,
      freeDiskBytes: null,
    })
    expect(offer.kind).toBe('new')
    if (offer.kind !== 'new') throw new Error('Expected model update offer')
    expect(offer.detail).toContain('Для новой модели потребуется перестроить базы курсов.')
    expect(offer.detail).toContain('Две копии базы, оценка: неизвестно')
    expect(
      inspectProcessingUpdate({ ...previous, versions: successor.versions }, successor, space),
    ).toEqual({ kind: 'already-applied' })
  })
})

describe('acknowledged processing update', () => {
  it.each(['same', 'different'] as const)(
    'compares reconstructed update authority by value: %s',
    async (pinIdentity) => {
      const { ports, read, switchTo, remove } = updateFixture()
      const { url, sha256, target, version, byteLength, license } = vectorStorePin
      const exactPin = pinIdentity === 'same' ? sha256 : '1'.repeat(64)
      const reconstructed = {
        nextSlot: 'staged',
        previous: { versions: { ...previous.versions }, state: previous.state, slot: 'serving' },
        installation: {
          ...plan,
          vectorStore: {
            requirements: [],
            pin: { license, byteLength, version, target, sha256: exactPin, url },
            installation: 'native',
          },
        },
        operationId: 'approved',
      } as const
      read
        .mockResolvedValueOnce({ kind: 'pending', operation })
        .mockResolvedValueOnce({ kind: 'pending', operation: reconstructed })

      const result = await createProcessingUpdate(ports).run('approved')
      if (pinIdentity === 'same') {
        expect(result).toEqual({ kind: 'confirmed', retirement: 'retired' })
        expect(switchTo).toHaveBeenCalledOnce()
      } else {
        expect(result).toEqual({ kind: 'stale' })
        expect(switchTo).not.toHaveBeenCalled()
        expect(remove).not.toHaveBeenCalled()
      }
    },
  )

  it('only switches after staged checks and copied-data proof, then retires the earlier slot', async () => {
    const { ports, events, locations, stageArtifact, checkModel, switchTo } = updateFixture()
    const update = createProcessingUpdate(ports)

    await expect(update.run('approved')).resolves.toMatchObject({ kind: 'confirmed' })

    expect(events.filter((event) => !event.startsWith('lease:'))).toEqual([
      'stage',
      'stage:search-model',
      'stage:search-weights',
      'stage:vector-store',
      'write-new',
      'search-new',
      'switch',
      'stop:serving',
      'remove:serving',
    ])
    expect(stageArtifact).toHaveBeenCalledWith(
      staged,
      { kind: 'native', slot: 'vector-store', pin: { ...bytePin, target, version: '1.21.0' } },
      expect.any(AbortSignal),
    )
    expect(checkModel).toHaveBeenCalledBefore(switchTo)
    expect(events.filter((event) => event === 'lease:serving')).toHaveLength(4)
    expect(locations.has('serving')).toBe(false)
    expect(locations.get('staged')).toBe(staged)
  })

  it.each(['point-copy-mismatch', 'trial-search-mismatch'] as const)(
    'keeps the previous data when the staged store reports %s',
    async (reason) => {
      const { ports, events, locations, destinationCount, query, switchTo, rollBack } =
        updateFixture()
      if (reason === 'point-copy-mismatch') destinationCount.mockResolvedValue(0)
      else query.mockResolvedValue([{ id: 'foreign', score: 1 }])

      await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
        kind: 'confirmed',
      })

      expect(switchTo).not.toHaveBeenCalled()
      expect(rollBack).toHaveBeenCalledWith(operation, { part: 'vector-store', reason })
      expect(events.slice(-3)).toEqual(['stop:staged', 'remove:staged', 'rollback'])
      expect(locations.get('serving')).toBe(serving)
      expect(locations.has('staged')).toBe(false)
    },
  )

  it('drains an interrupted check before stopping and restoring the previous state', async () => {
    const { ports, events, locations, checkModel, stop, switchTo, rollBack } = updateFixture()
    const checking = Promise.withResolvers<AbortSignal>()
    const release = Promise.withResolvers<undefined>()
    checkModel.mockImplementationOnce(async (_place, _binary, _weights, signal) => {
      checking.resolve(signal)
      await release.promise
      events.push('check-drained')
      return { state: 'ready', speed: null }
    })
    const update = createProcessingUpdate(ports)
    const work = update.run('approved')
    const signal = await checking.promise

    expect(update.run('approved')).toBe(work)
    await expect(update.run('other-update')).resolves.toEqual({ kind: 'stale' })

    const stopped = update.stop('approved')
    expect(signal.aborted).toBe(true)
    expect(stop).not.toHaveBeenCalled()
    release.resolve(undefined)

    await expect(work).resolves.toEqual({ kind: 'ABORTED' })
    await expect(stopped).resolves.toEqual({ kind: 'confirmed' })
    await expect(update.stop('approved')).resolves.toEqual({ kind: 'stale' })
    expect(switchTo).not.toHaveBeenCalled()
    expect(rollBack).toHaveBeenCalledExactlyOnceWith(operation, null)
    expect(events.slice(-4)).toEqual(['check-drained', 'stop:staged', 'remove:staged', 'rollback'])
    expect(locations.get('serving')).toBe(serving)
  })

  it.each(['pending', 'switched'] as const)(
    'preserves both copies on unknown acknowledgement, then follows reopened %s authority',
    async (authoritativeState) => {
      const { ports, locations, switchTo, rollBack, stop, remove, setState } = updateFixture()
      switchTo.mockResolvedValueOnce({ kind: 'unknown' })
      const update = createProcessingUpdate(ports)

      await expect(update.run('approved')).resolves.toEqual({ kind: 'unknown' })
      expect(rollBack).not.toHaveBeenCalled()
      expect(stop).not.toHaveBeenCalled()
      expect(remove).not.toHaveBeenCalled()
      expect([...locations.keys()]).toEqual(['serving', 'staged'])

      setState(authoritativeState)
      await expect(createProcessingUpdate(ports).recover('approved')).resolves.toEqual({
        kind: 'confirmed',
      })
      const switched = authoritativeState === 'switched'
      expect([...locations.keys()]).toEqual([switched ? 'staged' : 'serving'])
      expect(remove).toHaveBeenCalledExactlyOnceWith(
        switched ? serving : staged,
        switched ? staged : serving,
      )
      expect(switchTo).toHaveBeenCalledTimes(1)
    },
  )

  it('retains the candidate if reopen cannot prove ownership or if its directory aliases current', async () => {
    const { ports, locations, stop, remove, rollBack } = updateFixture()
    locations.set('staged', { ...staged, dataIdentity: 'old-directory' })
    const update = createProcessingUpdate(ports)

    await expect(update.recover('approved')).resolves.toEqual({ kind: 'stop-unconfirmed' })
    vi.spyOn(ports.staging, 'locate').mockResolvedValueOnce({ kind: 'unproved' })
    await expect(update.recover('approved')).resolves.toEqual({ kind: 'stop-unconfirmed' })

    expect(stop).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(rollBack).not.toHaveBeenCalled()
    expect([...locations.keys()]).toEqual(['serving', 'staged'])
  })

  it('refuses to publish a successor whose physical placement changed after copied-data proof', async () => {
    const { ports, locations, switchTo, remove, query } = updateFixture()
    query.mockImplementationOnce(() => {
      locations.set('staged', { ...staged, dataIdentity: 'unverified-replacement' })
      return Promise.resolve([{ id: 'existing', score: 1 }])
    })

    await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
      kind: 'stop-unconfirmed',
    })

    expect(switchTo).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(locations.get('serving')).toBe(serving)
  })

  it('never rolls back a switch acknowledged after stop or removes the old data without proven exit', async () => {
    const { ports, locations, switchTo, rollBack, stop, remove, setState } = updateFixture()
    const deciding = Promise.withResolvers<AbortSignal>()
    const ack = Promise.withResolvers<undefined>()
    switchTo.mockImplementationOnce(async (_operation, _proof, signal) => {
      deciding.resolve(signal)
      await ack.promise
      setState('switched')
      return { kind: 'confirmed' }
    })
    stop.mockResolvedValueOnce(false)
    const update = createProcessingUpdate(ports)
    const work = update.run('approved')
    const decisionSignal = await deciding.promise

    const stopping = update.stop('approved')
    expect(decisionSignal.aborted).toBe(true)
    ack.resolve(undefined)

    await expect(work).resolves.toEqual({ kind: 'confirmed', retirement: 'retained' })
    await expect(stopping).resolves.toMatchObject({ kind: 'confirmed' })
    expect(rollBack).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(stop).toHaveBeenCalledExactlyOnceWith(serving)
    expect([...locations.keys()]).toEqual(['serving', 'staged'])
    await expect(update.stop('approved')).resolves.toEqual({ kind: 'stale' })
    await expect(update.run('approved')).resolves.toEqual({ kind: 'stale' })
  })

  it('does not prepare or remove anything without the matching decided operation', async () => {
    const { ports, createStage, rollBack, stop, remove } = updateFixture()
    const update = createProcessingUpdate(ports)

    await expect(update.run('other-update')).resolves.toEqual({ kind: 'stale' })
    await expect(update.stop('other-update')).resolves.toEqual({ kind: 'stale' })

    expect(createStage).not.toHaveBeenCalled()
    expect(stop).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(rollBack).not.toHaveBeenCalled()
  })

  it.each([true, false])(
    'does not switch after a definite failed write; can retire staged: %s',
    async (canRetire) => {
      const { ports, locations, switchTo, rollBack, stop } = updateFixture()
      switchTo.mockResolvedValueOnce({ kind: 'write-failed', reason: 'disk-full' })
      stop.mockResolvedValueOnce(canRetire)

      const result = await createProcessingUpdate(ports).run('approved')

      expect(result.kind).toBe(canRetire ? 'write-failed' : 'stop-unconfirmed')
      expect(locations.get('serving')).toBe(serving)
      expect(locations.has('staged')).toBe(!canRetire)
      expect(rollBack).toHaveBeenCalledTimes(canRetire ? 1 : 0)
    },
  )

  it('abandons unpublished staging if the authoritative operation changes or cannot be read', async () => {
    const changed = updateFixture()
    changed.read
      .mockResolvedValueOnce({ kind: 'pending', operation })
      .mockResolvedValueOnce({ kind: 'pending', operation: { ...operation, nextSlot: 'other' } })
    const unreadable = updateFixture()
    unreadable.read
      .mockResolvedValueOnce({ kind: 'pending', operation })
      .mockResolvedValueOnce({ kind: 'storage-unavailable', reason: 'not-open' })

    await expect(createProcessingUpdate(changed.ports).run('approved')).resolves.toEqual({
      kind: 'stale',
    })
    await expect(createProcessingUpdate(unreadable.ports).run('approved')).resolves.toEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    expect(changed.switchTo).not.toHaveBeenCalled()
    expect(unreadable.switchTo).not.toHaveBeenCalled()
    expect(changed.remove).not.toHaveBeenCalled()
    expect(unreadable.remove).not.toHaveBeenCalled()
  })

  it('uses the exact qualified container digest when it is already part of the approved pair', async () => {
    const { ports, read, stageArtifact, switchTo } = updateFixture()
    const imageDigest = `sha256:${'a'.repeat(64)}`
    const container = {
      ...plan,
      vectorStore: {
        installation: 'container',
        pin: {
          ...bytePin,
          reference: `fixture@${imageDigest}`,
          target: 'fixture',
          version: '1.21.0',
        },
        requirements: [],
      },
    } satisfies ProcessingPairPlan
    read.mockResolvedValue({
      kind: 'pending',
      operation: { ...operation, installation: container },
    })
    stageArtifact.mockImplementation((_, route) =>
      route.kind === 'container'
        ? Promise.resolve({ kind: 'container', directory: 'fixture-vector-image', imageDigest })
        : Promise.resolve({ kind: 'native', directory: 'fixture-model-binary' }),
    )

    await expect(createProcessingUpdate(ports).run('approved')).resolves.toMatchObject({
      kind: 'confirmed',
    })

    expect(stageArtifact).toHaveBeenLastCalledWith(
      staged,
      { kind: 'container', slot: 'vector-store', imageDigest },
      expect.any(AbortSignal),
    )
    expect(switchTo).toHaveBeenCalledTimes(1)
  })

  it.each([
    [{ state: 'loading' }, 'processor-unavailable'],
    [{ state: 'unavailable', reason: 'model-mismatch' }, 'model-mismatch'],
  ] as const)(
    'reports an unchecked model and keeps the previous pair: %j',
    async (check, reason) => {
      const { ports, locations, checkModel, rollBack, switchTo } = updateFixture()
      checkModel.mockResolvedValueOnce(check)

      await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
        kind: 'confirmed',
      })

      expect(rollBack).toHaveBeenCalledWith(operation, { part: 'search-model', reason })
      expect(switchTo).not.toHaveBeenCalled()
      expect([...locations.keys()]).toEqual(['serving'])
    },
  )

  it('records a verified-artifact failure on its staged part without exposing the private error', async () => {
    const upload = updateFixture()
    const generic = updateFixture()
    upload.stageArtifact.mockRejectedValueOnce(new ProcessingAssetFailure('disk-full'))
    generic.stageArtifact.mockRejectedValueOnce(new Error('private diagnostic'))

    await createProcessingUpdate(upload.ports).run('approved')
    await createProcessingUpdate(generic.ports).run('approved')

    expect(upload.rollBack).toHaveBeenCalledWith(operation, {
      part: 'search-model',
      reason: 'disk-full',
    })
    expect(generic.rollBack).toHaveBeenCalledWith(operation, {
      part: 'search-model',
      reason: 'processor-unavailable',
    })
  })

  it.each(['failed', 'cancelled', 'foreign'] as const)(
    'does not migrate through a %s vector process',
    async (outcome) => {
      const { ports, rollBack, switchTo } = updateFixture()
      const collectionPort = vi.spyOn(ports.staging, 'source')
      const destinationPort = vi.spyOn(ports.staging, 'destination')
      vi.spyOn(ports.staging, 'vectorStore').mockReturnValue({
        async withProcess(use, signal = new AbortController().signal) {
          if (outcome === 'failed') return { kind: 'failed', reason: 'free-memory' }
          if (outcome === 'cancelled') return { kind: 'cancelled' }
          const foreign = {
            host: '127.0.0.1' as const,
            port: 5102,
            isOwned: () => Promise.resolve(false),
          }
          return { kind: 'ok', value: await use(foreign, signal) }
        },
      })
      const reason = {
        failed: 'free-memory',
        cancelled: 'cancelled',
        foreign: 'ownership-unproven',
      }[outcome]

      await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
        kind: 'confirmed',
      })

      expect(collectionPort).not.toHaveBeenCalled()
      expect(destinationPort).not.toHaveBeenCalled()
      expect(switchTo).not.toHaveBeenCalled()
      expect(rollBack).toHaveBeenCalledWith(operation, { part: 'vector-store', reason })
    },
  )

  it('refuses to stage into an occupied successor or without a proved source', async () => {
    const occupied = updateFixture()
    const sourceUnproved = updateFixture()
    occupied.locations.set('staged', { ...serving, slot: 'staged' })
    vi.spyOn(sourceUnproved.ports.staging, 'locate').mockResolvedValueOnce({ kind: 'unproved' })

    await expect(createProcessingUpdate(occupied.ports).run('approved')).resolves.toEqual({
      kind: 'stop-unconfirmed',
    })
    await expect(createProcessingUpdate(sourceUnproved.ports).run('approved')).resolves.toEqual({
      kind: 'confirmed',
    })

    expect(occupied.createStage).not.toHaveBeenCalled()
    expect(occupied.remove).not.toHaveBeenCalled()
    expect(sourceUnproved.createStage).not.toHaveBeenCalled()
    expect(sourceUnproved.rollBack).toHaveBeenCalledWith(operation, {
      part: 'vector-store',
      reason: 'ownership-unproven',
    })
  })

  it.each([
    { ...staged, slot: 'not-this-update' },
    { ...staged, dataIdentity: '' },
    { ...staged, dataIdentity: 'old-directory' },
  ])(
    'does not stage artifacts when a new reservation lacks separate ownership: %o',
    async (placement) => {
      const { ports, createStage, locations, stageArtifact, remove } = updateFixture()
      createStage.mockImplementationOnce(() => {
        locations.set('staged', placement)
        return Promise.resolve(placement)
      })

      await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
        kind: 'stop-unconfirmed',
      })

      expect(stageArtifact).not.toHaveBeenCalled()
      expect(remove).not.toHaveBeenCalled()
      expect(locations.get('serving')).toBe(serving)
    },
  )

  it.each(['unproved', 'replaced', 'unreadable'] as const)(
    'does not remove an obsolete slot if current becomes %s during teardown',
    async (condition) => {
      const { ports, locations, stop, remove, rollBack } = updateFixture()
      locations.set('staged', staged)
      stop.mockImplementationOnce(() => {
        if (condition === 'unproved') locations.delete('serving')
        if (condition === 'replaced')
          locations.set('serving', { ...serving, dataIdentity: 'replacement' })
        if (condition === 'unreadable')
          vi.spyOn(ports.staging, 'locate').mockRejectedValueOnce(new Error('private data'))
        return Promise.resolve(true)
      })

      await expect(createProcessingUpdate(ports).recover('approved')).resolves.toEqual({
        kind: 'stop-unconfirmed',
      })

      expect(stop).toHaveBeenCalledExactlyOnceWith(staged)
      expect(remove).not.toHaveBeenCalled()
      expect(rollBack).not.toHaveBeenCalled()
    },
  )

  it('never rolls back by retiring the current slot, even if a pending record names it twice', async () => {
    const { ports, read, stop, remove, rollBack } = updateFixture()
    read.mockResolvedValue({ kind: 'pending', operation: { ...operation, nextSlot: 'serving' } })

    await expect(createProcessingUpdate(ports).recover('approved')).resolves.toEqual({
      kind: 'stop-unconfirmed',
    })

    expect(stop).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(rollBack).not.toHaveBeenCalled()
  })

  it('does not switch if the serving proof becomes unreadable between copy and final commit', async () => {
    const { ports, query, switchTo, remove } = updateFixture()
    query.mockImplementationOnce(() => {
      vi.spyOn(ports.staging, 'locate').mockRejectedValueOnce(new Error('private identity'))
      return Promise.resolve([{ id: 'existing', score: 1 }])
    })

    await expect(createProcessingUpdate(ports).run('approved')).resolves.toEqual({
      kind: 'stop-unconfirmed',
    })

    expect(switchTo).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
  })
})
