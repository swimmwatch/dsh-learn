import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { satisfies, subset } from 'semver'
import { test } from 'vitest'

import { BETTER_SIDEBAR_SPEC, DSH_VERSION } from '../../scripts/stand/layout.ts'

const root = new URL('../../', import.meta.url)
const plugin = new URL('packages/learn/', root)
const read = (path: string, base = root): string => readFileSync(new URL(path, base), 'utf8')
const manifest = JSON.parse(read('package.json', plugin)) as {
  name: string
  engines: { dsh: string; node: string }
  exports: unknown
  files: string[]
  dsh: { bundle: { patch: string }; client: { platform: string } }
}

// Read `engines.node` of each block in the `packages:` section of a pnpm v9 lockfile.
function lockedNodeRanges(packages: string): Map<string, string> {
  const ranges = new Map<string, string>()
  for (const block of packages.split('\n\n')) {
    const name = /^ {2}'?(\S+?)'?:$/m.exec(block)?.[1]
    const range = /^ {4}engines: \{node: '?([^',}]+)'?[,}]/m.exec(block)?.[1]
    if (name !== undefined && range !== undefined) ranges.set(name, range)
  }
  return ranges
}

test('the package targets exactly the verified DSH release and its Node range', () => {
  // A caret on a prerelease would admit later 0.3 releases nobody has verified.
  assert.equal(manifest.engines.dsh, '0.3.0-rc.4')
  assert.equal(manifest.engines.dsh, DSH_VERSION)
  // engines.node of @deepseek-ai/dsh 0.3.0-rc.4.
  assert.equal(manifest.engines.node, '^24.22.3 || >=26.13.1')
})

test('the published protocol inputs match the verified platform and the build-only copy', ({
  onTestFinished,
}) => {
  const workspace = pathToFileURL(`${mkdtempSync(join(tmpdir(), 'dsh-learn-package-'))}${sep}`)
  onTestFinished(() => {
    rmSync(workspace, { recursive: true, force: true })
  })
  // The script replaces its output tree. Other tests read the build's copy in the repository.
  const scriptPath = 'scripts/prepare-rpc-protocol.ts'
  const script = new URL(scriptPath, workspace)
  mkdirSync(new URL('scripts/', workspace))
  copyFileSync(new URL(scriptPath, root), script)
  symlinkSync(
    fileURLToPath(new URL('node_modules/', root)),
    new URL('node_modules', workspace),
    'junction',
  )
  execFileSync(process.execPath, [fileURLToPath(script)])
  const copy = new URL('packages/protocol-build-only/', workspace)

  const { devDependencies } = JSON.parse(read('package.json')) as {
    devDependencies: Record<string, string>
  }
  const protocol = '@deepseek-ai/dsh-typert-protocol'
  const { peerDependencies } = JSON.parse(read('package.json', plugin)) as {
    peerDependencies: Record<string, string>
  }
  assert.equal(peerDependencies[protocol], DSH_VERSION)
  assert.equal(BETTER_SIDEBAR_SPEC, 'dsh-better-sidebar@0.36.0')

  for (const [name, url] of [
    [protocol, import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json')],
    [
      '@deepseek-ai/dsh-typert-generator',
      import.meta.resolve('@deepseek-ai/dsh-typert-generator/package.json'),
    ],
    [
      '@deepseek-ai/dsh-api-gateway',
      import.meta.resolve('@deepseek-ai/dsh-api-gateway/package.json'),
    ],
  ] as const) {
    const installed = new URL(url)
    const { version } = JSON.parse(readFileSync(installed, 'utf8')) as { version: string }
    assert.equal(version, DSH_VERSION, name)
    assert.equal(devDependencies[name], DSH_VERSION, name)
  }

  const source = new URL('.', import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
  const installedProtocol = read('package.json', source)
  const { dependencies } = JSON.parse(installedProtocol) as { dependencies: Record<string, string> }
  assert.equal(dependencies.zod, '4.6.6')
  assert.equal(read('package.json', copy), installedProtocol)
  const project: unknown = JSON.parse(read('tsconfig.json', copy))
  assert.deepEqual(project, { files: ['lib/types/index.d.ts'] })
  const entries = (base: URL) =>
    readdirSync(new URL('lib/types/', base), { encoding: 'utf8', recursive: true }).sort()
  assert.deepEqual(entries(copy), entries(source))
  for (const path of entries(source).filter((entry) => /\.(?:ts|map|js)$/.test(entry))) {
    assert.equal(read(`lib/types/${path}`, copy), read(`lib/types/${path}`, source), path)
  }
})

test('CI runs one exact Node release inside the package range', () => {
  const versions = [...read('.github/workflows/check.yml').matchAll(/node-version: (\S+)/g)]
  assert.ok(versions.length > 0)
  assert.deepEqual([...new Set(versions.map((match) => match[1]))], ['24.22.3'])
  assert.ok(satisfies('24.22.3', manifest.engines.node))
})

test('every locked package supports the whole Node range of the package', () => {
  const lock = read('pnpm-lock.yaml')
  const packages = lock.slice(lock.indexOf('\npackages:'), lock.indexOf('\nsnapshots:'))
  const ranges = lockedNodeRanges(packages)
  assert.ok(ranges.size > 100, 'the lockfile declares engines')
  const narrower = [...ranges].filter(([, range]) => !subset(manifest.engines.node, range))
  assert.deepEqual(narrower, [])
})

test('the lockfile engine reader finds node ranges in package blocks', () => {
  const packages = [
    '',
    "  '@scope/a@1.0.0':",
    '    resolution: {integrity: sha512-a}',
    "    engines: {node: '>=22'}",
    '',
    '  b@2.0.0:',
    '    resolution: {integrity: sha512-b}',
    "    engines: {node: ^20.19.0 || >=22.12.0, npm: '>=9'}",
    '',
    '  c@3.0.0:',
    '    resolution: {integrity: sha512-c}',
    '',
  ].join('\n')
  assert.deepEqual(
    [...lockedNodeRanges(packages)],
    [
      ['@scope/a@1.0.0', '>=22'],
      ['b@2.0.0', '^20.19.0 || >=22.12.0'],
    ],
  )
})

test('the package uses one package manager with a lockfile', () => {
  const { packageManager } = JSON.parse(read('package.json')) as { packageManager: string }
  assert.match(packageManager, /^pnpm@11\./)
  assert.ok(existsSync(new URL('pnpm-lock.yaml', root)))
  assert.ok(!existsSync(new URL('package-lock.json', root)))
  assert.ok(!existsSync(new URL('yarn.lock', root)))
})

test('the bundle patch inserts one row named after the package', () => {
  const patch = read(manifest.dsh.bundle.patch, plugin)
  assert.match(patch, /^- insert:\n {4}- id: dsh-learn\n {6}name: dsh-learn\n$/)
  assert.equal(manifest.name, 'dsh-learn')
})

test('the product declares its Host, public types, Web client and bundle metadata', () => {
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.deepEqual(manifest.exports, {
    '.': { types: './lib/types/host/index.d.ts', default: './lib/index.js' },
    './client': './lib/client.js',
    './types': { types: './lib/types/host/types.d.ts', default: './lib/host-types.js' },
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
  })
  assert.deepEqual(Object.keys(manifest.exports['.']), ['types', 'default'], 'root export')
  assert.deepEqual(Object.keys(manifest.exports['./types']), ['types', 'default'], './types export')
  for (const file of [
    'lib/index.js',
    'lib/client.js',
    'lib/host-types.js',
    'lib/types/host/index.d.ts',
    'lib/types/host/types.d.ts',
    'cordis.patch.yml',
    'locale/*.json',
    'icon.svg',
  ]) {
    assert.ok(manifest.files.includes(file), file)
  }
})

test('Plugin Manager metadata exists in English and Russian', () => {
  for (const locale of ['en', 'ru']) {
    const { meta } = JSON.parse(read(`locale/${locale}.json`, plugin)) as {
      meta: { title: string; description: string }
    }
    assert.ok(meta.title.length > 0, locale)
    assert.ok(meta.description.length > 0, locale)
  }
  assert.match(read('icon.svg', plugin), /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
})
