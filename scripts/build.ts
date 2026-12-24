/** Build the Host and Web client halves into packages/learn/lib/. */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { build } from 'esbuild'

const plugin = new URL('../packages/learn/', import.meta.url)
const path = (relative: string): string => fileURLToPath(new URL(relative, plugin))
const { name } = JSON.parse(readFileSync(path('package.json'), 'utf8')) as { name: string }
// Modules the Web shell supplies to every plugin bundle (the shared baseline).
const SHARED_MODULES = ['react', 'react/jsx-runtime']

rmSync(path('lib/'), { recursive: true, force: true })

await build({
  entryPoints: [path('src/host/index.ts')],
  outfile: path('lib/index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  logLevel: 'warning',
})

const client = await build({
  entryPoints: [path('src/client/index.ts')],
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
writeFileSync(path('lib/client.js'), wrapped)
console.log(`built packages/learn/lib/index.js and packages/learn/lib/client.js for ${name}`)
