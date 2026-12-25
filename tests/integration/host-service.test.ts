import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { TypertClientContextAdapter } from '@deepseek-ai/dsh-typert-protocol'
import { expect, test, vi } from 'vitest'

import * as sourceHost from '../../packages/learn/src/host/index.ts'
import { tryAcquireProfileLock } from '../../packages/learn/src/host/storage/profile-lock.ts'

type Context = Parameters<TypertClientContextAdapter['identity']>[0]
type Gate = { databasePath: string; fresh: boolean; fail(): void }
const gateKey = 'dshLearnProfileStoreLock'
const readGate = (ctx: Context): Gate | undefined => ctx.get(gateKey) as Gate | undefined
const readiness = (ctx: Context): { wait(): Promise<unknown> } =>
  ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }

async function loadHost() {
  // Use the Cordis peer of the same installed protocol that the built Host uses.
  const requireProtocolPeer = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
  const cordis = pathToFileURL(requireProtocolPeer.resolve('@deepseek-ai/cordis')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const entry = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(entry)) as typeof sourceHost
  return { Context, host }
}

test('the built Host starts and removes the named service without a store', async () => {
  const { Context, host } = await loadHost()
  const ctx = new Context()
  const readService = (): unknown => ctx.get('dshLearn')
  const plugin = ctx.plugin(host)
  try {
    await plugin
    expect(readService()).toMatchObject({
      typertRemote: { serviceKey: 'dshLearn', namespace: 'dsh-learn' },
    })
    expect(readGate(ctx)).toBeUndefined()
  } finally {
    await plugin.dispose()
  }
  expect(readService()).toBeUndefined()
})

async function releaseProbe(path: string) {
  const lock = await tryAcquireProfileLock(path)
  if (lock.status === 'acquired') await lock.release()
  return lock.status
}

async function profile(ctx: Context, home: string, name: string) {
  const dir = join(home, 'profiles', name)
  await mkdir(join(dir, 'dsh-learn'), { recursive: true })
  ctx.provide('profileContext', { home, name, dir })
  return join(dir, 'dsh-learn', 'courses.sqlite')
}

test('isolated launcher profiles gate native consumers and capture pre-open freshness', async () => {
  const { Context } = await loadHost()
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh home обучение ')))
  const root = new Context()
  root.provide('storageDomain', 'foreign')
  try {
    for (const name of ['Русский профиль', 'second profile']) {
      const ctx = root.isolate('profileContext').isolate('storageDomain').isolate('lateRoute')
      const databasePath = await profile(ctx, home, name)
      const fresh = name === 'Русский профиль'
      if (!fresh) await writeFile(`${databasePath}-wal`, '')
      const consumer = ctx.inject([gateKey, 'lateRoute'], (child) => {
        child.provide('storageDomain', {})
        child.provide('dshLearnPrivateStore', true)
      })
      const plugin = ctx.plugin(sourceHost)
      try {
        await plugin
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const opening = readiness(ctx).wait()
        await vi.advanceTimersByTimeAsync(4000)
        await expect(opening).resolves.toBe('route-missing')
        ctx.provide('lateRoute', true)
        await expect(readiness(ctx).wait()).resolves.toBe('ready')
        expect(readGate(ctx)).toMatchObject({ databasePath, fresh })
        expect(root.get('storageDomain')).toBe('foreign')
      } finally {
        vi.useRealTimers()
        await plugin.dispose()
        await consumer.dispose()
      }
    }
    const escaped = join(home, 'escaped')
    const aliased = join(home, 'aliased')
    const conflict = join(home, 'profiles', 'second profile')
    await mkdir(aliased)
    await symlink(join(home, '..'), escaped, 'junction')
    await symlink(home, join(aliased, 'dsh-learn'), 'junction')
    for (const dir of [null, undefined, 'relative', home, escaped, aliased, conflict]) {
      const ctx = new Context()
      ctx.provide('profileContext', dir === null ? undefined : { home, name: 'rejected', dir })
      if (dir === conflict) ctx.provide(gateKey, 'foreign')
      const plugin = ctx.plugin(sourceHost)
      try {
        await plugin
        await expect(readiness(ctx).wait()).resolves.toBe('not-open')
        if (dir === conflict)
          expect(await releaseProbe(join(dir, 'dsh-learn', 'courses.sqlite'))).toBe('acquired')
      } finally {
        await plugin.dispose()
      }
    }
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
test.each([false, true])('drains after retry (startup failure: %s)', async (fails) => {
  const { Context } = await loadHost()
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh contention ')))
  const ctx = new Context()
  const path = await profile(ctx, home, 'contended')
  const incumbent = await tryAcquireProfileLock(path)
  if (incumbent.status !== 'acquired') throw new Error('test lock unavailable')
  const draining = Promise.withResolvers<undefined>()
  const drained = Promise.withResolvers<undefined>()
  let activations = 0
  const consumer = ctx.inject([gateKey], (child) => {
    activations++
    child.effect(() => async () => {
      draining.resolve(undefined)
      await drained.promise
    })
    if (fails) readGate(child)?.fail()
    else {
      child.provide('storageDomain', {})
      child.provide('dshLearnPrivateStore', true)
    }
  })
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout', 'setInterval'] })
  const plugin = ctx.plugin(sourceHost)
  try {
    await plugin
    await expect(readiness(ctx).wait()).resolves.toBe('not-open')
    expect(activations).toBe(0)
    await incumbent.release()
    await vi.advanceTimersByTimeAsync(4999)
    await expect(readiness(ctx).wait()).resolves.toBe('not-open')
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(activations).toBe(0)
    await expect(readiness(ctx).wait()).resolves.toBe(fails ? 'not-open' : 'ready')
    if (!fails) void plugin.dispose()
    await draining.promise
    expect(await releaseProbe(path)).toBe('contended')
    drained.resolve(undefined)
    vi.useRealTimers()
    await vi.waitFor(async () => {
      expect(await releaseProbe(path)).toBe('acquired')
    })
  } finally {
    vi.useRealTimers()
    drained.resolve(undefined)
    await plugin.dispose()
    await consumer.dispose()
    await incumbent.release()
    await rm(home, { recursive: true, force: true })
  }
})
