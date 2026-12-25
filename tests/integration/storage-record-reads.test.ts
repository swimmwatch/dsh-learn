import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import * as domain from '@deepseek-ai/dsh-storage-domain'
import { expect, test } from 'vitest'

import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'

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
