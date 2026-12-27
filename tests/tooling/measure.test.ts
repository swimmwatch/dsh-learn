import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtempDisposable, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const command = fileURLToPath(new URL('../../scripts/measure.ts', import.meta.url))

async function contents(root: string) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  const snapshots = await Promise.all(
    entries.map(async (entry): Promise<[string, string | undefined]> => {
      const path = join(entry.parentPath, entry.name)
      const text = entry.isFile() ? await readFile(path, 'utf8') : undefined
      return [relative(root, path), text]
    }),
  )
  return new Map(snapshots)
}

test('measure reports deterministic first-party metrics without changing its input tree', async () => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-measure-'))
  const folder = 'packages/learn/src/shape'
  const fixtureFiles = {
    [`${folder}/a.ts`]: `export function core(a: number, b: number, c: number, d: number, e: number) {
  try { return a + b + c + d + e } catch { /* intentional */ }
}
export const unused = 0
export const multi = 0
export const testOnly = 0
export const importedOnly = 0
export const shadowed = 0
const helper = () => 'ReturnType<Fake>'
type Fake = ReturnType // Parameters<Fake>
`,
    [`${folder}/b.ts`]: `import { forwarded as run, multi, importedOnly, shadowed } from './bridge.ts'
void import('./only.ts')
void import('./only.ts')
type Input = Parameters<typeof run>
type Result = ReturnType<typeof run>
void run(1, 2, 3, 4, 5)
void multi
function helper(shadowed = 0) { return shadowed }
try { helper() } catch { void 'handled' }
`,
    [`${folder}/bridge.ts`]:
      "export { core as forwarded, importedOnly, multi, shadowed } from './a.ts'\n",
    [`${folder}/only.ts`]: 'export default 0',
    'packages/learn/src/other.ts': "import * as shape from './shape/a.ts'\r\nvoid shape.multi\r\n",
    'scripts/dry.mjs': 'function four(a, b, c, d) {}\n',
    '.scratch/experiments/mineru/checks.py': '# owned archival source\n',
    'tests/a.test.ts': `import { testOnly } from '../packages/learn/src/shape/a.ts'
void testOnly
void testOnly
`,
    'tests/empty.ts': '',
    'packages/learn/src/node_modules/vendor/index.ts': 'ignored',
    'packages/learn/lib/generated.js': 'ignored',
    '.scratch/exercise-mvp/exercises/upstream/fixture.js': 'ignored',
    '.scratch/experiments/rpc/packages/learn/generated-remote.d.ts': 'ignored',
  }
  const pads = (at: string, count: number, text: string) =>
    Array.from({ length: count }, (_, index): [string, string] => [
      `${at}/pad-${String(index)}.ts`,
      text,
    ])
  const files = [
    ...Object.entries(fixtureFiles),
    ...pads(folder, 17, '// pad\n'),
    ...pads(`${folder}/nested`, 20, ''),
  ]
  for (const [file, text] of files) {
    const path = join(fixture.path, file)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, text)
  }

  const before = await contents(fixture.path)
  const run = () =>
    execFileSync(process.execPath, [command], { cwd: fixture.path, encoding: 'utf8' })
  const output = run()
  const report: unknown = JSON.parse(output)
  assert.ok(report !== null && typeof report === 'object' && 'scope' in report)
  const { scope, ...metrics } = report
  assert.equal(typeof scope, 'string')
  assert.match(String(scope), /product.*tooling.*archive.*tests/u)
  assert.deepEqual(metrics, {
    source: { files: 44, lines: 42 },
    tests: { files: 2, lines: 3 },
    roles: {
      product: { files: 42, lines: 40 },
      tooling: { files: 1, lines: 1 },
      archive: { files: 1, lines: 1 },
      tests: { files: 2, lines: 3 },
    },
    medianLines: 1,
    largestFile: { path: 'packages/learn/src/shape/a.ts', lines: 10 },
    foldersOver20Files: [{ path: 'packages/learn/src/shape', files: 21 }],
    sameFolderSingleImporterFiles: 2,
    exports: { total: 7, oneUser: 2, oneUserOutsideTests: 1 },
    typeReferences: { Parameters: 1, ReturnType: 1 },
    functionsOverFourParameters: 1,
    emptyCatches: 1,
    repeatedHelperNames: [{ name: 'helper', files: 2 }],
  })
  assert.equal(run(), output)
  assert.deepEqual(await contents(fixture.path), before)
})
