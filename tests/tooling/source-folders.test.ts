import assert from 'node:assert/strict'
import { mkdir, mkdtempDisposable, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import { FEATURE_OWNERS } from '../../scripts/feature-owners.ts'

const hostFeatureFiles = new Set(['index.ts', 'service.ts', 'model.ts'])
const hostFeatureFolders = new Set([
  'service',
  'model',
  'storage',
  'tools',
  'http',
  'events',
  'agent',
])
const hostRootFolders = new Set(['storage', 'types'])
const rootFiles = new Map([
  [
    'host',
    new Set(['index.ts', 'input-limits.ts', 'rpc.ts', 'sidebar-availability.ts', 'types.ts']),
  ],
  ['client', new Set(['index.ts', 'locale.ts', 'host-types.ts', 'panel.tsx', 'watch-changes.ts'])],
])

function isHostFolderFile(owner: string, layer: string, depth: number): boolean {
  if (hostRootFolders.has(owner)) return true
  if (!FEATURE_OWNERS.includes(owner)) return false
  return depth === 3 ? hostFeatureFiles.has(layer) : hostFeatureFolders.has(layer)
}

function isOwnedFile(parts: string[]): boolean {
  const [half, owner, layer] = parts
  if (!half || !owner) return false
  if (half === 'shared') return true
  if (!layer) return rootFiles.get(half)?.has(owner) === true
  if (half === 'host') return isHostFolderFile(owner, layer, parts.length)
  return half === 'client' && FEATURE_OWNERS.includes(owner)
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
    'client/watch-changes.ts',
    'host/library/agent/course-reader/SKILL.md',
    'host/library/model/course-order.ts',
    'host/library/service/list-courses.ts',
    'host/library/storage/course-list.ts',
    'host/storage/recovery/startup.ts',
    'host/types/library.ts',
    'shared/limits.ts',
    'client/misc/a.ts',
    'host/library/other/a.ts',
    'host/storage.ts',
    'host/types-extra/a.ts',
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
    'host/storage.ts',
    'host/types-extra/a.ts',
    'misc/a.ts',
  ])
})
