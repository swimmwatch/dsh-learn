import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findWorkspaceRoot, writeWorkspaceArtifacts } from '@deepseek-ai/dsh-typert-generator'
import { test } from 'vitest'

import { buildPlugin } from '../../scripts/build.ts'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const host = join('src', 'host', 'index.ts')
const types = join('src', 'host', 'types.ts')
const client = join('src', 'client', 'index.ts')
const tsconfig = 'tsconfig.host.json'
const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))

function rewrite(path: string, change: (source: string) => string): void {
  const before = readFileSync(path, 'utf8')
  const after = change(before)
  assert.notEqual(after, before, `Fixture mutation did not change ${path}`)
  writeFileSync(path, after)
}

async function withWorkspace(
  run: (root: string, pkg: string) => void | Promise<void>,
): Promise<void> {
  const root = mkdtempSync(join(tmpdir(), 'dsh Learn проверка-'))
  try {
    cpSync(join(repo, 'tests', 'fixtures', 'rpc'), root, { recursive: true })
    const protocol = join(root, 'packages', 'protocol-build-only')
    cpSync(join(repo, 'packages', 'protocol-build-only'), protocol, { recursive: true })
    const installed = new URL(import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
    const protocolDeps = fileURLToPath(new URL('../../', installed))
    symlinkSync(protocolDeps, join(protocol, 'node_modules'), 'junction')
    const deps = join(root, 'node_modules')
    mkdirSync(deps)
    symlinkSync(join(repo, 'node_modules', '@deepseek-ai'), join(deps, '@deepseek-ai'), 'junction')
    const zod = dirname(createRequire(installed).resolve('zod/package.json'))
    symlinkSync(zod, join(deps, 'zod'), 'junction')
    await run(root, join(root, 'packages', 'rpc-fixture'))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

function nodeOutput(cwd: string, status: number, ...args: string[]): string {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' })
  if (result.error) throw result.error
  const output = result.stdout + result.stderr
  assert.equal(result.status, status, output)
  return output
}

const clientArgs = [
  tsc,
  '--ignoreConfig',
  '--strict',
  '--noEmit',
  '--skipLibCheck',
  '--target',
  'ES2022',
  '--module',
  'NodeNext',
  client,
]

test('one build exposes a new typed method on both faces and rebuilds over prior output', async () => {
  await withWorkspace(async (root, pkg) => {
    const method = `  @Remote
  measure(request: MeasureRequest): MeasureValue {
    return { length: request.sample.length }
  }

  @Remote`
    rewrite(
      join(pkg, host),
      (source) =>
        `import type { MeasureRequest, MeasureValue } from './types.ts'\n${source.replace('  @Remote', method)}`,
    )
    appendFileSync(
      join(pkg, types),
      `
export interface MeasureRequest { readonly sample: string }
export interface MeasureValue { readonly length: number }
`,
    )
    appendFileSync(
      join(pkg, client),
      `
export async function measure(ctx: Parameters<typeof apply>[0]) {
  const remote = ctx.remote['rpc-fixture']
  const measured = await remote.measure({ sample: 'abc' })
  if (measured.ok) {
    measured.value.length satisfies number
    // @ts-expect-error The generated response length must not accept text.
    measured.value.length satisfies string
  }
  // @ts-expect-error The generated request must require text.
  await remote.measure({ sample: 3 })
}
`,
    )
    const lib = join(pkg, 'lib')
    const outputs = ['typert.host.js', 'typert.remote-client.js', 'client.js']
    const readOutputs = () => outputs.map((file) => readFileSync(join(lib, file), 'utf8'))
    await buildPlugin(root, pkg)
    const generated = readOutputs()
    for (const output of generated) assert.match(output, /\bmeasure\b/)
    nodeOutput(pkg, 0, ...clientArgs)

    const stale = join(lib, 'stale.js')
    writeFileSync(stale, 'stale')
    await buildPlugin(root, pkg)
    assert.equal(existsSync(stale), false)
    assert.deepEqual(readOutputs(), generated)

    rmSync(join(lib, 'typert.remote-client.d.ts'))
    assert.match(nodeOutput(pkg, 2, ...clientArgs), /TS7016: .*typert\.remote-client\.js/)
  })
}, 60_000)

test('root discovery requires a Host aggregate config and packages directory', async () => {
  await withWorkspace((root, pkg) => {
    assert.equal(findWorkspaceRoot(pkg), root)
    const config = join(root, tsconfig)
    const disabled = join(root, 'disabled.json')
    renameSync(config, disabled)
    assert.throws(() => findWorkspaceRoot(pkg), /cannot find workspace root above/)

    renameSync(disabled, config)
    renameSync(join(root, 'packages'), join(root, 'disabled-packages'))
    assert.throws(() => findWorkspaceRoot(root), /cannot find workspace root above/)
  })
})

const missingRemote = /Could not resolve .*typert\.remote-client\.js/
const mutations = [
  [
    'unregistered protocol project',
    tsconfig,
    /,\s*\{ "path": "\.\/packages\/protocol-build-only\/tsconfig\.json" \}/,
    '',
    missingRemote,
  ],
  ['missing workspace protocol alias', tsconfig, /,\s*"paths":\s*\{[^}]+\}/, '', missingRemote],
  [
    'published Remote without methods',
    host,
    /.+/s,
    `import '@deepseek-ai/dsh-typert-protocol'
/** @typert service rpcFixture */
export class RpcFixture { echo(): string { return 'sample' } }`,
    /publishes Remote artifacts but has no Remote methods/,
  ],
  [
    'root-only boundary type',
    host,
    /(export default class.*?echo\(request: )EchoRequest/s,
    'export interface RootRequest { readonly text: string }\n$1RootRequest',
    /Remote boundary type RootRequest must be exported from a public non-root type subpath/,
  ],
  [
    'missing declaration map in files',
    'package.json',
    /,\s*"lib\/typert\.remote-client\.d\.ts\.map"/,
    '',
    /package files must include lib\/typert\.remote-client\.d\.ts\.map/,
  ],
] as const

test.each(mutations)(
  'diagnoses %s',
  async (_label, file, pattern, replacement, expected) => {
    await withWorkspace(async (root, pkg) => {
      rewrite(join(file === tsconfig ? root : pkg, file), (source) =>
        source.replace(pattern, replacement),
      )
      await assert.rejects(() => buildPlugin(root, pkg), expected)
      assert.equal(existsSync(join(pkg, 'lib', 'typert.remote-client.js')), false)
    })
  },
  30_000,
)

test('reports the compiler diagnostic for calling the unary Remote decorator', async () => {
  await withWorkspace((root, pkg) => {
    rewrite(join(pkg, host), (source) => source.replace('@Remote', '@Remote()'))
    const build = new URL('../../scripts/build.ts', import.meta.url).href
    const script = `import { buildPlugin } from ${JSON.stringify(build)}; await buildPlugin(...process.argv.slice(1))`
    const output = nodeOutput(pkg, 1, '--input-type=module', '-e', script, root, pkg)
    assert.match(output, /TS2554: Expected 1-2 arguments, but got 0/)
  })
}, 30_000)

test('the artifact writer requires the workspace root before the artifacts', () => {
  assert.throws(
    () => Reflect.apply(writeWorkspaceArtifacts, undefined, [[]]),
    /artifacts is not iterable/,
  )
})
