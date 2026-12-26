import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'

import { test } from 'vitest'

import { packageProblems, readArchive } from '../../scripts/package-check/archive.ts'

// Minimal ustar writer: one 512-byte header per file, content padded to 512 bytes.
function tgz(files: Record<string, string>): Buffer {
  const blocks: Buffer[] = []
  for (const [path, text] of Object.entries(files)) {
    const body = Buffer.from(text)
    const header = Buffer.alloc(512)
    header.write(path, 0)
    header.write('0000644\0', 100)
    header.write(`${body.length.toString(8).padStart(11, '0')}\0`, 124)
    header.write('0', 156)
    header.write('ustar\u000000', 257)
    header.write('        ', 148)
    const sum = header.reduce((total, byte) => total + byte, 0)
    header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148)
    blocks.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512))
  }
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]))
}

const manifest = {
  name: 'dsh-learn',
  exports: {
    '.': './lib/index.js',
    './client': './lib/client.js',
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
  },
  files: ['lib/index.js', 'lib/client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg'],
  dsh: { bundle: { patch: './cordis.patch.yml' } },
}

const client =
  'window.__ModuleLoader__.load({\n  id: "dsh-learn",\n  factory: (require) => {}\n})\n'

function goodPackage(): Record<string, string> {
  return {
    'package/package.json': JSON.stringify(manifest),
    'package/README.md': '# DSH Learn\n',
    'package/lib/index.js': 'export const name = "dsh-learn"\n',
    'package/lib/client.js': client,
    'package/cordis.patch.yml': '- insert: []\n',
    'package/locale/en.json': '{}',
    'package/locale/ru.json': '{}',
    'package/icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
  }
}

const problems = (files: Record<string, string>): string[] =>
  packageProblems(readArchive(tgz(files)))

test('the archive reader returns the packed files without the package/ prefix', () => {
  const files = readArchive(tgz({ 'package/a.txt': 'a', 'package/b/c.txt': 'bc' }))
  assert.deepEqual([...files.keys()], ['a.txt', 'b/c.txt'])
  assert.equal(files.get('b/c.txt')?.toString(), 'bc')
})

test('the archive reader refuses a file outside package/', () => {
  assert.throws(() => readArchive(tgz({ 'other/a.txt': 'a' })), /outside package\//)
})

test('a complete package has no problems', () => {
  assert.deepEqual(problems(goodPackage()), [])
})

test('a file that the manifest does not list is reported', () => {
  const files = { ...goodPackage(), 'package/src/client/index.ts': '', 'package/.env': 'KEY=x' }
  assert.deepEqual(problems(files), ['unexpected file src/client/index.ts', 'unexpected file .env'])
})

test('a missing listed file, export target or bundle patch is reported', () => {
  const dropped = /^package\/(?:lib\/client\.js|cordis\.patch\.yml|locale\/.*)$/
  const files = Object.fromEntries(
    Object.entries(goodPackage()).filter(([path]) => !dropped.test(path)),
  )
  assert.deepEqual(problems(files), [
    'missing lib/client.js',
    'missing cordis.patch.yml',
    'missing locale/*.json',
    'missing export ./client: ./lib/client.js',
    'missing export ./locale/*.json: ./locale/*.json',
    'missing bundle patch ./cordis.patch.yml',
  ])
})

test('an archive must contain both conditional export targets', () => {
  const files: Record<string, string> = {
    ...goodPackage(),
    'package/package.json': JSON.stringify({
      ...manifest,
      exports: {
        ...manifest.exports,
        './types': { types: './lib/types.d.ts', default: './lib/types.js' },
      },
      files: [...manifest.files, 'lib/types.d.ts', 'lib/types.js'],
    }),
    'package/lib/types.js': 'export {}\n',
    'package/lib/types.d.ts': 'export {}\n',
  }
  assert.deepEqual(problems(files), [])

  const withoutDeclaration = { ...files }
  delete withoutDeclaration['package/lib/types.d.ts']
  assert.deepEqual(problems(withoutDeclaration), [
    'missing lib/types.d.ts',
    'missing export ./types (types): ./lib/types.d.ts',
  ])

  const withoutRuntime = { ...files }
  delete withoutRuntime['package/lib/types.js']
  assert.deepEqual(problems(withoutRuntime), [
    'missing lib/types.js',
    'missing export ./types (default): ./lib/types.js',
  ])
})

test('conditional client targets are checked for presence, not Web registration', () => {
  const files = {
    ...goodPackage(),
    'package/package.json': JSON.stringify({
      ...manifest,
      exports: {
        ...manifest.exports,
        './client': { types: './lib/client.d.ts', default: './lib/client.js' },
      },
    }),
    'package/lib/client.js': 'export {}\n',
  }
  assert.deepEqual(problems(files), ['missing export ./client (types): ./lib/client.d.ts'])
})

test('a client bundle registered under another id is reported', () => {
  const files = { ...goodPackage(), 'package/lib/client.js': client.replace('"dsh-learn"', '"x"') }
  assert.deepEqual(problems(files), ['lib/client.js does not register the client id dsh-learn'])
})

test('a bundle that inlines a module the host shares is reported', () => {
  const files = {
    ...goodPackage(),
    'package/lib/client.js': `${client}// node_modules/react/cjs/react.production.js\n`,
  }
  assert.deepEqual(problems(files), ['lib/client.js inlines the host module react'])
})

test('only the generated descriptor factory may travel with the Client contribution', () => {
  const factory = '// node_modules/@deepseek-ai/dsh-typert-protocol/lib/types/remote-info.js\n'
  const files: Record<string, string> = {
    ...goodPackage(),
    'package/lib/client.js': `${client}${factory}`,
  }
  assert.deepEqual(problems(files), [])
  files['package/lib/client.js'] =
    `${client}${factory}// node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/client.js\n`
  files['package/lib/index.js'] = factory
  assert.deepEqual(problems(files), [
    'lib/index.js inlines the host module @deepseek-ai/dsh-typert-protocol',
    'lib/client.js inlines the host module @deepseek-ai/dsh-client-ui-primitives',
  ])
})

test('a host module inlined from the pnpm store is reported', () => {
  const comment = '// node_modules/.pnpm/react-dom@19.3.1/node_modules/react-dom/cjs/client.js\n'
  const files = { ...goodPackage(), 'package/lib/client.js': `${client}${comment}` }
  assert.deepEqual(problems(files), ['lib/client.js inlines the host module react-dom'])
})

test('an archive without package.json is reported', () => {
  assert.deepEqual(problems({ 'package/README.md': '' }), ['missing package.json'])
})
