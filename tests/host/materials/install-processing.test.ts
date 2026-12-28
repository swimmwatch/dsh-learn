import {
  link,
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  rename,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it, vi } from 'vitest'

import type { ProcessingPairPlan } from '../../../packages/learn/src/host/materials/model/processing-eligibility.ts'
import { projectProcessorsView } from '../../../packages/learn/src/host/materials/model/processors-view.ts'
import {
  createProcessingInstall,
  type ProcessingInstallEffect,
  type ProcessingInstallPorts,
  type ProcessingInstallSnapshot,
  resumeProcessingInstall,
} from '../../../packages/learn/src/host/materials/service/install-processing.ts'
import type { ProcessingPartInstallPorts } from '../../../packages/learn/src/host/materials/service/processing-part-install.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const pin = {
  url: 'https://artifacts.example.invalid/archive',
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  byteLength: 3,
  license: { id: 'Apache-2.0', url: 'https://artifacts.example.invalid/license' },
  target: { os: 'linux', arch: 'x64', label: 'controlled' },
}
const plan: ProcessingPairPlan = {
  vectorStore: { installation: 'native', pin: { ...pin, version: 'v1' }, requirements: [] },
  searchModel: {
    installation: 'native',
    pin: { ...pin, version: 'b2', url: 'https://artifacts.example.invalid/model' },
    weights: { ...pin, version: 'w3', url: 'https://artifacts.example.invalid/weights' },
    requirements: [],
  },
  minimumTotalMemoryBytes: 123,
  minimumFreeDiskBytes: 42,
}
const effect = {
  operationId: 'install-1',
  basis: 'exact-pair',
  plan,
} satisfies ProcessingInstallEffect
const PARTIAL_CONTENT = 206

async function* archiveMember() {
  yield await Promise.resolve(new TextEncoder().encode('controlled library'))
}

/**
 * Expose actual staging with inert bytes and the existing profile ordering seam.
 * @param path Private fixture directory, never a real processing environment.
 * @returns The install owner and observable typed adapters.
 */
function fixture(path: string) {
  const steps: string[] = []
  const opening = new AbortController()
  const queue = new CourseWriteQueue()
  let state: ProcessingInstallSnapshot = {
    choice: 'accepted',
    state: 'installing',
    authorization: { basis: 'exact-pair' },
    pending: { kind: 'install', operationId: 'install-1' },
    parts: {},
  }
  const check = vi.fn<PartRuntime['check']>().mockResolvedValue({ state: 'ready', speed: null })
  const stop = vi.fn<PartRuntime['stop']>().mockResolvedValue({ kind: 'ok', value: undefined })
  const persist: ProcessingInstallPorts['recordPart'] = (_effect, part) => {
    if (part.state !== 'staged') steps.push(`write:${part.part}:${part.state}`)
    state = { ...state, parts: { ...state.parts, [part.part]: part } }
    return Promise.resolve({ kind: 'confirmed' })
  }
  const finalize: ProcessingInstallPorts['finish'] = (_effect, next) => {
    steps.push(`finish:${next}`)
    state = { ...state, state: next, pending: null }
    return Promise.resolve({ kind: 'confirmed' })
  }
  const parts = {
    profile: { path, verify() {} },
    staging: {
      installImage: vi.fn<NonNullable<ProcessingPartInstallPorts['staging']['installImage']>>(
        ({ imageDigest }) => Promise.resolve({ imageDigest }),
      ),
      progress: vi.fn<(bytes: number) => void>(),
      transport: vi.fn(async (request: Request) => {
        steps.push(`stage:${new URL(request.url).pathname}`)
        return await Promise.resolve(new Response('abc'))
      }),
      async *readArchive(source: AsyncIterable<Uint8Array>) {
        yield await Promise.resolve({ kind: 'directory', path: 'lib' } as const)
        yield await Promise.resolve({
          kind: 'file',
          path: 'lib/backend',
          executable: false,
          bytes: archiveMember(),
        } as const)
        yield await Promise.resolve({
          kind: 'file',
          path: 'program',
          executable: true,
          bytes: source,
        } as const)
      },
    },
    openProcess: vi.fn<ProcessingPartInstallPorts['openProcess']>((input) => ({
      check: async (signal) => {
        steps.push(`check:${input.part}`)
        if (input.artifacts.program.kind === 'native') {
          expect(await readFile(join(input.artifacts.program.directory, 'program'), 'utf8')).toBe(
            'abc',
          )
        }
        if (input.part === 'search-model') {
          expect(
            await readFile(join(input.artifacts.weights.directory, 'weights.gguf'), 'utf8'),
          ).toBe('abc')
        }
        return check(signal)
      },
      stop: () => {
        steps.push(`stop:${input.part}`)
        return stop()
      },
    })),
  } satisfies ProcessingPartInstallPorts
  const ports = {
    withinProfile: queue.withinProfile.bind(queue),
    read: vi.fn<ProcessingInstallPorts['read']>(() =>
      Promise.resolve({ kind: 'current', snapshot: state }),
    ),
    recordPart: vi.fn(persist),
    finish: vi.fn(finalize),
    readAfterReopen: vi
      .fn<ProcessingInstallPorts['readAfterReopen']>()
      .mockResolvedValue({ kind: 'read' }),
  } satisfies ProcessingInstallPorts
  return {
    owner: createProcessingInstall(ports, parts, opening.signal),
    state: () => state,
    setSnapshot: (snapshot: ProcessingInstallSnapshot) => {
      state = snapshot
    },
    steps,
    ports,
    parts,
    check,
    stop,
    opening,
    persist,
    finalize,
  }
}

type PartRuntime = ReturnType<ProcessingPartInstallPorts['openProcess']>

it('stages and checks one exact part at a time, acknowledging both before ready', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, steps, ports } = fixture(temp.path)
  expect(await owner.start(effect)).toEqual({ kind: 'confirmed' })
  expect(steps).toEqual([
    'stage:/archive',
    'check:vector-store',
    'write:vector-store:ready',
    'stage:/model',
    'stage:/weights',
    'check:search-model',
    'write:search-model:ready',
    'finish:ready',
  ])
  expect(state()).toMatchObject({
    state: 'ready',
    pending: null,
    parts: {
      'vector-store': {
        state: 'ready',
        basis: 'exact-pair',
        installation: 'native',
        version: 'v1',
      },
      'search-model': {
        state: 'ready',
        basis: 'exact-pair',
        installation: 'native',
        version: 'b2',
      },
    },
  })
  expect(ports.finish).toHaveBeenCalledExactlyOnceWith(
    { operationId: 'install-1', basis: 'exact-pair' },
    'ready',
    expect.any(AbortSignal),
  )
})

it('resumes only the exact authorized pair, keeping the checked store and compatible partial model bytes', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, parts, steps, setSnapshot } = fixture(temp.path)
  const responses = parts.staging.transport
  responses
    .mockResolvedValueOnce(new Response('abc'))
    .mockResolvedValueOnce(new Response('a'))
    .mockResolvedValueOnce(
      new Response('bc', { status: PARTIAL_CONTENT, headers: { 'Content-Range': 'bytes 1-2/3' } }),
    )

  const stopping = Promise.withResolvers<Awaited<ReturnType<typeof owner.stop>>>()
  parts.staging.progress.mockImplementation((bytes) => {
    if (bytes === 1) stopping.resolve(owner.stop('install-1'))
  })
  expect(await owner.start(effect)).toEqual({ kind: 'ABORTED' })
  expect(await stopping.promise).toEqual({ kind: 'confirmed' })
  expect(state()).toMatchObject({
    state: 'stopped',
    pending: null,
    parts: { 'vector-store': { state: 'ready' } },
  })
  expect(steps).toEqual(['check:vector-store', 'write:vector-store:ready', 'finish:stopped'])

  const eligible = { basis: 'exact-pair', plan }
  expect(resumeProcessingInstall({ ...state(), state: 'ready' }, eligible)).toBeUndefined()
  expect(resumeProcessingInstall({ ...state(), choice: 'declined' }, eligible)).toBeUndefined()
  expect(
    resumeProcessingInstall(
      { ...state(), pending: { kind: 'remove', operationId: 'removal' } },
      eligible,
    ),
  ).toBeUndefined()
  expect(resumeProcessingInstall(state(), null)).toBeUndefined()
  expect(resumeProcessingInstall(state(), { ...eligible, basis: 'changed-pair' })).toBeUndefined()
  const resume = resumeProcessingInstall(state(), eligible)
  expect(resume).toEqual({ kind: 'resume', basis: 'exact-pair', plan: eligible })
  if (!resume) throw new Error('Expected the recorded authorization to resume')
  parts.staging.progress.mockReset()
  setSnapshot({
    ...state(),
    state: 'installing',
    pending: { kind: 'install', operationId: 'install-2' },
  })
  expect(await owner.start({ ...resume.plan, operationId: 'install-2' })).toEqual({
    kind: 'confirmed',
  })
  expect(
    responses.mock.calls.map(([request]) => [
      new URL(request.url).pathname,
      request.headers.get('Range'),
    ]),
  ).toEqual([
    ['/archive', null],
    ['/model', null],
    ['/model', 'bytes=1-2'],
    ['/weights', null],
  ])
  expect(steps.slice(3)).toEqual([
    'stage:/weights',
    'check:search-model',
    'write:search-model:ready',
    'finish:ready',
  ])
})

const resumedExecutables = {
  retained: 'ready',
  replaced: 'ownership',
  'replaced-executable': 'integrity',
  'aliased-executable': 'ownership',
  'missing-content-proof': 'integrity',
  missing: 'ownership',
  'foreign-path': 'ownership',
  'different-pin': 'integrity',
} as const

function resumeSnapshot(
  settled: ProcessingInstallSnapshot,
  placement: string,
  profilePath: string,
): ProcessingInstallSnapshot {
  const model = settled.parts['search-model']
  const receipt = model?.stages['search-model']
  if (!model || !receipt) throw new Error('Expected the published executable receipt')
  let stored = receipt
  if (placement === 'foreign-path')
    stored = { ...receipt, asset: { ...receipt.asset, directory: join(profilePath, 'foreign') } }
  if (placement === 'different-pin') stored = { ...receipt, sha256: '1'.repeat(64) }
  if (placement === 'missing-content-proof') {
    const { asset, identity, sha256 } = receipt
    stored = { asset, identity, ...(sha256 && { sha256 }) }
  }
  return {
    ...settled,
    parts: { ...settled.parts, 'search-model': { ...model, stages: { 'search-model': stored } } },
    state: 'installing',
    pending: { kind: 'install', operationId: 'install-2' },
  }
}

async function changePublishedExecutable(profile: string, directory: string, scenario: string) {
  if (scenario === 'replaced' || scenario === 'missing') {
    await rename(directory, join(profile, 'displaced'))
    if (scenario === 'replaced') await mkdir(directory)
  }
  if (scenario === 'replaced-executable') {
    const executable = join(directory, 'program')
    await rename(executable, join(profile, 'original-executable'))
    await writeFile(executable, 'abc', { mode: 0o700 })
  }
  if (scenario === 'aliased-executable')
    await link(join(directory, 'program'), join(directory, 'program-alias'))
}

it.each(Object.entries(resumedExecutables))(
  'stops between model assets and resumes only a %s verified executable',
  async (placement, outcome) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
    const { owner, state, parts, ports, opening, setSnapshot } = fixture(temp.path)
    const downloadingWeights = Promise.withResolvers<null>()
    const release = Promise.withResolvers<null>()
    const transport = parts.staging.transport
    transport
      .mockResolvedValueOnce(new Response('abc'))
      .mockResolvedValueOnce(new Response('abc'))
      .mockImplementationOnce(async () => {
        downloadingWeights.resolve(null)
        await release.promise
        return new Response('abc')
      })

    const working = owner.start(effect)
    await downloadingWeights.promise
    const stopping = owner.stop(effect.operationId)
    release.resolve(null)
    await expect(working).resolves.toEqual({ kind: 'ABORTED' })
    await expect(stopping).resolves.toEqual({ kind: 'confirmed' })
    const slot = join(temp.path, 'processing-environment', 'search-model')
    const [stage] = (await readdir(slot)).filter((name) => name.startsWith('asset-'))
    if (!stage) throw new Error('The model executable was not published before the weights')
    const directory = join(slot, stage, 'files')
    expect(await readFile(join(directory, 'program'), 'utf8')).toBe('abc')
    expect(await readdir(join(slot, 'downloads'))).toEqual(['.dsh-learn-owner'])
    await changePublishedExecutable(temp.path, directory, placement)

    const settled = structuredClone(state())
    expect(settled.parts['search-model']).toMatchObject({
      state: 'staged',
      stages: { 'search-model': { asset: { directory } } },
    })
    expect(resumeProcessingInstall(settled, { plan, basis: effect.basis })?.kind).toBe('resume')
    setSnapshot(resumeSnapshot(settled, placement, temp.path))
    const resumed = createProcessingInstall(ports, parts, opening.signal)
    await expect(resumed.start({ ...effect, operationId: 'install-2' })).resolves.toEqual({
      kind: 'confirmed',
    })
    expect(transport.mock.calls.map(([request]) => new URL(request.url).pathname)).toEqual(
      placement === 'retained'
        ? ['/archive', '/model', '/weights', '/weights']
        : ['/archive', '/model', '/weights'],
    )
    if (placement === 'retained') {
      expect(parts.openProcess.mock.calls.map(([input]) => input.part)).toEqual([
        'vector-store',
        'search-model',
      ])
      expect(parts.openProcess.mock.lastCall?.[0].artifacts.program.directory).toBe(directory)
      expect(state().state).toBe('ready')
    } else {
      expect(parts.openProcess).toHaveBeenCalledOnce()
      expect(state().parts['search-model']).toMatchObject({ state: 'failed', reason: outcome })
    }
    if (placement === 'replaced-executable') {
      expect(await readFile(join(temp.path, 'original-executable'), 'utf8')).toBe('abc')
      expect(await readFile(join(directory, 'program'), 'utf8')).toBe('abc')
    }
    expect((await readdir(slot)).filter((name) => name.startsWith('asset-'))).toEqual([stage])
  },
)

it('does not launch or delete weights changed in place after verified publication', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, parts, ports, persist } = fixture(temp.path)
  let published: string | undefined
  ports.recordPart.mockImplementation(async (...args) => {
    const [, record] = args
    const outcome = await persist(...args)
    const weights = record.stages['search-weights']
    if (record.state === 'staged' && weights) {
      published = join(weights.asset.directory, 'weights.gguf')
      await writeFile(published, 'xyz')
    }
    return outcome
  })

  await expect(owner.start(effect)).resolves.toEqual({ kind: 'confirmed' })
  expect(parts.openProcess.mock.calls.map(([input]) => input.part)).toEqual(['vector-store'])
  expect(state().parts['search-model']).toMatchObject({ state: 'failed', reason: 'integrity' })
  if (!published) throw new Error('Weights were not published')
  expect(await readFile(published, 'utf8')).toBe('xyz')
})

it('cannot attest changed bytes as verified merely because the archive was verified', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, parts } = fixture(temp.path)
  const readArchive = parts.staging.readArchive.bind(parts.staging)
  let decoded = 0
  parts.staging.readArchive = async function* (source) {
    yield* readArchive(source)
    decoded += 1
    if (decoded !== 2) return
    // The staging owner has finished writing this member, but has not yet published its directory.
    const root = join(temp.path, 'processing-environment', 'search-model')
    const asset = (await readdir(root)).find((name) => name.startsWith('asset-'))
    if (!asset) throw new Error('Expected the model program to be staged')
    await writeFile(join(root, asset, 'pending', 'lib', 'backend'), 'unverified library')
  }

  await expect(owner.start(effect)).resolves.toEqual({ kind: 'confirmed' })
  expect(parts.openProcess.mock.calls.map(([input]) => input.part)).toEqual(['vector-store'])
  expect(state().parts['search-model']).toMatchObject({ state: 'failed', reason: 'integrity' })
})

it('does not start a native transfer without the required archive reader', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { state, parts, ports, opening } = fixture(temp.path)
  const { transport } = parts.staging
  const owner = createProcessingInstall(ports, { ...parts, staging: { transport } }, opening.signal)

  await expect(owner.start(effect)).resolves.toEqual({ kind: 'confirmed' })
  expect(state().parts).toMatchObject({
    'vector-store': { state: 'failed', reason: 'transfer-unavailable' },
    'search-model': { state: 'failed', reason: 'transfer-unavailable' },
  })
  expect(transport).not.toHaveBeenCalled()
  expect(parts.openProcess).not.toHaveBeenCalled()
})

it('does not turn a verified transfer or a single checked part into semantic readiness', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, check, steps } = fixture(temp.path)
  check.mockResolvedValueOnce({ state: 'unavailable', reason: 'free-memory' })
  check.mockResolvedValueOnce({ state: 'ready', speed: { unit: 'search-text', seconds: 0.125 } })
  expect(await owner.start(effect)).toEqual({ kind: 'confirmed' })
  const current = state()
  expect(current).toMatchObject({
    state: 'partially-ready',
    pending: null,
    parts: {
      'vector-store': { state: 'failed', reason: 'free-memory' },
      'search-model': { state: 'ready', speed: [{ unit: 'search-text', seconds: 0.125 }] },
    },
  })
  expect(steps.slice(0, 4)).toEqual([
    'stage:/archive',
    'check:vector-store',
    'stop:vector-store',
    'write:vector-store:failed',
  ])

  const model = current.parts['search-model']
  if (model?.state !== 'ready') throw new Error('Expected the model check to be acknowledged')
  const { available } = projectProcessorsView({
    lastCheck: {
      state: 'partially-ready',
      choice: 'accepted',
      pendingChange: null,
      checkedAt: '2026-12-28T00:00:00Z',
      parts: [
        {
          part: 'search-model',
          state: model.state,
          version: model.version,
          installation: model.installation,
          speed: model.speed,
          modelName: null,
          sizeBytes: null,
          downloadedBytes: null,
          missingRequirements: [],
          reason: null,
        },
      ],
    },
    eligibility: { kind: 'ineligible', missingRequirements: ['Пара недоступна'] },
    cloudOptions: [],
    selections: [],
    consents: [],
  })
  expect(available.find(({ processingKind }) => processingKind === 'search-data')).toMatchObject({
    ready: false,
  })
})

it('drains an unacknowledged process before Stop and rejects its late readiness', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, check, stop, steps, ports } = fixture(temp.path)
  const checking = Promise.withResolvers<AbortSignal>()
  const checked = Promise.withResolvers<Awaited<ReturnType<PartRuntime['check']>>>()
  const draining = Promise.withResolvers<undefined>()
  const drained = Promise.withResolvers<Awaited<ReturnType<PartRuntime['stop']>>>()
  check.mockImplementationOnce((signal) => {
    checking.resolve(signal)
    return checked.promise
  })
  stop.mockImplementationOnce(() => {
    draining.resolve(undefined)
    return drained.promise
  })
  const working = owner.start(effect)
  const signal = await checking.promise
  const stopping = owner.stop('install-1')
  const repeated = owner.stop('install-1')
  expect(signal.aborted).toBe(true)
  checked.resolve({ state: 'ready', speed: null })
  await draining.promise
  expect(ports.finish).not.toHaveBeenCalled()
  expect(state().parts).toMatchObject({ 'vector-store': { state: 'staged' } })
  drained.resolve({ kind: 'ok', value: undefined })
  expect(await working).toEqual({ kind: 'ABORTED' })
  expect(await Promise.all([stopping, repeated])).toEqual([
    { kind: 'confirmed' },
    { kind: 'confirmed' },
  ])
  expect(steps).toEqual([
    'stage:/archive',
    'check:vector-store',
    'stop:vector-store',
    'finish:stopped',
  ])
})

it('preserves a check whose in-flight acknowledgement wins, without starting the next part', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, steps, persist } = fixture(temp.path)
  const entered = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<undefined>()
  ports.recordPart.mockImplementationOnce(persist).mockImplementationOnce(async (...args) => {
    entered.resolve(undefined)
    await release.promise
    return persist(...args)
  })
  const working = owner.start(effect)
  await entered.promise
  const stopping = owner.stop('install-1')
  release.resolve(undefined)
  expect(await working).toEqual({ kind: 'ABORTED' })
  expect(await stopping).toEqual({ kind: 'confirmed' })
  expect(steps).toEqual([
    'stage:/archive',
    'check:vector-store',
    'write:vector-store:ready',
    'finish:stopped',
  ])
  expect(state()).toMatchObject({
    state: 'stopped',
    pending: null,
    parts: { 'vector-store': { state: 'ready' } },
  })
})

it.each([
  { boundary: 'weights-stage', cannotReopen: false },
  { boundary: 'part', cannotReopen: false },
  { boundary: 'aggregate', cannotReopen: true },
] as const)(
  'leaves a lost $boundary acknowledgement to reopen without repeating effects',
  async ({ boundary, cannotReopen }) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
    const { owner, state, ports, parts, stop, persist } = fixture(temp.path)
    if (boundary === 'weights-stage')
      ports.recordPart
        .mockImplementationOnce(persist)
        .mockImplementationOnce(persist)
        .mockImplementationOnce(persist)
        .mockResolvedValueOnce({ kind: 'unknown' })
    else if (boundary === 'part')
      ports.recordPart.mockImplementationOnce(persist).mockResolvedValueOnce({ kind: 'unknown' })
    else ports.finish.mockResolvedValueOnce({ kind: 'unknown' })
    if (cannotReopen)
      ports.readAfterReopen.mockResolvedValueOnce({
        kind: 'storage-unavailable',
        reason: 'not-open',
      })
    expect(await owner.start(effect)).toEqual(
      cannotReopen
        ? { kind: 'storage-unavailable', reason: 'not-open' }
        : { kind: 'TOOL_OUTCOME_UNKNOWN' },
    )
    expect(await owner.start(effect)).toEqual({ kind: 'stale' })
    expect(await owner.stop('install-1')).toEqual({ kind: 'stop-unconfirmed' })
    expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('install-processing')
    expect(parts.openProcess).toHaveBeenCalledTimes(boundary === 'aggregate' ? 2 : 1)
    expect(ports.finish).toHaveBeenCalledTimes(boundary === 'aggregate' ? 1 : 0)
    expect(stop).not.toHaveBeenCalled()
    expect(state().pending).toEqual({ kind: 'install', operationId: 'install-1' })
  },
)

it('keeps a published asset pending until its known unwritten stage can be acknowledged', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, parts } = fixture(temp.path)
  const unwritten = { kind: 'write-failed', reason: 'disk-full' } as const
  ports.recordPart.mockResolvedValueOnce(unwritten).mockResolvedValueOnce(unwritten)

  expect(await owner.start(effect)).toEqual(unwritten)
  expect(await owner.stop(effect.operationId)).toEqual(unwritten)
  expect(ports.finish).not.toHaveBeenCalled()
  expect(state().pending).toEqual({ kind: 'install', operationId: 'install-1' })
  expect(await owner.stop(effect.operationId)).toEqual({ kind: 'confirmed' })
  expect(state()).toMatchObject({
    state: 'stopped',
    pending: null,
    parts: { 'vector-store': { state: 'staged' } },
  })
  expect(parts.staging.transport).toHaveBeenCalledOnce()
  expect(parts.openProcess).not.toHaveBeenCalled()
})

it('cannot report stopped when the published stage could not be recorded in its opening', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, parts } = fixture(temp.path)
  const unavailable = { kind: 'storage-unavailable', reason: 'not-open' } as const
  ports.recordPart.mockResolvedValueOnce(unavailable)

  expect(await owner.start(effect)).toEqual(unavailable)
  expect(await owner.stop(effect.operationId)).toEqual({ kind: 'stop-unconfirmed' })
  expect(state().pending).toEqual({ kind: 'install', operationId: 'install-1' })
  expect(ports.recordPart).toHaveBeenCalledOnce()
  expect(ports.finish).not.toHaveBeenCalled()
  expect(parts.openProcess).not.toHaveBeenCalled()
})

it('cannot start bytes for an unacknowledged or different basis and cannot publish an orphan as stopped', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, parts, opening } = fixture(temp.path)
  expect(await owner.stop('install-1')).toEqual({ kind: 'stop-unconfirmed' })
  expect(await owner.start({ ...effect, basis: 'other-pair' })).toEqual({ kind: 'stale' })
  expect(parts.staging.transport).not.toHaveBeenCalled()
  expect(ports.finish).not.toHaveBeenCalled()
  expect(state().pending).toEqual({ kind: 'install', operationId: 'install-1' })
  opening.abort()
  expect(await owner.start(effect)).toEqual({ kind: 'ABORTED' })
  expect(await owner.stop('foreign')).toEqual({ kind: 'stop-unconfirmed' })
})

it('persists integrity failure without launching the bad file and still checks the other part', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, parts } = fixture(temp.path)
  parts.staging.transport.mockResolvedValueOnce(new Response('bad'))
  expect(await owner.start(effect)).toEqual({ kind: 'confirmed' })
  expect(parts.openProcess.mock.calls.map(([input]) => input.part)).toEqual(['search-model'])
  expect(state()).toMatchObject({
    state: 'partially-ready',
    parts: {
      'vector-store': { state: 'failed', reason: 'integrity' },
      'search-model': { state: 'ready' },
    },
  })
})

it.each([
  {
    ack: { kind: 'write-failed', reason: 'disk-full' },
    refused: { kind: 'write-failed', reason: 'disk-full' },
  },
  { ack: { kind: 'ABORTED' }, refused: { kind: 'stop-unconfirmed' } },
  { ack: { kind: 'unknown' }, refused: { kind: 'unknown' } },
] as const)(
  'leaves pending and prior checks when the stopped write is $ack.kind',
  async ({ ack, refused }) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
    const { owner, state, ports, steps, check, stop } = fixture(temp.path)
    const checking = Promise.withResolvers<undefined>()
    const checked = Promise.withResolvers<Awaited<ReturnType<PartRuntime['check']>>>()
    check.mockResolvedValueOnce({ state: 'ready', speed: null }).mockImplementationOnce(() => {
      checking.resolve(undefined)
      return checked.promise
    })
    ports.finish.mockResolvedValueOnce(ack)
    const working = owner.start(effect)
    await checking.promise
    const stopping = owner.stop(effect.operationId)
    checked.resolve({ state: 'ready', speed: null })
    expect(await working).toEqual({ kind: 'ABORTED' })
    expect(await stopping).toEqual(refused)
    expect(state()).toMatchObject({
      state: 'installing',
      pending: { kind: 'install' },
      parts: { 'vector-store': { state: 'ready' } },
    })
    if (ack.kind === 'unknown') {
      expect(await owner.stop(effect.operationId)).toEqual({ kind: 'unknown' })
      expect(ports.finish).toHaveBeenCalledOnce()
    } else {
      expect(await owner.stop(effect.operationId)).toEqual({ kind: 'confirmed' })
      expect(steps.slice(-2)).toEqual(['stop:search-model', 'finish:stopped'])
    }
    expect(stop).toHaveBeenCalledOnce()
  },
)

it('treats Stop during the final acknowledged ready write as idle after publication', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, finalize, stop } = fixture(temp.path)
  const entered = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<undefined>()
  ports.finish.mockImplementationOnce(async (...args) => {
    entered.resolve(undefined)
    await release.promise
    return finalize(...args)
  })
  const working = owner.start(effect)
  await entered.promise
  const stopping = owner.stop(effect.operationId)
  expect(state()).toMatchObject({
    state: 'installing',
    pending: { kind: 'install' },
    parts: {
      'vector-store': { state: 'ready' },
      'search-model': { state: 'ready' },
    },
  })
  release.resolve(undefined)
  expect(await working).toEqual({ kind: 'confirmed' })
  expect(await stopping).toEqual({ kind: 'stale' })
  expect(await owner.stop(effect.operationId)).toEqual({ kind: 'stale' })
  expect(state()).toMatchObject({ state: 'ready', pending: null })
  expect(ports.finish).toHaveBeenCalledOnce()
  expect(stop).not.toHaveBeenCalled()
})

it('does not proceed after readiness failed and does not clear pending while process inactivity is unproved', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, ports, parts, check, stop } = fixture(temp.path)
  check.mockResolvedValueOnce({ state: 'unavailable', reason: 'ownership-unproven' })
  stop.mockResolvedValue({ kind: 'failed', reason: 'ownership-unproven' })
  expect(await owner.start(effect)).toEqual({ kind: 'stop-unconfirmed' })
  expect(await owner.stop(effect.operationId)).toEqual({ kind: 'stop-unconfirmed' })
  expect(state().pending).toEqual({ kind: 'install', operationId: 'install-1' })
  expect(parts.openProcess).toHaveBeenCalledOnce()
  expect(ports.finish).not.toHaveBeenCalled()
})

it('does not claim Stop or start work against unclassified storage', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, parts, ports } = fixture(temp.path)
  ports.read.mockResolvedValue({ kind: 'storage-unavailable', reason: 'not-open' })
  expect(await owner.stop(effect.operationId)).toEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  expect(await owner.start(effect)).toEqual({ kind: 'storage-unavailable', reason: 'not-open' })
  expect(await owner.stop(effect.operationId)).toEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  expect(parts.staging.transport).not.toHaveBeenCalled()
  expect(ports.finish).not.toHaveBeenCalled()
})

it('does not write Stop from an opening that closes during a check', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, ports, opening, check } = fixture(temp.path)
  const checking = Promise.withResolvers<AbortSignal>()
  const checked = Promise.withResolvers<Awaited<ReturnType<PartRuntime['check']>>>()
  check.mockImplementationOnce((signal) => {
    checking.resolve(signal)
    return checked.promise
  })
  const working = owner.start(effect)
  const signal = await checking.promise
  const stopping = owner.stop(effect.operationId)
  opening.abort()
  expect(signal.aborted).toBe(true)
  checked.resolve({ state: 'ready', speed: null })
  expect(await working).toEqual({ kind: 'ABORTED' })
  expect(await stopping).toEqual({ kind: 'stop-unconfirmed' })
  expect(ports.finish).not.toHaveBeenCalled()
})

it('stops acknowledged work dispatched while Stop was reading its pending authority', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
  const { owner, state, parts, ports } = fixture(temp.path)
  const entering = Promise.withResolvers<undefined>()
  const read = Promise.withResolvers<Awaited<ReturnType<ProcessingInstallPorts['read']>>>()
  ports.read.mockImplementationOnce(() => {
    entering.resolve(undefined)
    return read.promise
  })
  const stopping = owner.stop(effect.operationId)
  await entering.promise
  const working = owner.start(effect)
  read.resolve({ kind: 'current', snapshot: state() })
  expect(await working).toEqual({ kind: 'ABORTED' })
  expect(await stopping).toEqual({ kind: 'confirmed' })
  expect(state()).toMatchObject({ state: 'stopped', parts: {}, pending: null })
  expect(parts.staging.transport).not.toHaveBeenCalled()
})

it.each(['exact-digest', 'ambiguous-reference'] as const)(
  'selects only the immutable digest of the controlled container pin: %s',
  async (referenceKind) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-pair-'))
    const { owner, state, parts } = fixture(temp.path)
    const imageDigest = `sha256:${'a'.repeat(64)}`
    const image = `registry.example.invalid/qdrant@${imageDigest}`
    const reference = referenceKind === 'exact-digest' ? image : `${image}@another`
    const selected: ProcessingPairPlan = {
      ...plan,
      vectorStore: {
        installation: 'container',
        pin: { ...pin, byteLength: null, target: 'linux/x64', version: 'v1', reference },
        requirements: [],
      },
    }
    expect(await owner.start({ ...effect, plan: selected })).toEqual({ kind: 'confirmed' })
    if (referenceKind === 'exact-digest') {
      expect(parts.staging.installImage).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ imageDigest }),
      )
      expect(state().parts['vector-store']).toMatchObject({
        state: 'ready',
        installation: 'container',
        version: 'v1',
        basis: 'exact-pair',
        artifacts: { program: { kind: 'container', imageDigest } },
      })
    } else {
      expect(parts.staging.installImage).not.toHaveBeenCalled()
      expect(state().parts['vector-store']).toMatchObject({ state: 'failed', reason: 'integrity' })
    }
  },
)
