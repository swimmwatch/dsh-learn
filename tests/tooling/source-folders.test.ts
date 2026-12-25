import assert from 'node:assert/strict'
import { mkdir, mkdtempDisposable, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const features = new Set(['library', 'reading', 'authoring', 'practice', 'materials', 'transfer'])
const hostFeatureFiles = new Set(['index.ts', 'service.ts', 'model.ts'])
const hostFeatureFolders = new Set(['storage', 'tools', 'http', 'events', 'agent'])
const rootFiles = new Map([
  ['host', new Set(['index.ts', 'input-limits.ts', 'rpc.ts', 'types.ts'])],
  ['client', new Set(['index.ts', 'locale.ts', 'host-types.ts', 'panel.tsx'])],
])

function isOwnedFile(parts: string[]): boolean {
  const [half, owner, layer] = parts
  if (!half || !owner) return false
  if (half === 'shared') return true
  if (!layer) return rootFiles.get(half)?.has(owner) === true
  if (!features.has(owner)) return false
  if (half === 'client') return true
  if (half !== 'host') return false
  return parts.length === 3 ? hostFeatureFiles.has(layer) : hostFeatureFolders.has(layer)
}

async function misplacedSourceFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  return entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep))
    .filter((parts) => !isOwnedFile(parts))
    .map((parts) => parts.join('/'))
    .sort()
}

test('product source files use the documented folders', async () => {
  const root = fileURLToPath(new URL('../../packages/learn/src/', import.meta.url))
  assert.deepEqual(await misplacedSourceFiles(root), [], 'Move files to the documented layers')
})

test('the source folder check rejects files outside the documented layers', async () => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-source-folders-'))
  const files = [
    'client/library/api.ts',
    'host/library/agent/course-reader/SKILL.md',
    'host/library/storage/course-list.ts',
    'shared/limits.ts',
    'client/misc/a.ts',
    'host/library/other/a.ts',
    'misc/a.ts',
  ]
  for (const relativePath of files) {
    const file = join(fixture.path, relativePath)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, '')
  }
  assert.deepEqual(await misplacedSourceFiles(fixture.path), [
    'client/misc/a.ts',
    'host/library/other/a.ts',
    'misc/a.ts',
  ])
})
