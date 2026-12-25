import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import * as domain from '@deepseek-ai/dsh-storage-domain'
import { expect, test } from 'vitest'

import { parseLastPlaceRecord } from '../../packages/learn/src/host/reading/storage/last-place-record.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { recordId } from '../../packages/learn/src/host/storage/record-formats.ts'
import { dependentRecordError } from '../../packages/learn/src/host/storage/record-read-errors.ts'
import { createRecordReader } from '../../packages/learn/src/host/storage/record-reader.ts'

type Context = Parameters<typeof domain.apply>[0]

async function withNativeStore(
  path: string,
  exercise: (facility: domain.DomainFacility) => Promise<void>,
) {
  // Use the domain package's own peers and the plugin's locked SQLite dependency.
  const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
  const learn = createRequire(new URL('../../packages/learn/package.json', import.meta.url))
  const cordis = pathToFileURL(peers.resolve('@deepseek-ai/cordis')).href
  const hub = pathToFileURL(peers.resolve('@deepseek-ai/dsh-storage')).href
  const backend = pathToFileURL(learn.resolve('@deepseek-ai/dsh-storage-sqlite')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const { default: storage } = (await import(hub)) as { default: (ctx: Context) => void }
  const sqlite = (await import(backend)) as {
    apply: (ctx: Context, config: { path: string }) => void
  }
  const ctx = new Context()
  const hubMount = ctx.plugin(storage)
  try {
    await hubMount
    const sqliteMount = ctx.plugin(sqlite, { path })
    try {
      await sqliteMount
      const domainMount = ctx.plugin(domain, { backend: 'sqlite' })
      try {
        await domainMount
        const facility = ctx.get('storageDomain')
        if (!(facility instanceof domain.DomainFacility))
          throw new Error('Storage domain not mounted')
        await exercise(facility)
      } finally {
        await domainMount.dispose()
      }
    } finally {
      await sqliteMount.dispose()
    }
  } finally {
    await hubMount.dispose()
  }
}

test('reopens version 1 with raw JSON, null and inert prototype names', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-records-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'fixture.sqlite')
  const record = {
    nested: { ['__proto__']: { fixtureMarker: true } },
    values: ['1', 1, false, null],
  }

  expect(nativeDomain.name).toBe('dsh_learn')
  expect(nativeDomain.version).toBe(1)
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put('empty', null)
    await store.table('courses').put('__proto__', record)
    await store.close()
  })

  await withNativeStore(path, async (facility) => {
    const reopened = await facility.open(nativeDomain)
    const courses = reopened.table('courses')
    expect(courses.get('empty')).toBeNull()
    expect(courses.get('missing')).toBeUndefined()
    const occupant = courses.get('__proto__')
    expect(occupant).toStrictEqual(record)
    assert(typeof occupant === 'object' && occupant !== null && 'nested' in occupant)
    assert(typeof occupant.nested === 'object' && occupant.nested !== null)
    expect(Object.hasOwn(occupant.nested, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(occupant.nested)).toBe(Object.prototype)
    await reopened.close()
  })
})

test('reads strict records beside occupied damaged keys after SQLite reopen', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-records-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'fixture.sqlite')
  const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
  const stepId = '581f6126-6b77-491c-8f64-477a311a9884'
  const data = { courseId, stepId, openedAt: '2026-01-02T03:04:05.000Z' }
  const olderId = 'c0d0e35d-6390-4617-9620-48b328448a38'
  const newerId = 'af81c98b-2d46-404a-86fa-2b4824490533'
  const brokenId = '68b09a34-4ca6-4715-a30d-db26a580531c'
  const profileId = 'f7a2c157-f777-437c-ab2c-d6409cb3eaec'
  const rejectedId = 'c769529c-7a73-4612-99df-f29fe720573e'
  const malformedId = '3043967c-6282-4e16-a52d-bf04cc036bcc'
  const current = { v: 2, owner: courseId, data }
  const rows = new Map<string, unknown>([
    [courseId, current],
    ['spoofed', { ...current, unexpected: true }],
    [stepId, { ...current, owner: stepId }],
    ['null', null],
    [olderId, { v: 1, owner: olderId, data: { courseId: olderId, stepId } }],
    [newerId, { v: 3, owner: newerId, data: 'future fixture contents' }],
    [brokenId, { v: 1, owner: brokenId, data: false }],
    [profileId, { ...current, owner: '', data: { ...data, courseId: profileId } }],
    [rejectedId, { v: 1, owner: rejectedId, data: null }],
    [malformedId, { v: '2', owner: courseId }],
  ])
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    for (const [key, value] of rows) await store.table('last_places').put(key, value)
    await store.close()
  })
  await withNativeStore(path, async (facility) => {
    const reopened = await facility.open(nativeDomain)
    const table = reopened.table('last_places')
    const diagnostics: unknown[] = []
    const reader = createRecordReader(
      'last_places',
      table,
      {
        version: 2,
        parse: parseLastPlaceRecord,
        ownerOf: (place) => place.courseId,
        ownerFromKey: (key) => (recordId.safeParse(key).success ? key : undefined),
        translations: new Map([
          [
            1,
            (old) => {
              if (old === null) throw new Error('Rejected test version')
              if (typeof old !== 'object') return
              return { ...old, openedAt: '2026-01-03T03:04:05.000Z' }
            },
          ],
        ]),
      },
      (diagnostic) => diagnostics.push(diagnostic),
    )
    expect(reader.read(courseId)).toStrictEqual({ kind: 'readable', owner: courseId, data })
    expect(reader.read('absent')).toStrictEqual({ kind: 'missing' })
    expect(reader.read(stepId)).toStrictEqual({
      kind: 'unreadable',
      owner: stepId,
      problem: 'damaged',
    })
    expect(reader.read('null')).toStrictEqual({
      kind: 'unreadable',
      owner: null,
      problem: 'damaged',
    })
    expect(reader.course(courseId).records).toStrictEqual([[courseId, reader.read(courseId)]])
    expect(reader.course(courseId).unreadableProfileRecords).toStrictEqual(['spoofed', 'null'])
    const translated = { courseId: olderId, stepId, openedAt: '2026-01-03T03:04:05.000Z' }
    expect(reader.course(olderId).records).toStrictEqual([
      [olderId, { kind: 'readable', owner: olderId, data: translated }],
    ])
    expect(reader.course(brokenId).records).toStrictEqual([
      [brokenId, { kind: 'unreadable', owner: brokenId, problem: 'damaged' }],
    ])
    expect(reader.course(malformedId).records).toStrictEqual([
      [malformedId, { kind: 'unreadable', owner: malformedId, problem: 'damaged' }],
    ])
    const later = reader.read(newerId)
    assert(later.kind === 'unreadable')
    expect(later).toStrictEqual({
      kind: 'unreadable',
      owner: newerId,
      problem: 'newer-version',
      version: 3,
    })
    expect(
      dependentRecordError('course', newerId, later, (version) =>
        version === 3 ? '4.0.0' : undefined,
      ),
    ).toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'course', id: newerId, reason: 'record-newer' },
      message: 'Обновите DSH Learn до версии 4.0.0 или новее.',
    })
    expect(dependentRecordError('course', newerId, later).message).toBe(
      'Обновите DSH Learn до последней версии.',
    )
    const broken = reader.read(brokenId)
    assert(broken.kind === 'unreadable')
    expect(dependentRecordError('course', brokenId, broken)).toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'course', id: brokenId, reason: 'record-damaged' },
    })
    expect(diagnostics).toContainEqual({
      table: 'last_places',
      key: newerId,
      problem: 'newer-version',
    })
    expect(diagnostics).toContainEqual({ table: 'last_places', key: brokenId, problem: 'damaged' })
    expect(reader.read(rejectedId)).toStrictEqual({
      kind: 'unreadable',
      owner: rejectedId,
      problem: 'damaged',
    })
    expect(reader.read(profileId)).toStrictEqual({
      kind: 'unreadable',
      owner: profileId,
      problem: 'damaged',
    })
    const withoutKeyOwner = createRecordReader(
      'last_places',
      table,
      {
        version: 2,
        parse: parseLastPlaceRecord,
        ownerOf: (place) => place.courseId,
      },
      () => {},
    )
    expect(withoutKeyOwner.read(profileId)).toStrictEqual({
      kind: 'unreadable',
      owner: null,
      problem: 'damaged',
    })
    expect(withoutKeyOwner.read(olderId)).toStrictEqual({
      kind: 'unreadable',
      owner: olderId,
      problem: 'damaged',
    })
    expect(new Map(table.entries())).toStrictEqual(rows)
    await reopened.close()
  })
})
