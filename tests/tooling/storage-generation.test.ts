import { createHash } from 'node:crypto'
import { globSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { expect, test } from 'vitest'

import { cleanupReasons } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  generationHistory,
  managedFilePlacements,
  storeGeneration,
} from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { setAsideV2 } from '../../packages/learn/src/host/storage/set-aside-record.ts'

const cutoverGeneration = 8
// Runtime input v1: SHA-256 of JSON.stringify(sorted export-name:input-JSON-Schema strings).
// For a new storage generation, append a digest here and in the inventory digests below.
const runtimeInputV1Digests = new Map<number, string>([
  [8, '919192a18cf5ed499af7fb2ebf39ffcbccfafd291a50830e447cf4be20feccf5'],
])

// Archived TypeScript return-type digests, frozen at the runtime cutover. Do not append here.
const archivedCompilerDigests = new Map<number, string>([
  [1, 'e1006bef790917d90054737c88f11a18fb42af76848bf83529f072897f329c52'],
  [2, 'e1006bef790917d90054737c88f11a18fb42af76848bf83529f072897f329c52'],
  [3, 'ccfab5cf6b185d0307a50ca4becacd102fabe84bc95aea756719b76d3827e361'],
  [4, 'ccfab5cf6b185d0307a50ca4becacd102fabe84bc95aea756719b76d3827e361'],
  [5, '0beed115661a16514c89e6429f2efac3206405e4ca595fa3c065a3c9bdc63d97'],
  [6, 'cedd90b5896982e113c841a21802e4609514c93c0e80ddae1aa74a7b282e5452'],
  [7, 'b5f37b39ff95d103fd01555225c87d11a697a26467f75e56871a8112f291af07'],
  [8, 'e0e314dc137742049f0f5c59f13491a8a111b1841c7435ff865a45c32ffc97d3'],
])

const publishedInventoryDigests = [
  '2844d65a9d2e8b91f2483771a48023ecb63cf0bd1b342ee2853ec2d590c95d14',
  'd063cb46bd0ee275f6f280f3be90e35d2b6d183688fdc7223a37d6450c0950bf',
  'e0b56f9e2aee8d64d22bef588caba4626cb8c17cc8102a60ba6a6af8df015af2',
  'c7851363f9ea8c4382b9980a2b2073004a1369e1fdf90fa19149f2f294c9df9b',
  '8d39976e36ed01669d7b8103fa204fcbc817454ce7b6ee9b0879d272c04d53f3',
  '57ffbb06e9a0875bf49183791b37e59101e52bc88e8d78668b47ccae4b3f594d',
  '0ed9d48c17be1f15ad9e88bd75a39d41bdecfb8a77f22a4643d4886d36725cfa',
  '1df09e3759c674e60ee2de97ae7d60832ffed56f9268a617367e14f939040bfa',
]

type StorageModule = Readonly<Record<string, unknown>>

function isStorageModule(value: unknown): value is StorageModule {
  return typeof value === 'object' && value !== null
}

async function readFeatureStorageModules() {
  const host = fileURLToPath(new URL('../../packages/learn/src/host/', import.meta.url))
  const files = globSync('*/storage/*.ts', { cwd: host }).sort()
  return Promise.all(
    files.map(async (file) => {
      const url = pathToFileURL(resolve(host, file))
      const module: unknown = await import(url.href)
      if (!isStorageModule(module)) throw new Error(`Missing strict storage module: ${file}`)
      return module
    }),
  )
}

interface RecordSchema {
  toJSONSchema(options: { io: 'input' }): object
}

function isRecordSchema(value: unknown): value is RecordSchema {
  if (typeof value !== 'object' || value === null) return false
  return 'toJSONSchema' in value && typeof value.toJSONSchema === 'function'
}

// Match the former export-name scope; schema presence is a requirement, not a discovery filter.
function strictRecordInputs(modules: readonly StorageModule[]) {
  const parsers = new Map<string, unknown>()
  const inputs = [
    `set_aside_records/v2:${JSON.stringify(setAsideV2.toJSONSchema({ io: 'input' }))}`,
  ]
  for (const module of modules) {
    for (const [name, parser] of Object.entries(module)) {
      if (!/^parse\w+Record$/.test(name)) continue
      if (typeof parser !== 'function') throw new Error(`Not a record parser: ${name}`)
      if (parsers.get(name) === parser) continue // A re-export of the same parser is not another record.
      if (parsers.has(name)) throw new Error(`Duplicate record parser: ${name}`)
      if (!('recordSchema' in parser) || !isRecordSchema(parser.recordSchema))
        throw new Error(`Missing recordSchema: ${name}`)
      parsers.set(name, parser)
      const input = parser.recordSchema.toJSONSchema({ io: 'input' })
      inputs.push(`${name}:${JSON.stringify(input)}`)
    }
  }
  return inputs.sort()
}

function digest(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

function runtimeInputProblem(modules: readonly StorageModule[]) {
  const actual = digest(strictRecordInputs(modules))
  if (actual !== runtimeInputV1Digests.get(storeGeneration))
    return `Strict record shapes changed: publish a new storage generation (runtime input v1: ${actual})`
}

const liveInventory = {
  generation: storeGeneration,
  tables: nativeDomain.tables,
  filePlacements: managedFilePlacements,
  retentionReasons: Object.values(cleanupReasons),
}

interface LiveInventory {
  generation: number
  tables: Readonly<Record<string, { recordVersion: number }>>
  filePlacements: readonly string[]
  retentionReasons: readonly string[]
}

function inventoryProblem({ tables, ...inventory }: LiveInventory) {
  const entries = Object.entries(tables).map(([name, spec]) => [name, spec.recordVersion] as const)
  const current = { ...inventory, tables: Object.fromEntries(entries) }
  if (!isDeepStrictEqual(generationHistory.at(-1), current)) return 'Live storage inventory changed'
}

function historyProblem(
  history: readonly { generation: number }[],
  compilerDigests: ReadonlyMap<number, string> = archivedCompilerDigests,
  inventoryDigests: readonly string[] = publishedInventoryDigests,
) {
  // Verify immutable cutover evidence even if live records and today's row still agree.
  const archive = [
    [...compilerDigests],
    inventoryDigests.slice(0, cutoverGeneration),
    runtimeInputV1Digests.get(cutoverGeneration),
  ]
  if (digest(archive) !== 'fb4f9303d97043d90d64864e06e2bb8fa95b56ed5fcadd99344b2d2f5586c8f0')
    return 'Published cutover digests changed'
  const generations = history.map(({ generation }) => generation)
  if (!generations.every((generation, i) => generation > (generations[i - 1] ?? 0)))
    return 'Published generations are out of order'
  const legacyGenerations = generations.filter((generation) => generation <= cutoverGeneration)
  const runtimeGenerations = generations.filter((generation) => generation >= cutoverGeneration)
  if (!isDeepStrictEqual([...compilerDigests.keys()], legacyGenerations))
    return 'Published compiler generations changed'
  if (!isDeepStrictEqual([...runtimeInputV1Digests.keys()], runtimeGenerations))
    return 'Runtime generation digests must be append-only'
  const actual = history.map(digest)
  if (!isDeepStrictEqual(actual, inventoryDigests))
    return `Published inventory rows changed (latest digest: ${actual.at(-1) ?? 'none'})`
}

test('requires a new generation for a change to the live storage inventory', () => {
  expect(inventoryProblem(liveInventory)).toBeUndefined()
})

test('requires a new generation when a strict persisted record shape changes', async () => {
  expect(runtimeInputProblem(await readFeatureStorageModules())).toBeUndefined()
})

test('keeps published generation entries append-only', () => {
  expect(historyProblem(generationHistory)).toBeUndefined()
})

test.each([
  {
    kind: 'without its canonical schema',
    parser: () => undefined,
    message: 'Missing recordSchema: parseLastPlaceRecord',
  },
  {
    kind: 'that is not a function',
    parser: {},
    message: 'Not a record parser: parseLastPlaceRecord',
  },
])('rejects a matching export $kind', async ({ parser, message }) => {
  const modules = await readFeatureStorageModules()
  const invalid = modules.map((module) =>
    'parseLastPlaceRecord' in module ? { ...module, parseLastPlaceRecord: parser } : module,
  )
  expect(() => runtimeInputProblem(invalid)).toThrow(message)
})

test('rejects a canonical field change at the same generation', async () => {
  const modules = await readFeatureStorageModules()
  const { parseLastPlaceRecord } =
    await import('../../packages/learn/src/host/reading/storage/last-place-record.ts')
  const schema = parseLastPlaceRecord.recordSchema.partial({ openedAt: true })
  const parser = Object.assign((data: unknown) => schema.safeParse(data).data, {
    recordSchema: schema,
  })
  const changed = modules.map((module) =>
    'parseLastPlaceRecord' in module ? { ...module, parseLastPlaceRecord: parser } : module,
  )
  expect(runtimeInputProblem(changed)).toMatch(/^Strict record shapes changed:/)
})

test('rejects removal of a discovered contract at the same generation', async () => {
  const modules = await readFeatureStorageModules()
  const reduced = modules.map((module) => {
    const copy = { ...module }
    delete copy.parseLastPlaceRecord
    return copy
  })
  expect(runtimeInputProblem(reduced)).toMatch(/^Strict record shapes changed:/)
})

test('rejects an added contract at the same generation even with an existing shape', async () => {
  const modules = await readFeatureStorageModules()
  const { parseLastPlaceRecord } =
    await import('../../packages/learn/src/host/reading/storage/last-place-record.ts')
  const expanded = [...modules, { parseNewRecord: parseLastPlaceRecord }]
  expect(runtimeInputProblem(expanded)).toMatch(/^Strict record shapes changed:/)
})

test('rejects a new live record version at the same generation', () => {
  const courses = { recordVersion: nativeDomain.tables.courses.recordVersion + 1 }
  const tables = { ...liveInventory.tables, courses }
  expect(inventoryProblem({ ...liveInventory, tables })).toBe('Live storage inventory changed')
})

test('rejects edits to an older inventory row even if the latest row is unchanged', () => {
  const [first, ...later] = generationHistory
  const edited = { ...first, retentionReasons: [] }
  expect(historyProblem([edited, ...later])).toMatch(/^Published inventory rows changed/)
})

test('rejects removal of an older inventory row', () => {
  expect(historyProblem(generationHistory.slice(1))).toBe('Published compiler generations changed')
})

test('rejects changing an archived shape digest without changing any live definition', () => {
  const compiler = new Map(archivedCompilerDigests)
  compiler.set(1, 'wrong-shape-digest')
  expect(historyProblem(generationHistory, compiler)).toBe('Published cutover digests changed')
})

test('rejects removal of a published inventory digest', () => {
  const shortened = publishedInventoryDigests.slice(1)
  expect(historyProblem(generationHistory, archivedCompilerDigests, shortened)).toBe(
    'Published cutover digests changed',
  )
})
