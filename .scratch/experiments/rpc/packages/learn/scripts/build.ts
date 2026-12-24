/** Build the Host and Web client halves into lib/. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { build } from 'esbuild'

const root = new URL('../', import.meta.url)
const path = (relative: string): string => fileURLToPath(new URL(relative, root))
const { name } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { name: string }
// Modules the Web shell supplies to every plugin bundle (the shared baseline).
const SHARED_MODULES = ['react', 'react/jsx-runtime']

await build({
  entryPoints: [path('src/host/index.ts')],
  outfile: path('lib/index.js'),
  bundle: true,
  packages: 'external',
  tsconfig: path('tsconfig.host.json'),
  platform: 'node',
  format: 'esm',
  target: 'node24',
  logLevel: 'warning',
})

await build({
  entryPoints: [path('src/host/types.ts')],
  outfile: path('lib/types/host/types.js'),
  platform: 'node',
  format: 'esm',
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
writeFileSync(new URL('lib/client.js', root), wrapped)
console.log(`built lib/index.js and lib/client.js for ${name}`)
