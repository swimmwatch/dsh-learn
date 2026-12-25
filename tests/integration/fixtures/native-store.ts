import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import * as domain from '@deepseek-ai/dsh-storage-domain'

export type Context = Parameters<typeof domain.apply>[0]

/**
 * @param path The test-owned database path.
 * @param exercise The test using the real native domain facility.
 */
export async function withNativeStore(
  path: string,
  exercise: (facility: domain.DomainFacility, ctx: Context) => Promise<void>,
) {
  // Use the domain package's own peers and the plugin's locked SQLite dependency.
  const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
  const learn = createRequire(new URL('../../../packages/learn/package.json', import.meta.url))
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
        await exercise(facility, ctx)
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
