import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  bindLearnerContext,
  parseLearnerContextRecord,
} from '../../packages/learn/src/host/authoring/storage/learner-context-record.ts'
import { bindProcessingEnvironmentRecord } from '../../packages/learn/src/host/materials/storage/processing-environment-record.ts'
import { bindPracticeChoice } from '../../packages/learn/src/host/practice/storage/practice-choice-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { bindProfileRecord } from '../../packages/learn/src/host/storage/profile-record-write.ts'
import { profileRecordOwnership } from '../../packages/learn/src/host/storage/record-formats.ts'
import { isUnknownWriteFailure } from '../../packages/learn/src/host/storage/store-write-errors.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const at = '2026-03-04T05:06:07.000Z'
const damaged = { v: 1, owner: '', data: { ['__proto__']: { retained: true }, choice: false } }
const replacement = { choice: 'enabled', updatedAt: at }
const explicit = { signal: new AbortController().signal, replaceDamagedAt: at }
const current = createGenerationFence({ kind: 'current' })
const ignoreDiagnostic = () => {}
const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }

const environment = {
  state: 'not-installed',
  choice: 'undecided',
  parts: ['documents', 'speech', 'search-model', 'vector-store'].map((part) => ({
    part,
    installation: null,
    state: part === 'documents' || part === 'speech' ? 'not-supplied' : 'missing',
    version: null,
    modelName: null,
    sizeBytes: null,
    downloadedBytes: null,
    speed: [],
    missingRequirements: [],
    reason: null,
  })),
  pendingChange: null,
  checkedAt: at,
}

const pending = {
  kind: 'update',
  operationId: '4a17f278-eb32-4e11-91a6-dcbb5cf2704e',
  confirmationId: 'e7df0f74-9bba-4aa3-985a-fdd877a4632c',
  basisChecksum: `sha256:${'a'.repeat(64)}`,
  installation: 'native',
  previous: {
    slot: 'serving-1',
    dataIdentity: { device: '42', inode: '8', birthtimeNs: '1760000000000000000' },
    state: 'partially-ready',
    versions: { vectorStore: '1.1.0', searchModel: '2.1.0', weights: '3.1.0' },
  },
  nextSlot: 'staged-2',
  versions: { vectorStore: '1.2.0', searchModel: '2.2.0', weights: '3.2.0' },
  assets: {
    'search-weights': {
      name: 'qwen2.gguf',
      identity: { device: '42', inode: '7', birthtimeNs: '1760000000000000000' },
      checksum: `sha256:${'b'.repeat(64)}`,
    },
  },
}

test('writes the exact independent processing singleton to native storage', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-processing-profile-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    expect(Object.keys(nativeDomain.tables)).toContain('processing_environment')
    const repository = bindProcessingEnvironmentRecord(store, current, ignoreDiagnostic)
    expect(repository.read()).toStrictEqual({ kind: 'missing' })
    const rows = store.table('processing_environment')
    const decidingPut = vi.spyOn(rows, 'put')
    for (const invalid of [
      { ...environment, freeableBytes: 0 },
      { ...environment, choice: 'disabled' },
      { ...environment, checkedAt: '2026-03-04' },
      { ...environment, parts: environment.parts.map((part) => ({ ...part, part: 'speech' })) },
      { ...environment, parts: environment.parts.map((part) => ({ ...part, sizeBytes: '1' })) },
      { ...environment, pendingChange: { kind: 'install', password: 'synthetic-value' } },
      { ...environment, pendingChange: { ...pending, nextSlot: '../foreign' } },
      { ...environment, pendingChange: { ...pending, nextSlot: pending.previous.slot } },
      {
        ...environment,
        pendingChange: {
          ...pending,
          previous: { ...pending.previous, path: '/synthetic/profile' },
        },
      },
    ]) {
      await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
    }
    expect(decidingPut).not.toHaveBeenCalled()
    await expect(repository.write(environment, explicit)).resolves.toStrictEqual({
      kind: 'confirmed',
    })
    expect(repository.read()).toStrictEqual({ kind: 'readable', data: environment })
    expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: environment })
    const changed = {
      ...environment,
      state: 'updating',
      choice: 'accepted',
      pendingChange: pending,
    }
    await expect(repository.write(changed, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
    expect(repository.read()).toStrictEqual({ kind: 'readable', data: changed })
    expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: changed })
    expect([...store.table('practice_choice').entries()]).toStrictEqual([])
    const unchecked = { ...environment, parts: [] }
    await rows.put('profile', { v: 1, owner: '', data: unchecked })
    expect(repository.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-damaged' })
    await expect(repository.write(environment, explicit)).resolves.toStrictEqual({
      kind: 'refused',
      reason: 'record-damaged',
    })
    expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: unchecked })
    expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
    await store.close()
  })
})

function nativeRows(entries: [string, unknown][] = []) {
  const contents = new Map(entries)
  return {
    entries: contents.entries.bind(contents),
    get: contents.get.bind(contents),
    put: vi.fn((key: string, value: unknown) => {
      contents.set(key, value)
      return Promise.resolve()
    }),
  }
}

test('reads back the exact acknowledged update and previous slot after clearing pending', async () => {
  const rows = nativeRows()
  const repository = bindProcessingEnvironmentRecord(
    { table: () => rows },
    current,
    ignoreDiagnostic,
  )
  const ownedPlacement = {
    slot: 'staged-2',
    versions: pending.versions,
    assets: pending.assets,
    installation: 'native',
  }
  const { operationId, confirmationId, basisChecksum } = pending
  const switchedUpdate = {
    operationId,
    confirmationId,
    basisChecksum,
    previous: { slot: 'serving-1', dataIdentity: pending.previous.dataIdentity },
    nextSlot: 'staged-2',
  }
  const switched = {
    ...environment,
    state: 'partially-ready',
    choice: 'accepted',
    parts: environment.parts.map((part) => {
      if (part.part === 'documents') return { ...part, state: 'failed' }
      if (part.part === 'speech') return part
      const version =
        part.part === 'search-model' ? pending.versions.searchModel : pending.versions.vectorStore
      return { ...part, state: 'ready', installation: 'native', version }
    }),
    ownedPlacement,
    switchedUpdate,
  }
  await expect(repository.write(switched, explicit)).rejects.toThrow(TypeError)
  expect(rows.put).not.toHaveBeenCalled()
  const servingPlacement = {
    ...ownedPlacement,
    slot: 'serving-1',
    versions: pending.previous.versions,
  }
  const installAuthorization = {
    operationId: '833179ac-19e6-4151-b6f7-0508111886bd',
    confirmationId: '63c7ba51-6480-4ea6-9b2b-fc6e7dc196fe',
    basisChecksum: `sha256:${'c'.repeat(64)}`,
    slot: 'serving-1',
    installation: 'native',
    versions: pending.previous.versions,
  }
  const serving = {
    ...environment,
    state: 'partially-ready',
    choice: 'accepted',
    parts: environment.parts.map((part) =>
      part.part === 'search-model'
        ? { ...part, state: 'ready', installation: 'native', version: '2.1.0' }
        : part,
    ),
    ownedPlacement: servingPlacement,
    installAuthorization,
  }
  await expect(
    repository.write(
      {
        ...serving,
        state: 'installing',
        installAuthorization: undefined,
        pendingChange: {
          ...installAuthorization,
          kind: 'install',
          assets: servingPlacement.assets,
        },
      },
      explicit,
    ),
  ).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(repository.write(serving, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  const updating = {
    ...serving,
    state: 'updating',
    pendingChange: pending,
  }
  await expect(
    repository.write({ ...updating, installAuthorization: undefined }, explicit),
  ).rejects.toThrow(TypeError)
  const wrongPrevious = { ...pending.previous, versions: pending.versions }
  for (const previous of [wrongPrevious, { ...pending.previous, state: 'ready' }]) {
    await expect(
      repository.write({ ...updating, pendingChange: { ...pending, previous } }, explicit),
    ).rejects.toThrow(TypeError)
  }
  await expect(repository.write({ ...serving, state: 'stopped' }, explicit)).resolves.toStrictEqual(
    { kind: 'confirmed' },
  )
  await expect(repository.write(updating, explicit)).rejects.toThrow(TypeError)
  await expect(repository.write(serving, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(repository.write(updating, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  // Rebinding reads only persisted evidence, not the original invocation's install authority.
  const reopened = bindProcessingEnvironmentRecord({ table: () => rows }, current, ignoreDiagnostic)
  expect(reopened.read()).toStrictEqual({ kind: 'readable', data: updating })
  const checkpoint = { ...updating, checkedAt: '2026-03-04T05:06:08.000Z' }
  await expect(reopened.write(checkpoint, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(reopened.write({ ...serving, state: 'unavailable' }, explicit)).rejects.toThrow(
    TypeError,
  )
  for (const installAuthorization of [
    undefined,
    { ...serving.installAuthorization, confirmationId },
  ]) {
    await expect(reopened.write({ ...serving, installAuthorization }, explicit)).rejects.toThrow(
      TypeError,
    )
  }
  await expect(
    reopened.write({ ...serving, ownedPlacement: { ...servingPlacement, assets: {} } }, explicit),
  ).rejects.toThrow(TypeError)
  await expect(reopened.write(serving, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  expect(reopened.read()).toStrictEqual({ kind: 'readable', data: serving })
  await expect(repository.write(updating, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(repository.write({ ...switched, installAuthorization }, explicit)).rejects.toThrow(
    TypeError,
  )
  for (const invalid of [
    { ...switched, state: 'unavailable' },
    { ...switched, state: 'stopped' },
    { ...switched, ownedPlacement: { ...ownedPlacement, installation: 'container' } },
    {
      ...switched,
      ownedPlacement: { ...ownedPlacement, versions: { ...pending.versions, weights: 'other' } },
    },
    {
      ...switched,
      switchedUpdate: undefined,
      installAuthorization: {
        ...installAuthorization,
        slot: 'staged-2',
        versions: pending.versions,
      },
    },
  ]) {
    await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
  }
  for (const unchecked of ['search-model', 'vector-store']) {
    const parts = switched.parts.map((part) =>
      part.part === unchecked ? { ...part, state: 'missing' } : part,
    )
    await expect(repository.write({ ...switched, parts }, explicit)).rejects.toThrow(TypeError)
  }
  for (const receipt of [
    undefined,
    { ...switchedUpdate, operationId: '833179ac-19e6-4151-b6f7-0508111886bd' },
    { ...switchedUpdate, nextSlot: 'another-slot' },
    { ...switchedUpdate, previous: { ...switchedUpdate.previous, slot: 'STAGED-2' } },
    {
      ...switchedUpdate,
      previous: {
        ...switchedUpdate.previous,
        dataIdentity: { ...pending.previous.dataIdentity, inode: '9' },
      },
    },
    { ...switchedUpdate, path: '/synthetic/foreign' },
  ]) {
    const invalid = { ...switched, switchedUpdate: receipt }
    await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
  }
  const rollback = { ...switched, ownedPlacement: updating.ownedPlacement }
  await expect(
    repository.write(
      {
        ...rollback,
        switchedUpdate: {
          ...switchedUpdate,
          previous: { ...switchedUpdate.previous, slot: 'foreign-slot' },
          nextSlot: 'serving-1',
        },
      },
      explicit,
    ),
  ).rejects.toThrow(TypeError)
  expect(rows.put).toHaveBeenCalledTimes(8)
  await expect(repository.write(switched, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  expect(repository.read()).toStrictEqual({ kind: 'readable', data: switched })
  expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: switched })
  const conflictingReceipt = { ...switchedUpdate, basisChecksum: `sha256:${'d'.repeat(64)}` }
  await expect(
    reopened.write({ ...switched, switchedUpdate: conflictingReceipt }, explicit),
  ).rejects.toThrow(TypeError)
  const confirmedCheck = { ...switched, checkedAt: '2026-03-04T05:06:09.000Z' }
  await expect(reopened.write(confirmedCheck, explicit)).resolves.toStrictEqual({
    kind: 'confirmed',
  })
  expect(reopened.read()).toStrictEqual({ kind: 'readable', data: confirmedCheck })
  await expect(
    reopened.write({ ...switched, ownedPlacement: { ...ownedPlacement, assets: {} } }, explicit),
  ).rejects.toThrow(TypeError)
  const damagedSwitch = {
    ...switched,
    parts: switched.parts.map((part) =>
      part.part === 'vector-store' ? { ...part, version: '1.1.0' } : part,
    ),
  }
  await rows.put('profile', { v: 1, owner: '', data: damagedSwitch })
  expect(repository.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-damaged' })
})

test('settled readiness counts only supplied parts and does not change the prior repair state', async () => {
  const rows = nativeRows()
  const repository = bindProcessingEnvironmentRecord(
    { table: () => rows },
    current,
    ignoreDiagnostic,
  )
  const accepted = { ...environment, choice: 'accepted' }
  const ready = {
    ...accepted,
    state: 'ready',
    parts: accepted.parts.map((part) =>
      part.state === 'missing' ? { ...part, state: 'ready' } : part,
    ),
  }
  const partial = {
    ...ready,
    state: 'partially-ready',
    parts: ready.parts.map((part) =>
      part.part === 'vector-store' ? { ...part, state: 'failed' } : part,
    ),
  }
  for (const invalid of [
    { ...ready, parts: partial.parts },
    { ...partial, parts: ready.parts },
    { ...partial, parts: accepted.parts },
    { ...ready, parts: ready.parts.map((part) => ({ ...part, state: 'not-supplied' })) },
  ]) {
    await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
  }
  expect(rows.put).not.toHaveBeenCalled()
  await expect(repository.write(ready, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(repository.write(partial, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  const repair = {
    ...partial,
    parts: ready.parts,
    pendingChange: {
      kind: 'restore',
      operationId: pending.operationId,
      confirmationId: pending.confirmationId,
      basisChecksum: pending.basisChecksum,
      installation: pending.installation,
      versions: pending.versions,
      assets: pending.assets,
      slot: 'serving-1',
      previousState: 'partially-ready',
      previousParts: partial.parts,
    },
  }
  await expect(repository.write(repair, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  expect(repository.read()).toStrictEqual({ kind: 'readable', data: repair })
})

test('only an exact install settlement can preserve authorization to resume', async () => {
  const rows = nativeRows()
  const repository = bindProcessingEnvironmentRecord(
    { table: () => rows },
    current,
    ignoreDiagnostic,
  )
  const installAuthorization = {
    operationId: '4a17f278-eb32-4e11-91a6-dcbb5cf2704e',
    confirmationId: 'e7df0f74-9bba-4aa3-985a-fdd877a4632c',
    basisChecksum: `sha256:${'c'.repeat(64)}`,
    installation: 'native',
    versions: { vectorStore: '1.2.0', searchModel: '2.2.0', weights: '3.2.0' },
    slot: 'install-1',
  }
  const { installation, versions, slot } = installAuthorization
  const ownedPlacement = { installation, versions, slot, assets: pending.assets }
  const installing = {
    ...environment,
    state: 'installing',
    choice: 'accepted',
    ownedPlacement,
    parts: environment.parts.map((part) =>
      part.part === 'search-model' ? { ...part, state: 'ready' } : part,
    ),
    pendingChange: { ...installAuthorization, kind: 'install', assets: pending.assets },
  }
  const stopped = { ...installing, state: 'stopped', pendingChange: null, installAuthorization }
  const partial = { ...stopped, state: 'partially-ready' }
  await expect(repository.write(stopped, explicit)).rejects.toThrow(TypeError)
  expect(rows.put).not.toHaveBeenCalled()
  await expect(repository.write(installing, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  for (const invalid of [
    { ...stopped, installAuthorization: undefined },
    { ...partial, installAuthorization: undefined },
    { ...stopped, ownedPlacement: { ...ownedPlacement, assets: {} } },
    { ...stopped, installAuthorization: { ...installAuthorization, slot: 'other-slot' } },
    {
      ...stopped,
      installAuthorization: {
        ...installAuthorization,
        versions: { ...versions, weights: 'other-version' },
      },
    },
    ...[
      { operationId: '833179ac-19e6-4151-b6f7-0508111886bd' },
      { confirmationId: '833179ac-19e6-4151-b6f7-0508111886bd' },
      { basisChecksum: `sha256:${'d'.repeat(64)}` },
      { path: '/synthetic/foreign' },
    ].map((authority) => ({
      ...stopped,
      installAuthorization: { ...installAuthorization, ...authority },
    })),
  ]) {
    await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
  }
  expect(rows.put).toHaveBeenCalledTimes(1)
  for (const settlement of [stopped, partial]) {
    await expect(repository.write(installing, explicit)).resolves.toStrictEqual({
      kind: 'confirmed',
    })
    await expect(repository.write(settlement, explicit)).resolves.toStrictEqual({
      kind: 'confirmed',
    })
    expect(repository.read()).toStrictEqual({ kind: 'readable', data: settlement })
  }
  await expect(
    repository.write({ ...partial, installAuthorization: undefined }, explicit),
  ).rejects.toThrow(TypeError)
  // Storage can retain the known basis without making this state a service-level resume grant.
  const failedParts = environment.parts.map((part) =>
    part.state === 'missing' ? { ...part, state: 'failed' } : part,
  )
  const unavailableInstall = { ...stopped, state: 'unavailable', parts: failedParts }
  await expect(
    repository.write({ ...installing, parts: failedParts }, explicit),
  ).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(repository.write(unavailableInstall, explicit)).resolves.toStrictEqual({
    kind: 'confirmed',
  })
  expect(repository.read()).toStrictEqual({ kind: 'readable', data: unavailableInstall })
  // Pending staged evidence may be empty even while the exact owned placement has published assets.
  const unstaged = { ...installing, pendingChange: { ...installing.pendingChange, assets: {} } }
  await expect(repository.write(unstaged, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(
    repository.write({ ...stopped, ownedPlacement: { ...ownedPlacement, assets: {} } }, explicit),
  ).rejects.toThrow(TypeError)
  // An interruption before the first publication retains the exact plan but does not invent a placement.
  const early = {
    ...installing,
    parts: environment.parts,
    pendingChange: { ...installing.pendingChange, assets: {} },
    ownedPlacement: undefined,
  }
  await expect(repository.write(early, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  const earlyStop = { ...early, state: 'stopped', pendingChange: null, installAuthorization }
  await expect(repository.write(earlyStop, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  expect(repository.read()).toStrictEqual({ kind: 'readable', data: earlyStop })
})

test('rejects incompatible lifecycle rows but keeps stopped installation and interrupted repair', async () => {
  const rows = nativeRows()
  const repository = bindProcessingEnvironmentRecord(
    { table: () => rows },
    current,
    ignoreDiagnostic,
  )
  const { operationId, confirmationId, basisChecksum, installation, versions, assets } = pending
  const ownedPlacement = { slot: 'serving-1', installation, versions, assets }
  const operation = { operationId, confirmationId, basisChecksum }
  const installAuthorization = { ...operation, slot: ownedPlacement.slot, installation, versions }
  const install = { ...installAuthorization, assets, kind: 'install' }
  const restore = {
    ...operation,
    operationId: '833179ac-19e6-4151-b6f7-0508111886bd',
    ...ownedPlacement,
    kind: 'restore',
    previousState: 'unavailable',
    previousParts: environment.parts,
  }
  const remove = {
    ...operation,
    kind: 'remove',
    retirement: { files: [], processSlots: ['serving-1'], images: [] },
  }
  const accepted = { ...environment, choice: 'accepted' }
  const installing = { ...accepted, state: 'installing', pendingChange: install }
  const removing = { ...accepted, state: 'removing', pendingChange: remove }
  const stopped = {
    ...accepted,
    state: 'stopped',
    installAuthorization,
    ownedPlacement,
    parts: environment.parts.map((part) => ({
      ...part,
      state: part.part === 'search-model' ? 'ready' : part.state,
      downloadedBytes: part.part === 'vector-store' ? 70 : null,
    })),
  }
  const repair = {
    ...stopped,
    state: 'unavailable',
    pendingChange: restore,
  }
  const interrupted = { ...repair, pendingChange: null }
  for (const invalid of [
    { ...installing, pendingChange: null },
    { ...installing, choice: 'declined' },
    { ...installing, pendingChange: pending },
    { ...accepted, state: 'updating' },
    { ...removing, pendingChange: null },
    { ...removing, pendingChange: install },
    {
      ...removing,
      pendingChange: { ...remove, retirement: { ...remove.retirement, processSlots: [] } },
    },
    { ...stopped, pendingChange: install },
    { ...repair, state: 'partially-ready' },
    { ...repair, pendingChange: remove },
    { ...accepted, ownedPlacement },
    { ...accepted, parts: stopped.parts },
  ]) {
    await expect(repository.write(invalid, explicit)).rejects.toThrow(TypeError)
  }
  expect(rows.put).not.toHaveBeenCalled()
  for (const valid of [installing, stopped, repair, interrupted, removing, accepted]) {
    await expect(repository.write(valid, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
    expect(repository.read()).toStrictEqual({ kind: 'readable', data: valid })
  }
  const damagedRemoval = { ...removing, pendingChange: null }
  await rows.put('profile', { v: 1, owner: '', data: damagedRemoval })
  expect(repository.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-damaged' })
  await expect(repository.write(removing, explicit)).resolves.toStrictEqual({
    kind: 'refused',
    reason: 'record-damaged',
  })
  expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: damagedRemoval })
})

test('requires a known generation and settled authority for the processing singleton', async () => {
  const rows = nativeRows()
  const preserves = nativeRows()
  const store = {
    table: (table: string) => (table === 'processing_environment' ? rows : preserves),
  }
  const bind = (fence = current) => bindProcessingEnvironmentRecord(store, fence, ignoreDiagnostic)
  const unreadable = createGenerationFence({ kind: 'unreadable' })
  await expect(bind(unreadable).write(environment, explicit)).rejects.toThrow(
    expect.objectContaining({ outcome: { kind: 'storage-unavailable', reason: 'not-open' } }),
  )
  expect(rows.put).not.toHaveBeenCalled()

  const repository = bind()
  const ack = Promise.withResolvers<undefined>()
  const put = rows.put.getMockImplementation()
  assert(put)
  rows.put.mockImplementationOnce(async (key, value) => {
    await put(key, value)
    return ack.promise
  })
  const write = repository.write(environment, explicit)
  expect(rows.get('profile')).toStrictEqual({ v: 1, owner: '', data: environment })
  try {
    expect(() => repository.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
  } finally {
    ack.reject({ code: 'unknown-state' })
    await expect(write).rejects.toSatisfy(isUnknownWriteFailure)
  }
  const rebound = bind()
  expect(() => rebound.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
  await expect(rebound.write(environment, explicit)).rejects.toThrow(
    expect.objectContaining({ outcome: unavailable }),
  )
  expect(rows.put).toHaveBeenCalledTimes(1)
  expect(preserves.put).not.toHaveBeenCalled()
})

/**
 * Use native table operations as the fault seam without emulating SQLite or DSH errors.
 * @param entries Occupied practice slots, including malformed fixtures.
 * @param fence The established generation for this opening.
 * @returns The bound repository and the effects observable at the native table seam.
 */
function profileFixture(entries: [string, unknown][] = [], fence = current) {
  const practice_choice = nativeRows(entries)
  const learner_context = nativeRows()
  const set_aside_records = nativeRows()
  const tables = { practice_choice, learner_context, set_aside_records }
  const store = { table: (table: keyof typeof tables) => tables[table] }
  const profile = bindPracticeChoice(store, fence, ignoreDiagnostic)
  return { profile, rows: practice_choice, preserves: set_aside_records, store }
}

test('preserves the exact profile original before replacement and retains both on reopen', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-profile-preserve-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('practice_choice')
    await rows.put('profile', damaged)
    const preserves = store.table('set_aside_records')
    const put = preserves.put.bind(preserves)
    const preserved = Promise.withResolvers<undefined>()
    const acknowledge = Promise.withResolvers<undefined>()
    vi.spyOn(preserves, 'put').mockImplementationOnce(async (...args) => {
      await put(...args)
      preserved.resolve(undefined)
      await acknowledge.promise
    })
    const decidingPut = vi.spyOn(rows, 'put')
    const profile = bindPracticeChoice(store, current, ignoreDiagnostic)
    const writing = profile.write(replacement, explicit)
    try {
      await Promise.race([preserved.promise, writing])
      expect(decidingPut).not.toHaveBeenCalled()
      expect(rows.get('profile')).toStrictEqual(damaged)
    } finally {
      acknowledge.resolve(undefined)
      await expect(writing).resolves.toStrictEqual({ kind: 'confirmed' })
    }
    await store.close()
    const reopened = await facility.open(nativeDomain)
    expect(reopened.table('practice_choice').get('profile')).toStrictEqual({
      v: 1,
      owner: '',
      data: replacement,
    })
    const entries = [...reopened.table('set_aside_records').entries()]
    expect(entries).toHaveLength(1)
    const [setAside] = entries
    assert(setAside)
    const [id, value] = setAside
    expect(value).toStrictEqual({
      v: 3,
      owner: '',
      data: {
        setAsideId: id,
        table: 'practice_choice',
        key: 'profile',
        raw: damaged,
        problem: 'damaged',
        at,
      },
    })
    await reopened.close()
  })
})

test.each([
  { entries: [['profile', { v: 2, owner: '', data: null }]], reason: 'record-newer' },
  { entries: [['profile', { v: 2, owner: '', futureField: true }]], reason: 'record-newer' },
  { entries: [['profile', { ...damaged, owner: 'other-owner' }]], reason: 'record-damaged' },
  { entries: [['profile', { v: 1, data: false }]], reason: 'record-damaged' },
  { entries: [['misaddressed', damaged]], reason: 'record-damaged' },
  {
    entries: [
      ['profile', damaged],
      ['misaddressed', damaged],
    ],
    reason: 'record-damaged',
  },
] satisfies { entries: [string, unknown][]; reason: string }[])(
  'refuses a newer or unproved singleton slot ($reason, case %#)',
  async ({ entries, reason }) => {
    const { profile, rows, preserves } = profileFixture(entries)
    await expect(profile.write(replacement, explicit)).resolves.toStrictEqual({
      kind: 'refused',
      reason,
    })
    expect(rows.put).not.toHaveBeenCalled()
    expect(preserves.put).not.toHaveBeenCalled()
    expect([...rows.entries()]).toStrictEqual(entries)
  },
)

test('requires a current fence, valid full replacement, and an explicit damaged-write permission', async () => {
  const entries: [string, unknown][] = [['profile', damaged]]
  const { profile, rows, preserves } = profileFixture(entries)
  const unknown = profileFixture(entries, createGenerationFence({ kind: 'unreadable' }))
  await expect(unknown.profile.write(replacement, explicit)).rejects.toHaveProperty('outcome', {
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  await expect(profile.write({ choice: 'enabled' }, explicit)).rejects.toThrow(
    'Invalid profile record write',
  )
  await expect(profile.write(replacement, { signal: explicit.signal })).resolves.toStrictEqual({
    kind: 'refused',
    reason: 'record-damaged',
  })
  expect(rows.put).not.toHaveBeenCalled()
  expect(preserves.put).not.toHaveBeenCalled()
  expect(unknown.rows.put).not.toHaveBeenCalled()
  expect(unknown.preserves.put).not.toHaveBeenCalled()
})

test.each([
  { slot: 'empty', entries: [] },
  { slot: 'damaged', entries: [['profile', damaged]] },
] satisfies { slot: string; entries: [string, unknown][] }[])(
  'rejects a forged low-level contract before either effect (practice slot: $slot)',
  async ({ entries }) => {
    const { store, rows, preserves } = profileFixture(entries)
    const forged = {
      table: 'practice_choice',
      version: 1,
      parse: parseLearnerContextRecord,
      ...profileRecordOwnership,
    } as const
    const context = { updatedAt: at, facts: [{ key: 'interests', text: 'Example', updatedAt: at }] }
    const attempt = async () => {
      // @ts-expect-error The former structural descriptor is invalid even from a dynamic caller.
      const practice = bindProfileRecord(store, current, forged, ignoreDiagnostic)
      return practice.write(context, explicit)
    }
    await expect(attempt()).rejects.toThrow('Invalid profile table')
    const practice = bindProfileRecord(store, current, 'practice_choice', ignoreDiagnostic)
    await expect(practice.write(context, explicit)).rejects.toThrow('Invalid profile record write')
    expect(rows.put).not.toHaveBeenCalled()
    expect(preserves.put).not.toHaveBeenCalled()
    expect([...rows.entries()]).toStrictEqual(entries)
  },
)

test('binds the shared context singleton and creates an absent row without preservation', async () => {
  const { store, preserves } = profileFixture()
  const context = bindLearnerContext(store, current, ignoreDiagnostic)
  expect(context.read()).toStrictEqual({ kind: 'missing' })
  const data = { updatedAt: at, facts: [{ key: 'interests', text: 'Example', updatedAt: at }] }
  await expect(context.write(data, explicit)).resolves.toStrictEqual({ kind: 'confirmed' })
  expect(context.read()).toStrictEqual({ kind: 'readable', data })
  expect(store.table('practice_choice').put).not.toHaveBeenCalled()
  expect(preserves.put).not.toHaveBeenCalled()
})

test('cancellation prevents either new effect without undoing an acknowledged preserve', async () => {
  const { profile, rows, preserves } = profileFixture([['profile', damaged]])
  const early = new AbortController()
  early.abort()
  await expect(
    profile.write(replacement, { ...explicit, signal: early.signal }),
  ).resolves.toStrictEqual({ kind: 'cancelled' })
  expect(preserves.put).not.toHaveBeenCalled()
  const beforePreserve = new AbortController()
  vi.spyOn(preserves, 'get').mockImplementationOnce(() => {
    beforePreserve.abort()
    return undefined
  })
  await expect(
    profile.write(replacement, { ...explicit, signal: beforePreserve.signal }),
  ).resolves.toStrictEqual({ kind: 'cancelled' })
  expect(preserves.put).not.toHaveBeenCalled()
  const during = new AbortController()
  const persist = preserves.put.getMockImplementation()
  assert(persist)
  preserves.put.mockImplementationOnce(async (key, value) => {
    await persist(key, value)
    during.abort()
  })
  await expect(
    profile.write(replacement, { ...explicit, signal: during.signal }),
  ).resolves.toStrictEqual({ kind: 'cancelled' })
  expect(rows.put).not.toHaveBeenCalled()
  expect(rows.get('profile')).toStrictEqual(damaged)
  expect([...preserves.entries()]).toHaveLength(1)
})

test.each(['preserve', 'replace'] as const)(
  'does not continue on a known %s failure',
  async (phase) => {
    const { profile, rows, preserves } = profileFixture([['profile', damaged]])
    const put = phase === 'preserve' ? preserves.put : rows.put
    const detail = 'Private synthetic native diagnostic'
    put.mockRejectedValueOnce(
      Object.assign(new Error(detail), { code: 'ERR_SQLITE_ERROR', errcode: 13 }),
    )
    const writing = profile.write(replacement, explicit)
    await expect(writing).rejects.toHaveProperty('outcome', {
      kind: 'write-failed',
      reason: 'disk-full',
    })
    await expect(writing).rejects.not.toThrow(detail)
    expect(rows.put).toHaveBeenCalledTimes(phase === 'preserve' ? 0 : 1)
    expect([...preserves.entries()]).toHaveLength(phase === 'preserve' ? 0 : 1)
    expect(profile.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-damaged' })
    expect(rows.get('profile')).toStrictEqual(damaged)
  },
)

test('withholds a provisional profile value until its deciding put acknowledges', async () => {
  const { profile, rows, store } = profileFixture()
  const rebound = bindPracticeChoice(store, current, ignoreDiagnostic)
  const context = bindLearnerContext(store, current, ignoreDiagnostic)
  const persist = rows.put.getMockImplementation()
  assert(persist)
  const acknowledge = Promise.withResolvers<undefined>()
  rows.put.mockImplementationOnce(async (key, value) => {
    await persist(key, value)
    await acknowledge.promise
  })
  const writing = profile.write(replacement, explicit)
  try {
    expect(() => rebound.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
    expect(context.read()).toStrictEqual({ kind: 'missing' })
    await expect(rebound.write(replacement, explicit)).rejects.toHaveProperty(
      'outcome',
      unavailable,
    )
    expect(rows.put).toHaveBeenCalledTimes(1)
  } finally {
    acknowledge.resolve(undefined)
    await expect(writing).resolves.toStrictEqual({ kind: 'confirmed' })
  }
  expect(profile.read()).toStrictEqual({ kind: 'readable', data: replacement })
})

test('excludes a second preserve of the same slot and rechecks authority after the first preserve', async () => {
  const { profile, rows, preserves, store } = profileFixture([['profile', damaged]])
  const context = bindLearnerContext(store, current, ignoreDiagnostic)
  const contextRows = store.table('learner_context')
  const save = preserves.put.getMockImplementation()
  assert(save)
  const acknowledge = Promise.withResolvers<undefined>()
  preserves.put.mockImplementationOnce(async (key, value) => {
    await save(key, value)
    await acknowledge.promise
  })
  contextRows.put.mockRejectedValueOnce(Object.assign(new Error(), { code: 'unknown-state' }))
  const writing = profile.write(replacement, explicit)
  try {
    expect(profile.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-damaged' })
    await expect(profile.write(replacement, explicit)).rejects.toHaveProperty(
      'outcome',
      unavailable,
    )
    expect(preserves.put).toHaveBeenCalledTimes(1)
    const data = { updatedAt: at, facts: [] }
    await expect(context.write(data, explicit)).rejects.toHaveProperty('outcome', unavailable)
    expect(contextRows.put).toHaveBeenCalledTimes(1)
  } finally {
    acknowledge.resolve(undefined)
    await expect(writing).rejects.toHaveProperty('outcome', unavailable)
  }
  expect([...preserves.entries()]).toHaveLength(1)
  expect(rows.put).not.toHaveBeenCalled()
  expect(() => profile.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
  expect(() => context.read('draft-learner-facts')).toThrow(
    expect.objectContaining({ outcome: unavailable }),
  )
})

test.each(['preserve', 'replace'] as const)(
  'requires authoritative reopen after unknown %s acknowledgement',
  async (phase) => {
    const { profile, rows, preserves, store } = profileFixture([['profile', damaged]])
    const put = phase === 'preserve' ? preserves.put : rows.put
    const persist = put.getMockImplementation()
    assert(persist)
    put.mockImplementationOnce(async (key, value) => {
      await persist(key, value)
      throw Object.assign(new Error('Private synthetic native diagnostic'), {
        code: 'unknown-state',
      })
    })
    const writing = profile.write(replacement, explicit)
    await expect(writing).rejects.toHaveProperty('outcome', unavailable)
    expect(isUnknownWriteFailure(await writing.catch((error: unknown) => error))).toBe(true)
    const sameOpening = bindPracticeChoice(store, current, ignoreDiagnostic)
    expect(() => sameOpening.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
    expect(() => sameOpening.read('draft-learner-facts')).toThrow(
      expect.objectContaining({ outcome: unavailable }),
    )
    await expect(sameOpening.write(replacement, explicit)).rejects.toHaveProperty(
      'outcome',
      unavailable,
    )
    const context = bindLearnerContext(store, current, ignoreDiagnostic)
    expect(() => context.read()).toThrow(expect.objectContaining({ outcome: unavailable }))
    await expect(context.write({ updatedAt: at, facts: [] }, explicit)).rejects.toHaveProperty(
      'outcome',
      unavailable,
    )
    expect(store.table('learner_context').put).not.toHaveBeenCalled()
    expect(preserves.put).toHaveBeenCalledTimes(1)
    expect(rows.put).toHaveBeenCalledTimes(phase === 'preserve' ? 0 : 1)
    expect([...preserves.entries()]).toHaveLength(1)
    const reopened = profileFixture([...rows.entries()]).profile
    expect(reopened.read()).toStrictEqual(
      phase === 'preserve'
        ? { kind: 'unreadable', reason: 'record-damaged' }
        : { kind: 'readable', data: replacement },
    )
  },
)
