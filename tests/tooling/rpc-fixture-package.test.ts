import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import { buildPlugin } from '../../scripts/build.ts'
import { packageProblems, readArchive } from '../../scripts/package-check/archive.ts'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const fixture = ['packages', 'rpc-fixture']

function runNode(cwd: string, ...args: string[]): void {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
}

function pack(cwd: string, destination: string, basename: string): Map<string, Buffer> {
  const pnpm = process.env.npm_execpath
  assert.ok(pnpm, 'Run the packaging regression through pnpm run test')
  runNode(cwd, pnpm, 'pack', '--pack-destination', destination)
  return readArchive(readFileSync(join(destination, basename)))
}

function contents(files: Map<string, Buffer>, path: string): string {
  const entry = files.get(path)
  assert.ok(entry, `Archive is missing ${path}`)
  return entry.toString('utf8')
}

function typecheckClient(pkg: string): void {
  const probe = join(pkg, 'client-probe.ts')
  writeFileSync(
    probe,
    `
import 'dsh-learn-rpc-fixture/remote'
import type { apply } from './src/client/index.ts'

export async function probe(ctx: Parameters<typeof apply>[0]) {
  const remote = ctx.remote['rpc-fixture']
  const echo = await remote.echo({ text: 'sample' })
  if (echo.ok) echo.value.text satisfies string
  const failure = await remote.fail({ text: 'sample' })
  if (!failure.ok && failure.error.code === 'rpc-fixture/rejected') {
    failure.error.details.text satisfies string
  }
  for await (const item of remote.watch({ cursor: 0 })) item.cursor satisfies 1 | 2 | 3 | 4
  // @ts-expect-error The generated entry must reject a malformed request at compile time.
  await remote.echo({ text: 42 })
}
`,
  )
  runNode(
    pkg,
    fileURLToPath(import.meta.resolve('typescript/bin/tsc')),
    '--ignoreConfig',
    '--strict',
    '--noEmit',
    '--skipLibCheck',
    '--target',
    'ES2022',
    '--module',
    'NodeNext',
    probe,
  )
}

function verifyFixture(archive: Map<string, Buffer>): void {
  assert.deepEqual([...archive.keys()].sort(), [
    'cordis.patch.yml',
    'lib/client.js',
    'lib/host-types.js',
    'lib/index.js',
    'lib/typert.host.d.ts',
    'lib/typert.host.js',
    'lib/typert.remote-client.d.ts',
    'lib/typert.remote-client.d.ts.map',
    'lib/typert.remote-client.js',
    'lib/types/host/index.d.ts',
    'lib/types/host/types.d.ts',
    'package.json',
    'src/host/index.ts',
    'src/host/types.ts',
  ])
  // The generated Web entry intentionally bundles the pure protocol leaf, not the Host root.
  const client = contents(archive, 'lib/client.js')
  assert.match(client, /^\s*inject: \(\) => inject,?$/m)
  assert.match(client, /\b(?:var|const) inject = \["remote"\]/)
  assert.match(client, /__dshLearnRpcFixture/)
  const bundledDsh = [...client.matchAll(/^\/\/ .*node_modules\/(@deepseek-ai\/\S+)$/gm)]
  assert.deepEqual(
    bundledDsh.map((match) => match[1]),
    ['@deepseek-ai/dsh-typert-protocol/lib/types/remote-info.js'],
  )
  assert.deepEqual(packageProblems(archive), [
    'lib/client.js inlines the host module @deepseek-ai/dsh-typert-protocol',
  ])
}

test('packs the generated Host and Web fixture without putting it in the product', async () => {
  const local = join(repo, '.local')
  mkdirSync(local, { recursive: true })
  const root = mkdtempSync(join(local, 'rpc fixture-'))
  try {
    const pkg = join(root, ...fixture)
    cpSync(join(repo, 'tests', 'fixtures', 'rpc', ...fixture), pkg, { recursive: true })
    cpSync(
      join(repo, 'tests', 'fixtures', 'rpc', 'tsconfig.host.json'),
      join(root, 'tsconfig.host.json'),
    )
    const protocol = join(root, 'packages', 'protocol-build-only')
    cpSync(join(repo, 'packages', 'protocol-build-only'), protocol, { recursive: true })
    const installed = new URL(import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
    symlinkSync(
      fileURLToPath(new URL('../../', installed)),
      join(protocol, 'node_modules'),
      'junction',
    )
    const resolveDependency = createRequire(installed).resolve
    const zod = join(root, 'node_modules', 'zod')
    mkdirSync(dirname(zod), { recursive: true })
    symlinkSync(dirname(resolveDependency('zod/package.json')), zod, 'junction')
    await buildPlugin(root, pkg)
    typecheckClient(pkg)

    const archive = pack(pkg, root, 'dsh-learn-rpc-fixture-0.0.0.tgz')
    verifyFixture(archive)
    const manifest: unknown = JSON.parse(contents(archive, 'package.json'))
    assert.ok(manifest && typeof manifest === 'object' && 'exports' in manifest)
    assert.partialDeepStrictEqual(manifest.exports, {
      './typert': { types: './lib/typert.host.d.ts', default: './lib/typert.host.js' },
      './remote': {
        types: './lib/typert.remote-client.d.ts',
        default: './lib/typert.remote-client.js',
      },
    })
    const map = JSON.parse(contents(archive, 'lib/typert.remote-client.d.ts.map')) as {
      sources: string[]
    }
    assert.ok(map.sources.length > 0)
    for (const source of map.sources) {
      const target = new URL(source, 'https://archive.invalid/lib/typert.remote-client.d.ts.map')
      assert.ok(
        archive.has(decodeURIComponent(target.pathname.slice(1))),
        `Missing map source ${source}`,
      )
    }

    const productRoot = join(repo, 'packages', 'learn')
    const productManifest = JSON.parse(readFileSync(join(productRoot, 'package.json'), 'utf8')) as {
      version: string
    }
    const product = pack(productRoot, root, `dsh-learn-${productManifest.version}.tgz`)
    assert.deepEqual(packageProblems(product), [])
    assert.doesNotMatch(contents(product, 'lib/client.js'), /__dshLearnRpcFixture/)
    assert.doesNotMatch(contents(product, 'package.json'), /rpc-fixture|"\.\/typert"|"\.\/remote"/)
    assert.ok(
      [...product.keys()].every((path) => !/rpc-fixture|typert\.(?:host|remote-client)/.test(path)),
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 30_000)
