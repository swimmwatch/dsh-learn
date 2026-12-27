import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Context } from './native-store.ts'

type LocaleConfig = { preference: string }
type Loader = {
  await(): Promise<void>
  update(id: string, options: { config: LocaleConfig }): Promise<void>
}

/**
 * @param ctx The native store's Host context, shared with the tools.
 * @param home An owned temporary profile home.
 * @param dir Its profile directory.
 * @returns A way to change the mounted native locale setting, when the Host SDK is installed.
 */
export async function mountNativeCourseLocale(ctx: Context, home: string, dir: string) {
  const install = process.env.DSH_INSTALL_DIR
  if (!install) return
  const installAnchor = join(install, 'package.json')
  const resolve = createRequire(installAnchor).resolve
  const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T
  const [{ default: Loader }, { mountRootInclude }] = await Promise.all([
    load<{ default: new (ctx: Context) => Loader }>('@deepseek-ai/cordis-plugin-loader'),
    load<{ mountRootInclude: (ctx: Context, path: string) => Promise<object | undefined> }>(
      '@deepseek-ai/dsh-app-boot',
    ),
  ])
  const configPath = join(dir, 'cordis.json')
  const patchPath = join(dir, 'cordis.patch.yml')
  await writeFile(join(dir, 'package.json'), '{}')
  await writeFile(
    configPath,
    JSON.stringify([
      { id: 'config-editor', name: pathToFileURL(resolve('@deepseek-ai/dsh-config-editor')).href },
      { id: 'settings', name: pathToFileURL(resolve('@deepseek-ai/dsh-settings')).href },
      {
        id: 'locale',
        name: pathToFileURL(resolve('@deepseek-ai/dsh-client-locale')).href,
        config: { preference: 'ru' },
      },
    ]),
  )
  ctx.provide('profileContext', { home, name: 'test-profile', dir, patchPath, installAnchor })
  const loaderMount = ctx.plugin(Loader)
  await loaderMount
  assert(await mountRootInclude(ctx, configPath))
  const loader = ctx.get('loader') as Loader | undefined
  assert(loader)
  await loader.await()
  assert(ctx.get('settings'), 'Native settings have not mounted')
  return {
    set: (preference: string) => loader.update('include:locale', { config: { preference } }),
    dispose: () => loaderMount.dispose(),
  }
}
