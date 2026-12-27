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
import { setAsideV2 } from '../../packages/learn/src/host/storage/set-aside-record.ts'

function recordShape(checker: ts.TypeChecker, type: ts.Type): string {
  if (type.isUnion()) {
    const variants = type.types.map((part) => recordShape(checker, part)).sort()
    return `(${variants.join('|')})`
  }
  if (!(type.flags & ts.TypeFlags.Object)) return checker.typeToString(type)
  const element = checker.getIndexTypeOfType(type, ts.IndexKind.Number)
  if (element) return `array(${recordShape(checker, element)})`
  const fields = type.getProperties().map((property) => {
    const name = JSON.stringify(property.name)
    const optional = property.flags & ts.SymbolFlags.Optional ? '?' : ''
    const shape = recordShape(checker, checker.getTypeOfSymbol(property))
    return `${name}${optional}:${shape}`
  })
  return `{${fields.sort().join(',')}}`
}

// Discover strict feature records and include the shared preservation input shape explicitly.
function liveRecordShapes() {
  const host = resolve('packages/learn/src/host')
  const files = ts.sys.readDirectory(host, ['.ts'], undefined, ['*/storage/*.ts'])
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    strict: true,
    lib: ['lib.es2024.d.ts'],
    types: [],
  })
  const checker = program.getTypeChecker()
  const setAsideShape = setAsideV2.toJSONSchema({ io: 'input' })
  const shapes = new Set([`set_aside_records/v2:${JSON.stringify(setAsideShape)}`])
  for (const file of files) {
    const source = program.getSourceFile(file)
    const owner = source && checker.getSymbolAtLocation(source)
    if (!owner) throw new Error(`Missing strict storage module: ${file}`)
    for (const parser of checker.getExportsOfModule(owner)) {
      if (!/^parse\w+Record$/.test(parser.name)) continue
      for (const signature of checker.getTypeOfSymbol(parser).getCallSignatures()) {
        const shape = recordShape(checker, signature.getReturnType())
        shapes.add(`${parser.name}:${shape}`)
      }
    }
  }
  return [...shapes].sort()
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

test('requires a new generation when a strict persisted record shape changes', () => {
  // Append a digest for the new generation; keep the published digests unchanged.
  const published = new Map([
    [1, 'e1006bef790917d90054737c88f11a18fb42af76848bf83529f072897f329c52'],
    [2, 'e1006bef790917d90054737c88f11a18fb42af76848bf83529f072897f329c52'],
    [3, 'ccfab5cf6b185d0307a50ca4becacd102fabe84bc95aea756719b76d3827e361'],
    [4, 'ccfab5cf6b185d0307a50ca4becacd102fabe84bc95aea756719b76d3827e361'],
    [5, '0beed115661a16514c89e6429f2efac3206405e4ca595fa3c065a3c9bdc63d97'],
    [6, 'cedd90b5896982e113c841a21802e4609514c93c0e80ddae1aa74a7b282e5452'],
    [7, 'b5f37b39ff95d103fd01555225c87d11a697a26467f75e56871a8112f291af07'],
    [8, 'e0e314dc137742049f0f5c59f13491a8a111b1841c7435ff865a45c32ffc97d3'],
  ])
  expect([...published.keys()]).toStrictEqual(generationHistory.map(({ generation }) => generation))
  const digest = createHash('sha256').update(JSON.stringify(liveRecordShapes())).digest('hex')
  expect(digest, 'Strict record shapes changed: publish a new storage generation').toBe(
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
    'd063cb46bd0ee275f6f280f3be90e35d2b6d183688fdc7223a37d6450c0950bf',
    'e0b56f9e2aee8d64d22bef588caba4626cb8c17cc8102a60ba6a6af8df015af2',
    'c7851363f9ea8c4382b9980a2b2073004a1369e1fdf90fa19149f2f294c9df9b',
    '8d39976e36ed01669d7b8103fa204fcbc817454ce7b6ee9b0879d272c04d53f3',
    '57ffbb06e9a0875bf49183791b37e59101e52bc88e8d78668b47ccae4b3f594d',
    '0ed9d48c17be1f15ad9e88bd75a39d41bdecfb8a77f22a4643d4886d36725cfa',
    '1df09e3759c674e60ee2de97ae7d60832ffed56f9268a617367e14f939040bfa',
  ])
})
