import assert from 'node:assert/strict'
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  rmdir,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import * as host from '../../packages/learn/src/host/index.ts'
import type { bindProcessingEnvironment } from '../../packages/learn/src/host/materials/service/processing-environment.ts'
import type { UpdateStagingPorts } from '../../packages/learn/src/host/materials/service/processing-update-staging.ts'
import {
  bindProcessingEnvironmentRecord,
  parseProcessingEnvironmentRecord,
} from '../../packages/learn/src/host/materials/storage/processing-environment-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { storeGeneration } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { STORE_OPEN } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../packages/learn/src/host/storage/store-readiness.ts'
import { parseLocalSearchPins } from '../../scripts/local-search-pins.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const at = '2026-03-04T05:06:07.000Z'
const operationId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const confirmationId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const receipt = {
  confirmationId,
  courseId: null,
  subject: { kind: 'processing-environment-change', change: { kind: 'install' } },
  shown: 'Install the complete fixture pair',
  answers: [{ kind: 'decision', part: 'main', approved: true }],
  sessionId: 'fixture-session',
  callId: 'fixture-call',
  answeredAt: at,
}
const versions = { vectorStore: '1.2.3', searchModel: 'b4321', weights: 'fixture-weights' }
const basisChecksum = `sha256:${'a'.repeat(64)}`
const checkedAssets = {
  'vector-store': {
    name: 'staged-program',
    identity: { device: '1', inode: '2', birthtimeNs: '3' },
    checksum: `sha256:${'b'.repeat(64)}`,
  },
}
const install = {
  operationId,
  confirmationId,
  basisChecksum,
  installation: 'native',
  versions,
  slot: 'fixture-install',
}
const parts = ['documents', 'speech', 'search-model', 'vector-store'].map((part, index) => ({
  part,
  state: ['not-supplied', 'not-supplied', 'ready', 'installing'][index],
  installation: index < 2 ? null : 'native',
  version: [null, null, 'b4321', '1.2.3'][index],
  modelName: null,
  sizeBytes: null,
  downloadedBytes: [null, null, 30, 12][index],
  speed: [],
  missingRequirements: [],
  reason: null,
}))
const installing = {
  state: 'installing',
  choice: 'accepted',
  checkedAt: at,
  parts,
  pendingChange: { ...install, kind: 'install', assets: {} },
}
const stopped = {
  ...installing,
  state: 'stopped',
  parts: parts.map((part) => (part.state === 'installing' ? { ...part, state: 'missing' } : part)),
  pendingChange: null,
  installAuthorization: install,
}
const row = (data: unknown) => ({ v: 1, owner: '', data })
const stamp = row({ generation: storeGeneration, pluginVersion: '1.0.0', updatedAt: at })

type Fixture = { home: string; dir: string; root: string; db: string }

async function temporaryProfile(exercise: (fixture: Fixture) => Promise<void>) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn processing ')))
  const dir = join(home, 'profiles', 'reopen')
  const root = join(dir, 'dsh-learn')
  try {
    await mkdir(root, { recursive: true })
    await exercise({ home, dir, root, db: join(root, 'courses.sqlite') })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

type PutEffect = (put: () => Promise<void>, ready: () => unknown) => Promise<void>

/**
 * Mount the actual native Host and observe only this locked profile's readiness and deciding row.
 * @param fixture The temporary native database and profile.
 * @param fixture.home The temporary DSH home.
 * @param fixture.dir The retained profile directory.
 * @param fixture.db The native database path.
 * @param putEffect Optional controlled interruption of one deciding native write.
 * @param onReady Inspect the internal ready processing contract without registering a tool.
 * @param updateStaging The existing retirement capabilities supplied by a controlled owner.
 * @returns The raw deciding row observed from the actual native reopen.
 */
async function reopen(
  { home, dir, db }: Fixture,
  putEffect?: PutEffect,
  onReady?: (processing: ReturnType<typeof bindProcessingEnvironment>) => Promise<void>,
  updateStaging?: UpdateStagingPorts,
) {
  let processing: unknown
  await withNativeStore(db, async (facility, ctx) => {
    ctx.provide('profileContext', { home, name: 'reopen', dir })
    const ready = () =>
      ctx.get(STORE_OPEN) as
        { processing: ReturnType<typeof bindProcessingEnvironment> } | undefined
    if (putEffect) {
      const open = facility.open.bind(facility)
      vi.spyOn(facility, 'open').mockImplementationOnce(async (spec) => {
        const store = await open(spec)
        const rows = store.table('processing_environment')
        const put = rows.put.bind(rows)
        vi.spyOn(rows, 'put').mockImplementation((...args) => putEffect(() => put(...args), ready))
        return store
      })
    }
    const mount = updateStaging ? ctx.plugin(host, { updateStaging }) : ctx.plugin(host)
    try {
      await mount
      const readiness = ctx.get(STORE_READINESS) as StoreReadiness
      await readiness.wait()
      const service = ready()
      assert.ok(service, 'the locked Host published a ready facade')
      await onReady?.(service.processing)
      const store = facility.get('dsh_learn')
      assert.ok(store)
      processing = store.table('processing_environment').get('profile')
    } finally {
      await mount.dispose()
    }
  })
  return processing
}

async function seed({ db }: Fixture, environment?: unknown, answer = receipt, generation = stamp) {
  await withNativeStore(db, async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await store.table('store_state').put('profile', generation)
      await store.table('confirmations').put(confirmationId, row(answer))
      if (environment !== undefined) {
        await store.table('processing_environment').put('profile', row(environment))
      }
    } finally {
      await store.close()
    }
  })
}

// A failure changes processing-recovery.ts or the Host binding, not SQLite or Cordis.
test('native reopen stops a decided install and preserves checked work and its exact resume authority', async () => {
  await temporaryProfile(async (fixture) => {
    await seed(fixture, installing)
    expect(await reopen(fixture)).toEqual(row(stopped))
    expect(await reopen(fixture)).toEqual(row(stopped))
  })
})

test.each([false, true])(
  'lost settlement acknowledgement fences this opening (persisted: %s)',
  async (persisted) => {
    await temporaryProfile(async (fixture) => {
      await seed(fixture, installing)
      const loseAck = vi.fn<PutEffect>(async (put, ready) => {
        expect(ready()).toBeUndefined()
        if (persisted) await put()
        expect(ready()).toBeUndefined()
        throw Object.assign(new Error('Fixture acknowledgement loss'), { code: 'unknown-state' })
      })
      const first = await reopen(fixture, loseAck, async (processing) => {
        const signal = new AbortController().signal
        await expect(processing.read(signal)).resolves.toEqual({
          kind: 'storage-unavailable',
          reason: 'read-failed',
        })
        await expect(processing.stop(signal)).resolves.toEqual({
          kind: 'storage-unavailable',
          reason: 'read-failed',
        })
      })
      expect(loseAck).toHaveBeenCalledTimes(1)
      expect(first).toEqual(row(persisted ? stopped : installing))
      const acknowledged = vi.fn<PutEffect>((put) => put())
      expect(await reopen(fixture, acknowledged)).toEqual(row(stopped))
      expect(acknowledged).toHaveBeenCalledTimes(persisted ? 0 : 1)
    })
  },
)

test.each([
  { title: 'confirmation without decision', environment: undefined },
  {
    title: 'an unchecked program placement without runtime ownership',
    environment: {
      ...installing,
      pendingChange: {
        ...installing.pendingChange,
        assets: checkedAssets,
      },
    },
  },
  {
    title: 'missing bound confirmation',
    environment: {
      ...installing,
      pendingChange: { ...installing.pendingChange, confirmationId: operationId },
    },
  },
  {
    title: 'confirmation for a different change',
    environment: installing,
    answer: { ...receipt, subject: { ...receipt.subject, change: { kind: 'restore' } } },
  },
  {
    title: 'explicit decline',
    environment: installing,
    answer: { ...receipt, answers: [{ kind: 'decision', part: 'main', approved: false }] },
  },
  {
    title: 'future generation',
    environment: installing,
    generation: row({ generation: storeGeneration + 1, pluginVersion: '5.0.0', updatedAt: at }),
  },
])(
  'native reopen performs no deciding write for $title',
  async ({ environment, answer, generation }) => {
    await temporaryProfile(async (fixture) => {
      await seed(fixture, environment, answer, generation)
      const writes = vi.fn<PutEffect>((put) => put())
      expect(await reopen(fixture, writes)).toEqual(
        environment === undefined ? undefined : row(environment),
      )
      expect(writes).not.toHaveBeenCalled()
    })
  },
)

test('native reopen settles repair at its prior aggregate and retains completed part checks', async () => {
  await temporaryProfile(async (fixture) => {
    const answer = { ...receipt, subject: { ...receipt.subject, change: { kind: 'restore' } } }
    const previousParts = stopped.parts.map((part) => ({
      ...part,
      state: part.part === 'search-model' ? 'failed' : part.state,
    }))
    const ownedPlacement = {
      slot: 'serving',
      installation: 'native',
      versions,
      assets: checkedAssets,
    }
    const prior = {
      ...installing,
      parts: stopped.parts,
      state: 'unavailable',
      pendingChange: null,
      ownedPlacement,
    }
    const pendingChange = {
      kind: 'restore',
      operationId,
      confirmationId,
      basisChecksum,
      slot: 'serving',
      installation: 'native',
      versions,
      previousState: 'unavailable',
      previousParts,
      assets: {},
    }
    await seed(fixture, { ...prior, pendingChange }, answer)
    expect(await reopen(fixture)).toEqual(row(prior))
    expect(await reopen(fixture)).toEqual(row(prior))
  })
})

test('native reopen preserves a failed install check already recorded after retirement', async () => {
  await temporaryProfile(async (fixture) => {
    const parts = installing.parts.map((part) =>
      part.part === 'vector-store' ? { ...part, state: 'failed', reason: 'startup-failed' } : part,
    )
    await seed(fixture, {
      ...installing,
      parts,
      pendingChange: { ...installing.pendingChange, assets: checkedAssets },
    })
    expect(await reopen(fixture)).toEqual(
      row({
        ...stopped,
        parts,
        ownedPlacement: {
          slot: install.slot,
          installation: 'native',
          versions,
          assets: checkedAssets,
        },
      }),
    )
  })
})

test('native reopen keeps the old update pair visible without claiming staging retirement', async ({
  onTestFinished,
}) => {
  const plan = await readFile(
    new URL('../../docs/contracts/local-search-installation-plan.md', import.meta.url),
    'utf8',
  )
  vi.stubGlobal('__dshLearnLocalSearchPins', parseLocalSearchPins(plan))
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  await temporaryProfile(async (fixture) => {
    const root = join(fixture.root, 'processing-environment')
    const serving = join(root, 'serving')
    const staged = join(root, 'staged')
    await mkdir(serving, { recursive: true })
    await mkdir(staged)
    await writeFile(join(serving, 'points'), 'serving data')
    await writeFile(join(staged, 'points'), 'unverified staging data')
    const { identity } = await inventory(root, ['serving'], 'parent')
    const answer = { ...receipt, subject: { ...receipt.subject, change: { kind: 'update' } } }
    const updating = {
      ...installing,
      state: 'updating',
      parts: parts.map((part) =>
        part.part === 'vector-store' ? { ...part, state: 'ready' } : part,
      ),
      ownedPlacement: { slot: 'serving', installation: 'native', versions, assets: checkedAssets },
      pendingChange: {
        kind: 'update',
        operationId,
        confirmationId,
        basisChecksum,
        installation: 'native',
        versions: { vectorStore: '2.0.0', searchModel: 'b4567', weights: 'new-weights' },
        assets: {},
        previous: { slot: 'serving', dataIdentity: identity, state: 'ready', versions },
        nextSlot: 'staged',
      },
    }
    await seed(fixture, updating, answer)
    const writes = vi.fn<PutEffect>((put) => put())
    const actual = await reopen(fixture, writes, async (processing) => {
      const signal = new AbortController().signal
      const observed = await processing.read(signal)
      assert.equal(observed.kind, 'view')
      const { environment } = observed.view
      expect(environment).toMatchObject({
        state: 'updating',
        pendingChange: { kind: 'update' },
      })
      expect(environment.parts).toContainEqual(parts.find(({ part }) => part === 'search-model'))
      expect(environment.parts.find(({ part }) => part === 'vector-store')).toMatchObject({
        version: '1.2.3',
        state: 'ready',
      })
      await expect(processing.stop(signal)).resolves.toEqual({ kind: 'stop-unconfirmed' })
    })
    expect(actual).toEqual(row(updating))
    expect(writes).not.toHaveBeenCalled()
    expect(await readFile(join(serving, 'points'), 'utf8')).toBe('serving data')
    expect(await readFile(join(staged, 'points'), 'utf8')).toBe('unverified staging data')
  })
})

test.each(['pending', 'switched', 'foreign old placement'])(
  'native reopen retires only the proved obsolete update placement (%s)',
  async (mode) => {
    await temporaryProfile(async (fixture) => {
      const root = join(fixture.root, 'processing-environment')
      for (const [slot, value] of [
        ['old', 'serving'],
        ['next', 'staging'],
      ] as const) {
        await mkdir(join(root, slot), { recursive: true })
        await writeFile(join(root, slot, 'points'), value)
      }
      const { identity } = await inventory(root, ['old'], 'parent')
      const serving = {
        ...installing,
        state: 'ready',
        parts: parts.map((part) =>
          part.part === 'vector-store' ? { ...part, state: 'ready' } : part,
        ),
        ownedPlacement: { slot: 'old', installation: 'native', versions, assets: checkedAssets },
        pendingChange: null,
      }
      const pending = {
        kind: 'update',
        operationId,
        confirmationId,
        basisChecksum,
        installation: 'native',
        versions: { vectorStore: '2.0.0', searchModel: 'b4567', weights: 'new-weights' },
        assets: {},
        previous: { slot: 'old', dataIdentity: identity, state: 'ready', versions },
        nextSlot: 'next',
      }
      const answer = { ...receipt, subject: { ...receipt.subject, change: { kind: 'update' } } }
      const updating = { ...serving, state: 'updating', pendingChange: pending }
      await seed(fixture, updating, answer)
      const switched = mode === 'switched'
      const currentSlot = switched ? 'next' : 'old'
      const retiredSlot = switched ? 'old' : 'next'
      const successor = {
        ...serving,
        parts: serving.parts.map((part) => {
          if (part.part === 'vector-store') return { ...part, version: '2.0.0' }
          if (part.part === 'search-model') return { ...part, version: 'b4567' }
          return part
        }),
        ownedPlacement: { ...serving.ownedPlacement, slot: 'next', versions: pending.versions },
      }
      if (switched) {
        await acknowledgeSwitch(fixture, {
          ...successor,
          switchedUpdate: {
            operationId,
            confirmationId,
            basisChecksum,
            previous: { slot: 'old', dataIdentity: identity },
            nextSlot: 'next',
          },
        })
      }
      if (mode === 'foreign old placement') {
        await rename(join(root, 'old'), join(root, 'foreign-sibling'))
        await mkdir(join(root, 'old'))
        await writeFile(join(root, 'old', 'points'), 'foreign replacement')
      }
      const old = await updatePlacement(root, 'old')
      const next = await updatePlacement(root, 'next')
      const events: string[] = []
      const staging = {
        createStage: unexpectedUpdateEffect,
        stageArtifact: unexpectedUpdateEffect,
        checkModel: unexpectedUpdateEffect,
        vectorStore: unexpectedUpdateEffect,
        source: unexpectedUpdateEffect,
        destination: unexpectedUpdateEffect,
        locate(slot) {
          if (slot === 'old') return Promise.resolve({ kind: 'owned', placement: old })
          if (slot === 'next') return Promise.resolve({ kind: 'owned', placement: next })
          return Promise.resolve({ kind: 'unproved' })
        },
        stop(placement) {
          events.push(`stopped:${placement.slot}`)
          return Promise.resolve(true)
        },
        async remove(placement, current) {
          assert.equal(current.slot, currentSlot)
          assert.equal(placement.slot, retiredSlot)
          await unlink(join(root, retiredSlot, 'points'))
          await rmdir(join(root, retiredSlot))
          events.push(`removed:${retiredSlot}`)
          return true
        },
      } satisfies UpdateStagingPorts
      const settled = await reopen(
        fixture,
        async (put, ready) => {
          expect(ready()).toBeUndefined()
          events.push('native-ack')
          await put()
        },
        undefined,
        staging,
      )
      if (mode === 'foreign old placement') {
        expect(settled).toEqual(row(updating))
        expect(events).toEqual([])
        expect(await readFile(join(root, 'old', 'points'), 'utf8')).toBe('foreign replacement')
        expect(await readFile(join(root, 'next', 'points'), 'utf8')).toBe('staging')
        return
      }
      const expected = row(switched ? successor : serving)
      const expectedEffects = [`stopped:${retiredSlot}`, `removed:${retiredSlot}`, 'native-ack']
      expect(settled).toEqual(expected)
      expect(events).toEqual(expectedEffects)
      expect(await readFile(join(root, currentSlot, 'points'), 'utf8')).toBe(
        switched ? 'staging' : 'serving',
      )
      expect(await reopen(fixture, undefined, undefined, staging)).toEqual(expected)
      expect(events).toEqual(expectedEffects)
    })
  },
)

async function acknowledgeSwitch({ db }: Fixture, value: unknown) {
  await withNativeStore(db, async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      const repository = bindProcessingEnvironmentRecord(
        store,
        createGenerationFence({ kind: 'current' }),
        () => {},
      )
      const record = parseProcessingEnvironmentRecord('profile', value)
      assert.ok(record)
      await expect(
        repository.write(record, { signal: new AbortController().signal }),
      ).resolves.toEqual({ kind: 'confirmed' })
    } finally {
      await store.close()
    }
  })
}

const unexpectedUpdateEffect = () => {
  throw new Error('Reopen cannot start or stage an update')
}

async function updatePlacement(root: string, slot: string) {
  const { identity } = await inventory(root, [slot], 'parent')
  return {
    slot,
    dataIdentity: `${identity.device}:${identity.inode}:${identity.birthtimeNs}`,
    verify() {},
  }
}

async function inventory(root: string, segments: string[], kind: 'file' | 'parent') {
  const { dev, ino, birthtimeNs } = await lstat(join(root, ...segments), { bigint: true })
  return {
    segments,
    kind,
    identity: { device: String(dev), inode: String(ino), birthtimeNs: String(birthtimeNs) },
  }
}

test.each(['present', 'already removed', 'foreign replacement'])(
  'native reopen checks the exact file-only removal (%s)',
  async (before) => {
    await temporaryProfile(async (fixture) => {
      const rootSegments = ['processing-environment']
      const target = [...rootSegments, 'approved']
      const root = join(fixture.root, ...rootSegments)
      const path = join(fixture.root, ...target)
      const untouched = join(root, 'not-approved')
      await mkdir(root)
      await writeFile(path, 'synthetic owned asset')
      await writeFile(untouched, 'synthetic foreign asset')
      const files = [
        await inventory(fixture.root, rootSegments, 'parent'),
        await inventory(fixture.root, target, 'file'),
      ]
      const answer = { ...receipt, subject: { ...receipt.subject, change: { kind: 'remove' } } }
      const retirement = { files, processSlots: [], images: [] }
      const pendingChange = {
        kind: 'remove',
        operationId,
        confirmationId,
        basisChecksum,
        retirement,
      }
      const removing = { ...installing, state: 'removing', pendingChange }
      await seed(fixture, removing, answer)
      if (before === 'already removed') await unlink(path)
      if (before === 'foreign replacement') {
        await rename(path, join(root, 'displaced'))
        await writeFile(path, 'foreign replacement')
      }
      const decidingWrites = vi.fn<PutEffect>((put) => put())
      const settled = await reopen(fixture, decidingWrites)
      expect(await readFile(untouched, 'utf8')).toBe('synthetic foreign asset')
      if (before === 'foreign replacement') {
        expect(settled).toEqual(row(removing))
        expect(decidingWrites).not.toHaveBeenCalled()
        expect(await readFile(path, 'utf8')).toBe('foreign replacement')
        return
      }
      expect(settled).toMatchObject(
        row({ state: 'not-installed', choice: 'accepted', pendingChange: null }),
      )
      await expect(lstat(path)).rejects.toMatchObject({ code: 'ENOENT' })
      expect(await reopen(fixture, decidingWrites)).toEqual(settled)
      expect(decidingWrites).toHaveBeenCalledTimes(1)
    })
  },
)
