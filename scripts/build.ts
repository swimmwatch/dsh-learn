import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  WorkspaceTypertGenerator,
  writeWorkspaceArtifacts,
} from '@deepseek-ai/dsh-typert-generator'
import { build } from 'esbuild'

import { parseLocalSearchPins } from './local-search-pins.ts'

// Modules the Web shell supplies to every plugin bundle (the shared baseline).
const SHARED_MODULES = ['react', 'react/jsx-runtime']
const LEARN_EXTERNALS = ['zod', '@deepseek-ai/dsh-client-ui-primitives/client']

/**
 * Build the Host and its public types without requiring a Client entry.
 * The workspace must already contain its Host projects and protocol declarations.
 * @param workspaceRoot - Absolute root of the Typert workspace.
 * @param packageRoot - Absolute root of the plugin package in that workspace.
 */
export async function buildHost(workspaceRoot: string, packageRoot: string): Promise<void> {
  const lib = join(packageRoot, 'lib')
  rmSync(lib, { recursive: true, force: true })

  const artifacts = new WorkspaceTypertGenerator(workspaceRoot).generateContributors(['host'])
  writeWorkspaceArtifacts(workspaceRoot, artifacts)

  const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))
  const declarations = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.host.json'], {
    cwd: packageRoot,
    stdio: 'inherit',
  })
  if (declarations.error) throw declarations.error
  if (declarations.status !== 0) throw new Error(`Declaration emit failed for ${packageRoot}`)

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

  if (resolve(packageRoot) === resolve(workspaceRoot, 'packages', 'learn')) {
    // Keep the generated input in the already packed Host entry, not in a second manifest.
    const source = join(workspaceRoot, 'docs', 'contracts', 'local-search-installation-plan.md')
    const pins = parseLocalSearchPins(readFileSync(source, 'utf8'))
    const entry = join(lib, 'index.js')
    const host = readFileSync(entry, 'utf8')
    writeFileSync(entry, `const __dshLearnLocalSearchPins = ${JSON.stringify(pins)}\n${host}`)
  }
}

/**
 * Build the Host and Web Client of a plugin in a prepared workspace.
 * @param workspaceRoot - Absolute root of the Typert workspace.
 * @param packageRoot - Absolute root of the plugin package in that workspace.
 * @param externals - Additional shell modules used by this Client build.
 */
export async function buildPlugin(
  workspaceRoot: string,
  packageRoot: string,
  externals: string[] = [],
): Promise<void> {
  const { name } = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
    name: string
  }
  await buildHost(workspaceRoot, packageRoot)
  const client = await build({
    entryPoints: [join(packageRoot, 'src', 'client', 'index.ts')],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'cjs',
    target: 'es2022',
    jsx: 'automatic',
    external: [...SHARED_MODULES, ...externals],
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
  writeFileSync(join(packageRoot, 'lib', 'client.js'), wrapped)
}

const entry = process.argv[1]
const entryUrl =
  entry !== undefined && existsSync(entry) ? pathToFileURL(realpathSync(entry)) : undefined
if (entryUrl !== undefined && entryUrl.href === import.meta.url) {
  await import('./prepare-rpc-protocol.ts')
  await buildPlugin(
    fileURLToPath(new URL('../', import.meta.url)),
    fileURLToPath(new URL('../packages/learn/', import.meta.url)),
    LEARN_EXTERNALS,
  )
  console.log('built Host, types and Web client')
}
