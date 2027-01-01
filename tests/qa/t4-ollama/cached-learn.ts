import { createHash } from 'node:crypto'
import { lstat, mkdir, readdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { parseCourseRecord } from '../../../packages/learn/src/host/library/storage/course-record.ts'
import type {
  BuildPart,
  KnowledgeBase,
} from '../../../packages/learn/src/host/materials/model/knowledge-base.ts'
import {
  bindLocalPortions,
  selectedLocalSearchModel,
} from '../../../packages/learn/src/host/materials/model/local-portion.ts'
import {
  parseKnowledgeBaseOperationRecord,
  parseKnowledgeBasePartRecord,
  parseKnowledgeBaseRecord,
} from '../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import {
  parseMaterialRecord,
  parseMaterialVersionRecord,
  parseProcessingResultRecord,
} from '../../../packages/learn/src/host/materials/storage/source-records.ts'
import { parseCourseFileRecord } from '../../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { finalCourseFileName } from '../../../packages/learn/src/host/storage/course-file-names.ts'
import { matchesChecksum } from '../../../packages/learn/src/host/storage/record-formats.ts'
import type { OpenStore } from '../../integration/fixtures/material-chat.ts'
import { RejectedCache } from './cache.ts'
import { frozenResult } from './corpus.ts'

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
type Address = Addresses['ru']
const root = (home: string) => join(home, 'profiles', 'test-profile', 'dsh-learn', 'course-files')

type Row = z.infer<typeof row>
const languages = ['ru', 'en'] as const
type PublicationRows = {
  table(name: Row['table']): { get(key: string): unknown; entries(): Iterable<[string, unknown]> }
}

function boundSource(address: Address, count: number, base: KnowledgeBase) {
  const { courseId, materialId, operationId } = address
  const source = {
    version: { materialId, materialVersion: 1 },
    resultNumber: 2,
    fragmentCount: count,
    indexedCount: count,
  }
  const sameSource = isDeepStrictEqual(base.sources, [source])
  const sameModel = isDeepStrictEqual(base.model, selectedLocalSearchModel())
  if (
    !sameSource ||
    !sameModel ||
    base.courseId !== courseId ||
    base.operationId !== operationId ||
    base.baseNumber !== 1 ||
    base.completedAt === null
  )
    throw new RejectedCache('Cached Learn source pin differs')
  return source
}

const nextReadRange = (part: BuildPart, base: KnowledgeBase, first: number) =>
  part.courseId === base.courseId &&
  part.operationId === base.operationId &&
  part.state === 'read' &&
  part.fragmentRange.first === first

/**
 * @param address Exact synthetic course, material and deciding operation pins.
 * @param texts Independently loaded frozen passages and distractors in order.
 * @param base Authoritative decoded published base.
 * @param parts Authoritative decoded settled native ranges (not point data).
 * @returns Expected exact point IDs and payloads, projected with Learn's own span and ID rules.
 */
export function expectedCorpusPoints(
  address: Address,
  texts: readonly string[],
  base: KnowledgeBase,
  parts: readonly BuildPart[],
) {
  const expectedSource = boundSource(address, texts.length, base)
  if (!texts.length || !parts.length) throw new RejectedCache('Cached Learn publication is empty')
  const fragments = frozenResult(texts).fragments.map((fragment, position) => ({
    ...fragment,
    position,
  }))
  const plan = bindLocalPortions({ ...expectedSource, fragments })
  let first = 0
  const points = new Map<string, object>()
  for (const part of [...parts].sort((a, b) => a.fragmentRange.first - b.fragmentRange.first)) {
    if (!nextReadRange(part, base, first))
      throw new RejectedCache('Cached Learn read ranges are not complete')
    const portion = plan(base, part)
    if (!portion?.passages.length) throw new RejectedCache('Invalid cached Learn read range')
    first = part.fragmentRange.last + 1
    for (const { point } of portion.passages) {
      if (points.has(point.id)) throw new RejectedCache('Repeated cached Learn point identity')
      points.set(point.id, point.payload)
    }
  }
  if (first !== texts.length) throw new RejectedCache('Cached Learn whole fragments are incomplete')
  return points
}

function decidingOperation(store: PublicationRows, { courseId, operationId, materialId }: Address) {
  const operation = parseKnowledgeBaseOperationRecord(
    operationId,
    fromStore(store, 'operations', operationId, courseId),
  )
  if (operation?.state !== 'done' || operation.courseId !== courseId || operation.baseNumber !== 1)
    throw new RejectedCache('Cached Learn publication is not decided')
  if (!isDeepStrictEqual(operation.subject.materials, [{ materialId, materialVersion: 1 }]))
    throw new RejectedCache('Cached Learn deciding operation has a different material')
  return operation
}

function fromStore(store: PublicationRows, table: Row['table'], key: string, courseId: string) {
  const { data } = envelope.safeParse(store.table(table).get(key))
  return data?.owner === courseId ? data.data : undefined
}

/**
 * @param home The current owned fixture, never the active run's profile.
 * @param store Its reopened native publication store.
 * @param address Exact pinned synthetic course and deciding material.
 * @param texts Whole expected frozen result, independent of the cache.
 * @returns The independently expected exact point set for the approved published source.
 */
export async function publishedCorpusPoints(
  home: string,
  store: OpenStore,
  address: Address,
  texts: readonly string[],
) {
  return corpusPoints(root(home), store, address, texts)
}

/**
 * Prove stored ranges and frozen source without requiring a running fixture.
 * @param filesRoot The owned location of the deciding source file.
 * @param store The mounted or serialized publication records, not an authorization source.
 * @param address Exact expected course, material and operation.
 * @param texts Independently frozen whole inputs.
 * @returns The independently expected point set.
 */
async function corpusPoints(
  filesRoot: string,
  store: PublicationRows,
  address: Address,
  texts: readonly string[],
) {
  const { courseId, operationId, materialId } = address
  const data = (table: Row['table'], key: string) => fromStore(store, table, key, courseId)
  const baseKey = `${courseId}/1`
  const base = parseKnowledgeBaseRecord(baseKey, data('knowledge_bases', baseKey))
  if (!base) throw new RejectedCache('Missing cached Learn published base')
  const operation = decidingOperation(store, address)
  await checkFrozenResult(filesRoot, store, address, texts)
  const parts = []
  for (const [key] of store.table('processing_parts').entries()) {
    if (!key.startsWith(`${operationId}/`)) continue
    const part = parseKnowledgeBasePartRecord(key, data('processing_parts', key))
    if (!part || part.version.materialId !== materialId)
      throw new RejectedCache('Cached Learn read part differs')
    parts.push(part)
  }
  if (parts.length !== operation.processingCounts.total)
    throw new RejectedCache('Cached Learn read parts incomplete')
  return expectedCorpusPoints(address, texts, base, parts)
}

/**
 * Prove the actual deciding file is the byte-identical frozen result, not a row with an equal count.
 * @param filesRoot Private root containing the deciding file.
 * @param store The fixture's currently mounted publication store.
 * @param address Expected course and material coordinates.
 * @param texts Independent frozen whole fragments in saved order.
 */
async function checkFrozenResult(
  filesRoot: string,
  store: PublicationRows,
  address: Address,
  texts: readonly string[],
) {
  const { courseId, materialId } = address
  const key = `${courseId}/${materialId}/1/2`
  const result = parseProcessingResultRecord(
    key,
    fromStore(store, 'processing_results', key, courseId),
  )
  if (!result?.contentFileId) throw new RejectedCache('Missing cached Learn result 2')
  const fileKey = `${courseId}/${result.contentFileId}`
  const file = parseCourseFileRecord(fileKey, fromStore(store, 'course_files', fileKey, courseId))
  if (!file || file.role !== 'material-result')
    throw new RejectedCache('Missing cached Learn result file mapping')
  const content = await readFile(
    join(filesRoot, courseId, finalCourseFileName(file.fileId)),
    'utf8',
  )
  if (content !== JSON.stringify(frozenResult(texts)))
    throw new RejectedCache('Cached Learn frozen result bytes differ')
}

function fileReferences({ table, key, value }: Row) {
  if (table === 'material_versions') {
    const version = parseMaterialVersionRecord(key, value.data)
    if (version?.courseId !== value.owner)
      throw new RejectedCache('Invalid cached material version')
    return version.copyFileIds
  }
  if (table === 'processing_results') {
    const result = parseProcessingResultRecord(key, value.data)
    if (result?.courseId !== value.owner) throw new RejectedCache('Invalid cached material result')
    return result.contentFileId
      ? [result.contentFileId, ...result.imageFileIds]
      : result.imageFileIds
  }
  return []
}

const referencedKeys = (rows: readonly Row[]) =>
  new Set(rows.flatMap((row) => fileReferences(row).map((id) => `${row.value.owner}/${id}`)))

function missingAsset(error: unknown): never {
  if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
    throw new RejectedCache('Required cached Learn file is absent', { cause: error })
  }
  throw error
}

async function checkedBlob(
  from: string,
  file: NonNullable<ReturnType<typeof parseCourseFileRecord>>,
) {
  const name = finalCourseFileName(file.fileId)
  if (file.relativePath !== name || !['material-original', 'material-result'].includes(file.role))
    throw new RejectedCache('Unexpected cached Learn file placement')
  const source = join(from, file.courseId, name)
  const stat = await lstat(source).catch(missingAsset)
  if (
    !stat.isFile() ||
    stat.nlink !== 1 ||
    stat.size !== file.byteSize ||
    (await realpath(source)) !== source
  )
    throw new RejectedCache('Invalid cached Learn file identity')
  const bytes = await readFile(source).catch(missingAsset)
  const checksum = createHash('sha256').update(bytes).digest('hex')
  if (bytes.length !== file.byteSize || !matchesChecksum(checksum, file.checksum))
    throw new RejectedCache('Cached Learn file checksum differs')
  return { name, bytes }
}

async function copyMappedFiles(from: string, to: string | undefined, rows: readonly Row[]) {
  const selected = referencedKeys(rows)
  const files = rows.filter(({ table }) => table === 'course_files')
  if (selected.size !== files.length)
    throw new RejectedCache('Cached Learn file mapping is incomplete')
  for (const { key, value } of files) {
    const file = parseCourseFileRecord(key, value.data)
    if (!selected.delete(key) || !file || file.courseId !== value.owner)
      throw new RejectedCache('Unexpected cached Learn file row')
    const { name, bytes } = await checkedBlob(from, file)
    if (to === undefined) continue
    const target = join(to, file.courseId)
    await mkdir(target, { recursive: true, mode: 0o700 })
    await writeFile(join(target, name), bytes, { flag: 'wx', mode: 0o600 })
  }
}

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
  const selected = referencedKeys(rows)
  const approved = rows.filter(({ table, key }) => table !== 'course_files' || selected.has(key))
  const data = manifest.parse({ ...addresses, rows: approved })
  await writeFile(join(target, 'published.json'), JSON.stringify(data), { flag: 'wx', mode: 0o600 })
  await copyMappedFiles(root(home), target, approved)
}

/**
 * @param from Verified capsule's Learn contents.
 * @returns Only supported published synthetic records.
 */
export async function readCachedLearn(from: string) {
  const raw = await readFile(join(from, 'published.json'), 'utf8').catch(missingAsset)
  let value: z.infer<typeof manifest>
  try {
    value = manifest.parse(JSON.parse(raw) as unknown)
  } catch (cause) {
    throw new RejectedCache('Invalid cached Learn manifest', { cause })
  }
  const owners = new Set([value.ru.courseId, value.en.courseId])
  if (owners.size !== 2) throw new RejectedCache('Expected two distinct cached Learn courses')
  const seen = new Set<string>()
  for (const { table, key, value: record } of value.rows) {
    const slot = `${table}:${key}`
    if (seen.has(slot) || !owners.has(record.owner))
      throw new RejectedCache('Invalid cached Learn record scope')
    seen.add(slot)
  }
  return value
}

function manifestRows(rows: readonly Row[]): PublicationRows {
  return {
    table: (table) =>
      new Map(rows.filter((row) => row.table === table).map(({ key, value }) => [key, value])),
  }
}

function checkMaterialRows(store: PublicationRows, { courseId, materialId }: Address) {
  const key = `${courseId}/${materialId}`
  const version = `${key}/1`
  const material = parseMaterialRecord(key, fromStore(store, 'materials', key, courseId))
  const firstVersion = parseMaterialVersionRecord(
    version,
    fromStore(store, 'material_versions', version, courseId),
  )
  const firstResult = parseProcessingResultRecord(
    `${version}/1`,
    fromStore(store, 'processing_results', `${version}/1`, courseId),
  )
  if (!material || !firstVersion || !firstResult)
    throw new RejectedCache('Incomplete cached Learn material rows')
}

/**
 * @param copy Hash-verified disposable capsule copy, still unused by any service.
 * @param courses Fixed independent synthetic course identities.
 * @param texts Sealed frozen whole text for both languages.
 */
export async function validateCorpusCapsule(
  copy: string,
  courses: Record<(typeof languages)[number], string>,
  texts: Record<(typeof languages)[number], readonly string[]>,
) {
  await checkIndexFiles(join(copy, 'index'))
  const filesRoot = join(copy, 'learn')
  const manifest = await readCachedLearn(filesRoot)
  const store = manifestRows(manifest.rows)
  for (const lang of languages) {
    const courseId = courses[lang]
    const owned = fromStore(store, 'courses', courseId, courseId)
    const sameCourse = manifest[lang].courseId === courseId
    if (!sameCourse || !owned) throw new RejectedCache('Missing cached Learn course row')
  }
  await copyMappedFiles(filesRoot, undefined, manifest.rows)
  for (const lang of languages) {
    const address = manifest[lang]
    const { courseId } = address
    if (!parseCourseRecord(courseId, fromStore(store, 'courses', courseId, courseId)))
      throw new RejectedCache('Invalid cached Learn course row')
    checkMaterialRows(store, address)
    await corpusPoints(filesRoot, store, address, texts[lang])
  }
}

async function checkIndexFiles(indexDir: string) {
  const snapshots = await readdir(indexDir, { withFileTypes: true })
  const names = snapshots
    .filter((entry) => entry.isFile())
    .map(({ name }) => name)
    .sort()
  if (snapshots.length !== 2 || !isDeepStrictEqual(names, ['en.snapshot', 'ru.snapshot']))
    throw new RejectedCache('Expected exactly two cached Qdrant snapshots')
  for (const name of names) {
    const stat = await lstat(join(indexDir, name))
    if (!stat.isFile() || !stat.size)
      throw new RejectedCache('Expected exactly two cached Qdrant snapshots')
  }
}

/**
 * @param home Fresh isolated home, not a restored profile.
 * @param store Newly opened fixture storage domain.
 * @param from Verified capsule's Learn contents only.
 */
export async function restoreLearn(home: string, store: OpenStore, from: string) {
  const { rows } = await readCachedLearn(from)
  await mkdir(root(home), { recursive: true, mode: 0o700 })
  await copyMappedFiles(from, root(home), rows)
  for (const { table, key, value } of rows) await store.table(table).put(key, value)
}
