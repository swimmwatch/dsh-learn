import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

import ts from 'typescript'
import { expect, test } from 'vitest'

import { cleanupReasons } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  generationHistory,
  managedFilePlacements,
  storeGeneration,
} from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'

function recordKinds(checker: ts.TypeChecker, type: ts.Type, path: string): string[] {
  if (type.isUnion()) return type.types.flatMap((part) => recordKinds(checker, part, path))
  if (type.isStringLiteral() || type.isNumberLiteral())
    return [`${path}=${JSON.stringify(type.value)}`]
  if (!(type.flags & ts.TypeFlags.Object)) return []
  const element = checker.getIndexTypeOfType(type, ts.IndexKind.Number)
  if (element) return recordKinds(checker, element, `${path}[]`)
  return type
    .getProperties()
    .flatMap((property) =>
      recordKinds(checker, checker.getTypeOfSymbol(property), `${path}.${property.name}`),
    )
}

// Discover the public parsers of strict feature records, not the native raw JSON descriptors.
function liveRecordKinds() {
  const host = resolve('packages/learn/src/host')
  const files = ts.sys.readDirectory(host, ['.ts'], undefined, ['*/storage/*.ts'])
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    strict: true,
    lib: ['lib.es2024.d.ts'],
    types: [],
  })
  const checker = program.getTypeChecker()
  const kinds = new Set<string>()
  for (const file of files) {
    const source = program.getSourceFile(file)
    const owner = source && checker.getSymbolAtLocation(source)
    if (!owner) throw new Error(`Missing strict storage module: ${file}`)
    for (const parser of checker.getExportsOfModule(owner)) {
      if (!/^parse\w+Record$/.test(parser.name)) continue
      for (const signature of checker.getTypeOfSymbol(parser).getCallSignatures()) {
        kinds.add(parser.name)
        for (const kind of recordKinds(checker, signature.getReturnType(), parser.name))
          kinds.add(kind)
      }
    }
  }
  return [...kinds].sort()
}

test('requires a new generation for a change to the live storage inventory', () => {
  const entries = Object.entries(nativeDomain.tables)
  const tables = entries.map(([name, spec]) => [name, spec.recordVersion] as const)
  expect(generationHistory.at(-1)).toStrictEqual({
    generation: storeGeneration,
    tables: Object.fromEntries(tables),
    filePlacements: managedFilePlacements,
    retentionReasons: Object.values(cleanupReasons),
  })
})

test('requires a new generation when a strict record parser supports a new kind', () => {
  // Append a digest for the new generation; keep the published digests unchanged.
  const published = new Map([
    [1, '75a843c40272262c20909ead6a0c689733a0f9996764dea002cdadddc564b19c'],
  ])
  expect([...published.keys()]).toStrictEqual(generationHistory.map(({ generation }) => generation))
  const digest = createHash('sha256').update(JSON.stringify(liveRecordKinds())).digest('hex')
  expect(digest, 'Strict record kinds changed: publish a new storage generation').toBe(
    published.get(storeGeneration),
  )
})

test('keeps published generation entries append-only', () => {
  expect(
    generationHistory.every(
      ({ generation }, i) => generation > (generationHistory[i - 1]?.generation ?? 0),
    ),
  ).toBe(true)
  const digests = generationHistory.map((entry) =>
    createHash('sha256').update(JSON.stringify(entry)).digest('hex'),
  )
  expect(digests).toStrictEqual([
    '2844d65a9d2e8b91f2483771a48023ecb63cf0bd1b342ee2853ec2d590c95d14',
  ])
})
