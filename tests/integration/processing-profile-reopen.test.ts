import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import * as host from '../../packages/learn/src/host/index.ts'
import type { bindProcessingEnvironment } from '../../packages/learn/src/host/materials/service/processing-environment.ts'
import { storeGeneration } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { STORE_OPEN } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../packages/learn/src/host/storage/store-readiness.ts'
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
const plan = ['install', 'fixture-install', 'native', ['1.2.3', 'b4321', 'fixture-weights']]
const basis = (answer: typeof receipt, plan: unknown) =>
  `sha256:${createHash('sha256')
    .update(
      JSON.stringify([
        'dsh-learn:processing-decision:v1',
        confirmationId,
        answer.subject.change.kind,
        answer.shown,
        'fixture-session',
        'fixture-call',
        at,
        operationId,
        plan,
      ]),
    )
    .digest('hex')}`
const basisChecksum = basis(receipt, plan)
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
 * @returns The raw deciding row observed from the actual native reopen.
 */
async function reopen(
  { home, dir, db }: Fixture,
  putEffect?: PutEffect,
  onReady?: (processing: ReturnType<typeof bindProcessingEnvironment>) => Promise<void>,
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
    const mount = ctx.plugin(host)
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
        assets: {
          'vector-store': {
            name: 'staged-program',
            identity: { device: '1', inode: '2', birthtimeNs: '3' },
            checksum: `sha256:${'a'.repeat(64)}`,
          },
        },
      },
    },
  },
  {
    title: 'different operation',
    environment: {
      ...installing,
      pendingChange: { ...installing.pendingChange, operationId: confirmationId },
    },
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
    const previousPartBasis = previousParts.map((part) => [
      part.part,
      part.installation,
      part.state,
      part.version,
      null,
      null,
      part.downloadedBytes,
      [],
      [],
      null,
    ])
    const basisProof = basis(answer, [
      'restore',
      'serving',
      'native',
      plan[3],
      'unavailable',
      previousPartBasis,
    ])
    const prior = { ...installing, parts: stopped.parts, state: 'unavailable', pendingChange: null }
    const pendingChange = {
      kind: 'restore',
      operationId,
      confirmationId,
      basisChecksum: basisProof,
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
      const fileBasis = files.map(({ segments, kind, identity }) => [
        segments,
        kind,
        identity.device,
        identity.inode,
        identity.birthtimeNs,
      ])
      const pendingChange = {
        kind: 'remove',
        operationId,
        confirmationId,
        basisChecksum: basis(answer, ['remove', fileBasis, [], []]),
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
