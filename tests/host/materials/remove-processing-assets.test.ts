import {
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { inspectRemovalFiles } from '../../../packages/learn/src/host/materials/service/remove-processing-assets.ts'

function fixture(path: string) {
  const profile = { path, verify() {} }
  const root = 'processing-environment'
  const data = `${root}/qdrant`
  const point = `${data}/index`
  const foreign = `${root}/another-owner`
  mkdirSync(join(path, data), { recursive: true })
  writeFileSync(join(path, point), 'derived index', { flag: 'wx' })
  writeFileSync(join(path, foreign), 'foreign', { flag: 'wx' })
  const owned = [
    { name: root, kind: 'parent', identity: lstatSync(join(path, root), { bigint: true }) },
    { name: data, kind: 'directory', identity: lstatSync(join(path, data), { bigint: true }) },
    { name: point, kind: 'file', identity: lstatSync(join(path, point), { bigint: true }) },
  ] as const
  return { profile, owned, data: join(path, data), foreign: join(path, foreign) }
}

test('removes exact derived files and their empty owned directory, not an unlisted sibling', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned, data, foreign } = fixture(temp.path)

  inspectRemovalFiles(profile, owned, false).remove(() => {})
  expect(lstatSync(data, { throwIfNoEntry: false })).toBeUndefined()
  expect(readFileSync(foreign, 'utf8')).toBe('foreign')
  expect(() => {
    inspectRemovalFiles(profile, owned, true).remove(() => {})
  }).not.toThrow()
})

test('preflights the full scope and leaves unlisted Qdrant children and known files untouched', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned, data } = fixture(temp.path)
  const nested = join(data, 'unproved')
  mkdirSync(nested)
  writeFileSync(join(nested, 'foreign'), 'not part of the approval', { flag: 'wx' })

  expect(() => inspectRemovalFiles(profile, owned, false)).toThrow('ownership')
  expect(readFileSync(join(data, 'index'), 'utf8')).toBe('derived index')
  expect(readFileSync(join(nested, 'foreign'), 'utf8')).toBe('not part of the approval')
})

test('does not retry through a replaced path even under a still-owned parent', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned, data } = fixture(temp.path)
  const index = join(data, 'index')
  const previouslyChecked = inspectRemovalFiles(profile, owned, false)
  renameSync(index, join(temp.path, 'original'))
  writeFileSync(index, 'different file', { flag: 'wx' })

  expect(() => {
    previouslyChecked.remove(() => {})
  }).toThrow('ownership')
  expect(() => inspectRemovalFiles(profile, owned, true)).toThrow('ownership')
  expect(readFileSync(index, 'utf8')).toBe('different file')
})

test('resumes only remaining exact files after interruption and preserves other profile data', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned, data } = fixture(temp.path)
  const partialName = 'processing-environment/download.part'
  const partial = join(profile.path, partialName)
  const archive = join(profile.path, 'course-material')
  writeFileSync(partial, 'uncompleted download', { flag: 'wx' })
  writeFileSync(archive, 'learner material', { flag: 'wx' })
  const inventory = [
    ...owned,
    {
      kind: 'file',
      name: partialName,
      identity: lstatSync(partial, { bigint: true }),
    },
  ] as const
  const remove = inspectRemovalFiles(profile, inventory, false)
  expect(() => {
    remove.remove(() => {
      if (!lstatSync(join(data, 'index'), { throwIfNoEntry: false })) throw new Error('interrupted')
    })
  }).toThrow('interrupted')
  expect(readFileSync(partial, 'utf8')).toBe('uncompleted download')
  expect(() => inspectRemovalFiles(profile, inventory, false)).toThrow('ownership')
  inspectRemovalFiles(profile, inventory, true).remove(() => {})
  expect(lstatSync(data, { throwIfNoEntry: false })).toBeUndefined()
  expect(lstatSync(partial, { throwIfNoEntry: false })).toBeUndefined()
  expect(readFileSync(archive, 'utf8')).toBe('learner material')
})

test('preserves both names of a hard-linked file despite the matching original identity', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned, data } = fixture(temp.path)
  const index = join(data, 'index')
  const alias = join(temp.path, 'external-link')
  linkSync(index, alias)

  expect(() => inspectRemovalFiles(profile, owned, false)).toThrow('ownership')
  expect(readFileSync(alias, 'utf8')).toBe('derived index')
  expect(readFileSync(index, 'utf8')).toBe('derived index')
})

test('rejects an unanchored profile or a file outside the processing tree before removal', () => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'learn-removal-'))
  const { profile, owned } = fixture(temp.path)
  expect(() => inspectRemovalFiles({ ...profile, path: 'relative-profile' }, owned, false)).toThrow(
    'ownership',
  )
  const name = 'course-material'
  const path = join(profile.path, name)
  writeFileSync(path, 'keep lesson content', { flag: 'wx' })
  const unrelated = { kind: 'file', name, identity: lstatSync(path, { bigint: true }) } as const
  expect(() => inspectRemovalFiles(profile, [...owned, unrelated], false)).toThrow('ownership')
  expect(readFileSync(path, 'utf8')).toBe('keep lesson content')
})
