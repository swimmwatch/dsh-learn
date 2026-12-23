import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../../', import.meta.url)
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8')
const manifest = JSON.parse(read('package.json')) as {
  name: string
  packageManager: string
  engines: Record<string, string>
  exports: Record<string, string>
  files: string[]
  dsh: { bundle: { patch: string }; client: { platform: string } }
}

test('the package targets DSH 0.3.0-rc.4 and later 0.3 releases', () => {
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.4')
})

test('the package uses one package manager with a lockfile', () => {
  assert.match(manifest.packageManager, /^pnpm@11\./)
  assert.ok(existsSync(new URL('pnpm-lock.yaml', root)))
  assert.ok(!existsSync(new URL('package-lock.json', root)))
  assert.ok(!existsSync(new URL('yarn.lock', root)))
})

test('the bundle patch inserts one row named after the package', () => {
  const patch = read(manifest.dsh.bundle.patch)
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
    const { meta } = JSON.parse(read(`locale/${locale}.json`)) as {
      meta: { title: string; description: string }
    }
    assert.ok(meta.title.length > 0, locale)
    assert.ok(meta.description.length > 0, locale)
  }
  assert.match(read('icon.svg'), /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
})
