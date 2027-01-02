import { createHash } from 'node:crypto'
import { globSync } from 'node:fs'
import { mkdir, mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { expect, test, vi } from 'vitest'

import { cleanupReasons } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  generationHistory,
  managedFilePlacements,
  storeGeneration,
} from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { setAsideV2, setAsideV6 } from '../../packages/learn/src/host/storage/set-aside-record.ts'

const CUTOVER_GENERATION = 8
// Runtime input v1: SHA-256 of JSON.stringify(sorted export-name:input-JSON-Schema strings).
// For a new storage generation, append the shape digest here before taking its history digest.
const runtimeInputV1Digests = new Map<number, string>([
  [CUTOVER_GENERATION, '919192a18cf5ed499af7fb2ebf39ffcbccfafd291a50830e447cf4be20feccf5'],
  [9, 'a24d9863e4781900066d5f02e6eb8fa6a731426f9b0ead412b00d7e0236ff251'],
  [10, '1acbcd3b2ac9ab42c74e836a9082658cbb49762a708b79fa1945373755272a2a'],
  [11, 'a16d10cec3a537dd0ac702c70089cb0d2b525b37f514ff8925a1039e41bac930'],
  [12, 'a80d14b30a1ca31a2ef3d980716efdd3124e8fcb4cf99d69a1307e75c0860cbf'],
  [13, 'de5b67bbb59f916218e2284dd1e121f60796a368829be36706ffbdc17d3d275a'],
  [14, '9e976175f3c1d827ded86f6d27a105dc036e0de7c259a84a449e105035975c2c'],
  [15, '906c0dd9adeec967fb673340dd55ecea01041422e0e23a5c37fa5ea710aa3b31'],
  [16, 'a6903a1e233db909cbea0a81b880ef6367ca8e272bc6efd8c0b1559155f0a1ce'],
  [17, 'ab8c759ee135aa01560aefcfc291e5efe8a737f5e4610686bf5f8abf2e2ee869'],
  [18, '523afd70451beb16ab2fb2dfdd1cb228a7164b2e47a3cc932e1934e0c83974d1'],
  [19, '4a4a5c62e7095758f81e0dde8c80e1e07f8103588155e702f92c88b80dc08489'],
  [20, '7d6d1fb5dc3f0fbfc2d9666e2e54d163c5a8392da322ea5a1ae956d5f9fae387'],
  [21, 'b0427ca9e717f675f599b84df1407094f5d31a63541e6380a832f68ed07d6a94'],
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

// Keep the archived row hashes as-is; later entries bind runtime evidence to the published prefix.
const publishedHistoryDigests = [
  '2844d65a9d2e8b91f2483771a48023ecb63cf0bd1b342ee2853ec2d590c95d14',
  'd063cb46bd0ee275f6f280f3be90e35d2b6d183688fdc7223a37d6450c0950bf',
  'e0b56f9e2aee8d64d22bef588caba4626cb8c17cc8102a60ba6a6af8df015af2',
  'c7851363f9ea8c4382b9980a2b2073004a1369e1fdf90fa19149f2f294c9df9b',
  '8d39976e36ed01669d7b8103fa204fcbc817454ce7b6ee9b0879d272c04d53f3',
  '57ffbb06e9a0875bf49183791b37e59101e52bc88e8d78668b47ccae4b3f594d',
  '0ed9d48c17be1f15ad9e88bd75a39d41bdecfb8a77f22a4643d4886d36725cfa',
  '1df09e3759c674e60ee2de97ae7d60832ffed56f9268a617367e14f939040bfa',
  '8db36e4e1db54507a479ecafed4a765f5ed111364e0dd5466ba5a4e4bc6680aa',
  '44bf62d30d99eec3765d727b790a3ae21319670bcd881b79e289ec5cc4556fc6',
  '6d112bc165a1e47b920643c6bce2de3614a391569bfcc2689ae51cf55487247a',
  '9c23b3df0161e447f34af23e711eb4133e1a77f13448e7aa5a0be0ad4d44193a',
  '45987f258c086b111a7f6b81e184e70525dddc15128630dda7dc5d7d9443724e',
  'a9378e5b16e8973a90743c3c0dff18d9745c21984142ab4d143dc5fb860bef67',
  'eab42335c18b6d630ab15abda62b7d5d492b67550895f3e9ee5dd918429675cb',
  '61fd5894fc52cb168cf34ec7885e484c74ccb8a132403b732fa6b1f66bfefbf8',
  'a6d5a21bfd99b785288998671c3f3d95957801ca4a9fb158f501ce2d37c53dc7',
  '764beb39cf76fa7645445bf3a2a0076e0cdd2559e2af90adc5669104c6f55cb7',
  '67531eac09aefdf1d513fd26ed4925eb20b20e50cb0b0efefaf6b27c1d639074',
  'b58a05100e24d638729e613c6e7033054813fb29e0b303e1accd1db887961de6',
  'aeca731ac89e8453fbb986e9889d15c1006ec7bd93e4c50d89f101c67eea58c9',
]

type StorageModule = Readonly<Record<string, unknown>>

function isStorageModule(value: unknown): value is StorageModule {
  return typeof value === 'object' && value !== null
}

async function readFeatureStorageModules(
  host = fileURLToPath(new URL('../../packages/learn/src/host/', import.meta.url)),
) {
  const files = globSync(['*/storage/**/*.ts', 'storage/profile-record-shapes.ts'], {
    cwd: host,
  }).sort()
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
  safeParse(value: unknown): unknown
  toJSONSchema(options: { io: 'input' }): object
}

function isRecordSchema(value: unknown): value is RecordSchema {
  if (typeof value !== 'object' || value === null) return false
  return (
    'toJSONSchema' in value &&
    typeof value.toJSONSchema === 'function' &&
    'safeParse' in value &&
    typeof value.safeParse === 'function'
  )
}

type RecordParser = (key: string, value: unknown) => unknown

function isRecordParser(value: unknown): value is RecordParser {
  return typeof value === 'function'
}

function requireRecordSchemaUse(name: string, parser: RecordParser, schema: RecordSchema) {
  // An unchanged schema reference can outlive a parser change; witness the actual parse call.
  const probe = {}
  const safeParse = vi.spyOn(schema, 'safeParse')
  try {
    parser('record-schema-probe', probe)
    if (!safeParse.mock.calls.some(([value]) => value === probe))
      throw new Error(`Record parser did not use its recordSchema: ${name}`)
  } finally {
    safeParse.mockRestore()
  }
}

// Match the former export-name scope; schema presence is a requirement, not a discovery filter.
function strictRecordInputs(modules: readonly StorageModule[]) {
  const parsers = new Map<string, RecordParser>()
  const inputs = [
    `set_aside_records/v2:${JSON.stringify(setAsideV2.toJSONSchema({ io: 'input' }))}`,
    `set_aside_records/v6:${JSON.stringify(setAsideV6.toJSONSchema({ io: 'input' }))}`,
  ]
  for (const module of modules) {
    for (const [name, parser] of Object.entries(module)) {
      if (!/^parse\w+Record$/.test(name)) continue
      if (!isRecordParser(parser)) throw new Error(`Not a record parser: ${name}`)
      if (parsers.get(name) === parser) continue // A re-export of the same parser is not another record.
      if (parsers.has(name)) throw new Error(`Duplicate record parser: ${name}`)
      if (!('recordSchema' in parser) || !isRecordSchema(parser.recordSchema))
        throw new Error(`Missing recordSchema: ${name}`)
      parsers.set(name, parser)
      requireRecordSchemaUse(name, parser, parser.recordSchema)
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
    return `Strict record shape evidence changed: check the persisted contract (runtime input v1: ${actual})`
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

function historyEvidenceDigests(
  history: readonly { generation: number }[],
  runtimeDigests: ReadonlyMap<number, string>,
) {
  const actual: string[] = []
  for (const row of history) {
    const evidence =
      row.generation <= CUTOVER_GENERATION
        ? row
        : [actual.at(-1), row, runtimeDigests.get(row.generation)]
    actual.push(digest(evidence))
  }
  return actual
}

/**
 * Check the immutable cutover evidence even when today's records still agree. Verify the exact
 * generation sequence and both sets of digest keys before comparing the published history.
 * @param history - Entries under the append-only policy, including the cutover row.
 * @param compilerDigests - Archived evidence for generations through the cutover.
 * @param historyDigests - Published evidence for each history entry in order.
 * @param runtimeDigests - Strict input evidence from the cutover onward.
 * @returns The first violated history guarantee, or undefined when all evidence agrees.
 */
function historyProblem(
  history: readonly { generation: number }[],
  compilerDigests: ReadonlyMap<number, string> = archivedCompilerDigests,
  historyDigests: readonly string[] = publishedHistoryDigests,
  runtimeDigests: ReadonlyMap<number, string> = runtimeInputV1Digests,
) {
  const archive = [
    [...compilerDigests],
    historyDigests.slice(0, compilerDigests.size),
    runtimeDigests.get(CUTOVER_GENERATION),
  ]
  if (digest(archive) !== 'fb4f9303d97043d90d64864e06e2bb8fa95b56ed5fcadd99344b2d2f5586c8f0')
    return 'Published cutover digests changed'
  const generations = history.map(({ generation }) => generation)
  if (!generations.every((generation, i) => generation > (generations[i - 1] ?? 0)))
    return 'Published generations are out of order'
  const legacyGenerations = generations.filter((generation) => generation <= CUTOVER_GENERATION)
  const runtimeGenerations = generations.filter((generation) => generation >= CUTOVER_GENERATION)
  if (!isDeepStrictEqual([...compilerDigests.keys()], legacyGenerations))
    return 'Published compiler generations changed'
  if (!isDeepStrictEqual([...runtimeDigests.keys()], runtimeGenerations))
    return 'Runtime generation digests must be append-only'
  const actual = historyEvidenceDigests(history, runtimeDigests)
  if (!isDeepStrictEqual(actual, historyDigests))
    return `Published history evidence changed (latest digest: ${actual.at(-1) ?? 'none'})`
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

test('rejects stale metadata when the parser uses a different schema', async () => {
  const modules = await readFeatureStorageModules()
  const { parseLastPlaceRecord } =
    await import('../../packages/learn/src/host/reading/storage/last-place-record.ts')
  const { recordSchema } = parseLastPlaceRecord
  const schema = recordSchema.partial({ openedAt: true })
  const parser = Object.assign(
    (key: string, value: unknown) => {
      const { data } = schema.safeParse(value)
      return data?.courseId === key ? data : undefined
    },
    { recordSchema },
  )
  const changed = modules.map((module) =>
    'parseLastPlaceRecord' in module ? { ...module, parseLastPlaceRecord: parser } : module,
  )
  expect(() => runtimeInputProblem(changed)).toThrow(
    'Record parser did not use its recordSchema: parseLastPlaceRecord',
  )
})

test('rejects a canonical field change at the same generation', async () => {
  const modules = await readFeatureStorageModules()
  const { parseLastPlaceRecord } =
    await import('../../packages/learn/src/host/reading/storage/last-place-record.ts')
  const schema = parseLastPlaceRecord.recordSchema.partial({ openedAt: true })
  const parser = Object.assign((_key: string, value: unknown) => schema.safeParse(value).data, {
    recordSchema: schema,
  })
  const changed = modules.map((module) =>
    'parseLastPlaceRecord' in module ? { ...module, parseLastPlaceRecord: parser } : module,
  )
  expect(runtimeInputProblem(changed)).toMatch(/^Strict record shape evidence changed:/)
})

test('rejects removal of a discovered contract at the same generation', async () => {
  const modules = await readFeatureStorageModules()
  const reduced = modules.map((module) => {
    const copy = { ...module }
    delete copy.parseLastPlaceRecord
    return copy
  })
  expect(runtimeInputProblem(reduced)).toMatch(/^Strict record shape evidence changed:/)
})

test('rejects a contract discovered in nested feature storage even with an existing shape', async () => {
  const modules = await readFeatureStorageModules()
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-generation-'))
  const nested = join(fixture.path, 'reading', 'storage', 'nested')
  const original = new URL(
    '../../packages/learn/src/host/reading/storage/last-place-record.ts',
    import.meta.url,
  )
  await mkdir(nested, { recursive: true })
  await writeFile(
    join(nested, 'new-record.ts'),
    `export { parseLastPlaceRecord, parseLastPlaceRecord as parseNewRecord } from ${JSON.stringify(original.href)}`,
  )
  const added = await readFeatureStorageModules(fixture.path)
  const reexports = added.map(({ parseLastPlaceRecord }) => ({ parseLastPlaceRecord }))
  expect(runtimeInputProblem([...modules, ...reexports])).toBeUndefined()
  expect(runtimeInputProblem([...modules, ...added])).toMatch(
    /^Strict record shape evidence changed:/,
  )
})

test('rejects a new live record version at the same generation', () => {
  const courses = { recordVersion: nativeDomain.tables.courses.recordVersion + 1 }
  const tables = { ...liveInventory.tables, courses }
  expect(inventoryProblem({ ...liveInventory, tables })).toBe('Live storage inventory changed')
})

test('rejects edits to an older inventory row even if the latest row is unchanged', () => {
  const [first, ...later] = generationHistory
  const edited = { ...first, retentionReasons: [] }
  expect(historyProblem([edited, ...later])).toMatch(/^Published history evidence changed/)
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
  const shortened = publishedHistoryDigests.slice(1)
  expect(historyProblem(generationHistory, archivedCompilerDigests, shortened)).toBe(
    'Published cutover digests changed',
  )
})

test('rejects editing a noncurrent post-cutover runtime digest without changing generation keys', () => {
  const archiveSize = archivedCompilerDigests.size
  const history = [
    ...generationHistory.slice(0, archiveSize),
    { generation: 9 },
    { generation: 10 },
  ]
  const runtime = new Map(
    [...runtimeInputV1Digests].filter(([generation]) => generation === CUTOVER_GENERATION),
  )
  runtime.set(9, 'a'.repeat(64)).set(10, 'b'.repeat(64))

  const archive = publishedHistoryDigests.slice(0, archiveSize)
  const latest = 'c31686e241d24723f26c8435a1d42c53f87f02a917d739a8ea349716249e8310'
  const evidence = [
    ...archive,
    '43eb66ba89424225a8c3309848245e52bb6e22d89ce1ad98ecaf15e7e46579ef',
    latest,
  ]
  expect(historyProblem(history, archivedCompilerDigests, evidence, runtime)).toBeUndefined()

  const edited = new Map(runtime).set(9, 'c'.repeat(64))
  const problem =
    'Published history evidence changed (latest digest: e9cd0784371ad7e766e6085e20b9a4c9189d538141f81ab5b9f9856ac3c3e155)'
  expect(historyProblem(history, archivedCompilerDigests, evidence, edited)).toBe(problem)

  const editedEvidence = [
    ...archive,
    '3e70eac2610e2dba63c39dd1736a9fa40139b4fb31f145e866a7e999adaaebca',
    latest,
  ]
  expect(historyProblem(history, archivedCompilerDigests, editedEvidence, edited)).toBe(problem)
})
