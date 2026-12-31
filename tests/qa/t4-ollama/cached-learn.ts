import assert from 'node:assert/strict'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { z } from 'zod'

import type { OpenStore } from '../../integration/fixtures/material-chat.ts'

const tables = [
  'courses',
  'course_files',
  'materials',
  'material_versions',
  'processing_results',
  'operations',
  'processing_parts',
  'knowledge_bases',
] as const
const envelope = z.object({ owner: z.uuid(), v: z.literal(1), data: z.json() })
const row = z.object({
  table: z.enum(tables),
  key: z.string().regex(/^[\w/-]+$/u),
  value: envelope,
})
const index = z.object({ courseId: z.uuid(), materialId: z.uuid(), operationId: z.uuid() })
const manifest = z.strictObject({ ru: index, en: index, rows: z.array(row).min(1) })
type Addresses = Pick<z.infer<typeof manifest>, 'ru' | 'en'>
const root = (home: string) => join(home, 'profiles', 'test-profile', 'dsh-learn', 'course-files')

/**
 * @param home Fresh synthetic-only fixture home after both native builds have settled.
 * @param store Native domain with public completion already verified.
 * @param addresses Exactly two independently owned synthetic corpus courses.
 * @param target Staging directory which is never used as a running profile.
 */
export async function captureLearn(
  home: string,
  store: OpenStore,
  addresses: Addresses,
  target: string,
) {
  await mkdir(target, { mode: 0o700 })
  const owners = new Set([addresses.ru.courseId, addresses.en.courseId])
  const rows = tables.flatMap((table) =>
    [...store.table(table).entries()].flatMap(([key, raw]) => {
      const value = envelope.parse(raw)
      return owners.has(value.owner) ? [{ table, key, value }] : []
    }),
  )
  const data = manifest.parse({ ...addresses, rows })
  await writeFile(join(target, 'published.json'), JSON.stringify(data), { flag: 'wx', mode: 0o600 })
  for (const owner of owners)
    await cp(join(root(home), owner), join(target, owner), {
      recursive: true,
      errorOnExist: true,
      force: false,
    })
}

/**
 * @param from Verified capsule's Learn contents.
 * @returns Only supported published synthetic records.
 */
export async function readCachedLearn(from: string) {
  const value = manifest.parse(
    JSON.parse(await readFile(join(from, 'published.json'), 'utf8')) as unknown,
  )
  const owners = new Set([value.ru.courseId, value.en.courseId])
  assert.equal(owners.size, 2)
  const seen = new Set<string>()
  for (const { table, key, value: record } of value.rows) {
    const slot = `${table}:${key}`
    assert(!seen.has(slot) && owners.has(record.owner))
    seen.add(slot)
  }
  return value
}

/**
 * @param home Fresh isolated home, not a restored profile.
 * @param store Newly opened fixture storage domain.
 * @param from Verified capsule's Learn contents only.
 */
export async function restoreLearn(home: string, store: OpenStore, from: string) {
  const { ru, en, rows } = await readCachedLearn(from)
  await mkdir(root(home), { recursive: true, mode: 0o700 })
  for (const { courseId } of [ru, en]) {
    await cp(join(from, courseId), join(root(home), courseId), {
      recursive: true,
      errorOnExist: true,
      force: false,
    })
  }
  for (const { table, key, value } of rows) await store.table(table).put(key, value)
}
