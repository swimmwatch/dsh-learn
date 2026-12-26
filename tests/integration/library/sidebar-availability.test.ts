import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { remoteMethods } from '@deepseek-ai/dsh-typert-protocol'
import { expect, test, vi } from 'vitest'

import { apply } from '../../../packages/learn/src/host/index.ts'
import type { BundleInventory } from '../../../packages/learn/src/host/sidebar-availability.ts'

type Context = Parameters<typeof apply>[0]
type BundleEntry = Awaited<ReturnType<BundleInventory['listBundles']>>[number]

const profileEntryWithoutVersion = {
  name: 'dsh-better-sidebar',
  availability: 'profile',
  enabled: true,
} as const satisfies BundleEntry
const profileEntry = { ...profileEntryWithoutVersion, version: '0.36.0' }

async function hostContext(): Promise<Context> {
  const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
  const cordis = pathToFileURL(peers.resolve('@deepseek-ai/cordis')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  return new Context()
}

function learn(ctx: Context) {
  const service = ctx.get('dshLearn') as { readSidebarAvailability(): Promise<unknown> } | undefined
  if (service === undefined) throw new Error('DSH Learn not mounted')
  return service
}

test('reads the enabled bundle by exact name before Client activation', async () => {
  const ctx = await hostContext()
  const entry = {
    ...profileEntry,
    availability: 'installation',
    installed: false,
    source: 'fixture-only source specifier',
    rows: [],
  } as const
  const listBundles = vi.fn<BundleInventory['listBundles']>().mockResolvedValue([entry])
  ctx.provide('pluginManager', { listBundles })
  const mount = ctx.plugin(apply)
  try {
    await mount
    await expect(learn(ctx).readSidebarAvailability()).resolves.toStrictEqual({
      kind: 'supported',
      version: '0.36.0',
    })
    expect(listBundles).toHaveBeenCalledExactlyOnceWith({ names: ['dsh-better-sidebar'] })
    expect(remoteMethods(learn(ctx)).map(({ method }) => method)).not.toContain(
      'readSidebarAvailability',
    )
  } finally {
    await mount.dispose()
  }
})

test.each([
  { version: '0.37.0', sign: { kind: 'unchecked', version: '0.37.0' } },
  { version: '0.37.0-rc.2', sign: { kind: 'unchecked', version: '0.37.0-rc.2' } },
  { version: undefined, sign: { kind: 'unknown' } },
  { version: '', sign: { kind: 'unknown' } },
  { version: 'file:fixture-profile/bundle', sign: { kind: 'unchecked' } },
])('distinguishes an unchecked or unreadable version ($version)', async ({ version, sign }) => {
  const ctx = await hostContext()
  const bundle =
    version === undefined ? profileEntryWithoutVersion : { ...profileEntryWithoutVersion, version }
  const inventory: BundleInventory = { listBundles: () => Promise.resolve([bundle]) }
  ctx.provide('pluginManager', inventory)
  const mount = ctx.plugin(apply)
  try {
    await mount
    await expect(learn(ctx).readSidebarAvailability()).resolves.toStrictEqual(sign)
  } finally {
    await mount.dispose()
  }
})

const nativeAnchor = process.env.DSH_LEARN_PLUGIN_MANAGER_ANCHOR

async function loadNativeManager(anchor: string) {
  const require = createRequire(anchor)
  const packageName = '@deepseek-ai/dsh-plugin-manager'
  const manifest = JSON.parse(
    await readFile(require.resolve(`${packageName}/package.json`), 'utf8'),
  ) as {
    name: string
    version: string
  }
  if (manifest.name !== packageName || manifest.version !== '0.3.0-rc.4') {
    throw new Error('Sidebar availability test requires native Plugin Manager 0.3.0-rc.4')
  }
  const entry = pathToFileURL(require.resolve(packageName)).href
  const { PluginManager } = (await import(entry)) as {
    PluginManager: new (ctx: Context, config: object) => BundleInventory
  }
  return PluginManager
}

test.skipIf(!nativeAnchor)(
  'reads the supported version through native Plugin Manager (requires DSH_LEARN_PLUGIN_MANAGER_ANCHOR)',
  async () => {
    if (!nativeAnchor) throw new Error('Native test anchor is not set')
    const PluginManager = await loadNativeManager(nativeAnchor)
    const home = await mkdtemp(join(tmpdir(), 'dsh-learn-sidebar-inventory-'))
    const dir = join(home, 'profiles', 'test')
    const installAnchor = join(home, 'package.json')
    const patchPath = join(dir, 'cordis.patch.yml')
    const bundleName = 'dsh-better-sidebar'
    const bundleDir = join(dir, 'node_modules', bundleName)
    try {
      await mkdir(bundleDir, { recursive: true })
      await writeFile(installAnchor, '{}')
      await writeFile(
        join(dir, 'package.json'),
        JSON.stringify({
          dependencies: { [bundleName]: '0.36.0' },
          dsh: { profile: { bundles: [bundleName] } },
        }),
      )
      await writeFile(
        join(bundleDir, 'package.json'),
        JSON.stringify({
          name: bundleName,
          version: '0.36.0',
          dsh: { bundle: { patch: './patch.yml' } },
        }),
      )
      await writeFile(join(bundleDir, 'patch.yml'), '[]\n')

      const ctx = await hostContext()
      ctx.provide('profileContext', {
        name: 'test',
        dir,
        home,
        cwd: home,
        installAnchor,
        patchPath,
        startedBundles: [],
        overlayPaths: [],
        telemetryDisabledEnv: undefined,
      })
      ctx.provide('loader', { entries: () => [] })
      const manager = ctx.plugin(PluginManager, {})
      try {
        await manager
        const mount = ctx.plugin(apply)
        try {
          await mount
          await expect(learn(ctx).readSidebarAvailability()).resolves.toStrictEqual({
            kind: 'supported',
            version: '0.36.0',
          })
        } finally {
          await mount.dispose()
        }
      } finally {
        await manager.dispose()
      }
    } finally {
      await rm(home, { recursive: true, force: true })
    }
  },
)

test('reads optional inventory per call and distinguishes rejection from absence', async () => {
  const ctx = await hostContext()
  const mount = ctx.plugin(apply)
  try {
    await mount
    const service = learn(ctx)
    await expect(service.readSidebarAvailability()).resolves.toStrictEqual({ kind: 'unknown' })

    const listBundles = vi.fn<BundleInventory['listBundles']>()
    listBundles.mockRejectedValueOnce(new Error('fixture-only profile details'))
    listBundles.mockResolvedValueOnce([profileEntry])
    const dispose = ctx.provide('pluginManager', { listBundles })
    try {
      await expect(service.readSidebarAvailability()).resolves.toStrictEqual({ kind: 'unknown' })
      expect(listBundles).toHaveBeenCalledTimes(1)
      await expect(service.readSidebarAvailability()).resolves.toStrictEqual({
        kind: 'supported',
        version: '0.36.0',
      })
      expect(listBundles).toHaveBeenCalledTimes(2)
    } finally {
      dispose()
    }
    await expect(service.readSidebarAvailability()).resolves.toStrictEqual({ kind: 'unknown' })
  } finally {
    await mount.dispose()
  }
})

test.each([
  { reason: 'absent', bundles: [] },
  { reason: 'an unrelated bundle', bundles: [{ ...profileEntry, name: 'unrelated-package' }] },
  { reason: 'disabled', bundles: [{ ...profileEntry, enabled: false }] },
  { reason: 'errored', bundles: [{ ...profileEntry, error: { code: 'not-bundle' } }] },
  {
    reason: 'catalog-only',
    bundles: [{ ...profileEntry, availability: 'missing' } satisfies BundleEntry],
  },
])('reports unavailable for $reason inventory', async ({ bundles }) => {
  const ctx = await hostContext()
  const inventory: BundleInventory = { listBundles: () => Promise.resolve(bundles) }
  ctx.provide('pluginManager', inventory)
  const mount = ctx.plugin(apply)
  try {
    await mount
    await expect(learn(ctx).readSidebarAvailability()).resolves.toStrictEqual({
      kind: 'unavailable',
    })
  } finally {
    await mount.dispose()
  }
})
