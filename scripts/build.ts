import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  WorkspaceTypertGenerator,
  writeWorkspaceArtifacts,
} from '@deepseek-ai/dsh-typert-generator'
import { build } from 'esbuild'

// Modules the Web shell supplies to every plugin bundle (the shared baseline).
const SHARED_MODULES = ['react', 'react/jsx-runtime']

/**
 * Build a plugin in a workspace with its Host projects and protocol declarations prepared.
 * @param workspaceRoot - Absolute root of the Typert workspace.
 * @param packageRoot - Absolute root of the plugin package in that workspace.
 */
export async function buildPlugin(workspaceRoot: string, packageRoot: string): Promise<void> {
  const lib = join(packageRoot, 'lib')
  const { name } = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
    name: string
  }
  rmSync(lib, { recursive: true, force: true })

  const artifacts = new WorkspaceTypertGenerator(workspaceRoot).generateContributors(['host'])
  writeWorkspaceArtifacts(workspaceRoot, artifacts)

  const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))
  const declarations = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.host.json'], {
    cwd: packageRoot,
    stdio: 'inherit',
  })
  if (declarations.error) throw declarations.error
  if (declarations.status !== 0) throw new Error(`Declaration emit failed for ${name}`)

  await build({
    entryPoints: {
      index: join(packageRoot, 'src', 'host', 'index.ts'),
      'host-types': join(packageRoot, 'src', 'host', 'types.ts'),
    },
    outdir: lib,
    bundle: true,
    packages: 'external',
    platform: 'node',
    format: 'esm',
    target: 'node24',
    logLevel: 'warning',
  })

  const client = await build({
    entryPoints: [join(packageRoot, 'src', 'client', 'index.ts')],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'cjs',
    target: 'es2022',
    jsx: 'automatic',
    external: SHARED_MODULES,
    logLevel: 'warning',
  })
  const [output] = client.outputFiles
  if (!output) throw new Error('esbuild produced no client output')

  // The Web module loader registers a lazy CommonJS factory under the package name.
  const wrapped = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(name)},
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
${output.text}
    return module.exports
  },
})
`
  writeFileSync(join(lib, 'client.js'), wrapped)
  console.log(`built Host, types and Web client for ${name}`)
}

const entry = process.argv[1]
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
  await import('./prepare-rpc-protocol.ts')
  await buildPlugin(
    fileURLToPath(new URL('../', import.meta.url)),
    fileURLToPath(new URL('../packages/learn/', import.meta.url)),
  )
}
