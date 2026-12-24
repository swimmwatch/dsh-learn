import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

import { satisfies, subset } from 'semver'
import { test } from 'vitest'

import { DSH_VERSION } from '../../scripts/stand/layout.ts'

const root = new URL('../../', import.meta.url)
const plugin = new URL('packages/learn/', root)
const read = (path: string, base = root): string => readFileSync(new URL(path, base), 'utf8')
const manifest = JSON.parse(read('package.json', plugin)) as {
  name: string
  engines: { dsh: string; node: string }
  exports: Record<string, string>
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

test('the Web client half is exported and packed', () => {
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.exports['./client'], './lib/client.js')
  assert.equal(manifest.exports['.'], './lib/index.js')
  for (const file of ['lib/index.js', 'lib/client.js', 'cordis.patch.yml', 'icon.svg']) {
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
