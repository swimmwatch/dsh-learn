/** Pure checks of a packed plugin archive. No I/O. */
import { gunzipSync } from 'node:zlib'

const BLOCK = 512
// npm and pnpm add these to every archive.
const ALWAYS_PACKED = /^(?:package\.json|readme(?:\.[^/]*)?|licen[cs]e(?:\.[^/]*)?)$/i
// Modules the Web shell and Host provide; a bundle must leave them external.
// esbuild names each inlined module in a comment, also under the pnpm store path.
const HOST_MODULE = /^\/\/ (?:\S*\/)?node_modules\/(react-dom|react|@deepseek-ai\/[^/]+)\/(\S+)$/gm
// Only the generated descriptor's pure factory, not the protocol runtime or Gateway, travels with it.
const GENERATED_DESCRIPTOR_FACTORY = '@deepseek-ai/dsh-typert-protocol/lib/types/remote-info.js'

interface Manifest {
  name?: string
  files?: string[]
  exports?: Record<string, string | Record<string, string>>
  dsh?: { bundle?: { patch?: string } }
}

const text = (block: Buffer, start: number, length: number): string =>
  block
    .subarray(start, start + length)
    .toString('utf8')
    .replace(/\0.*$/s, '')

/**
 * Read the regular files of a gzipped npm archive.
 * @param archive - `.tgz` bytes as written by `pnpm pack`.
 * @returns file contents by path, without the `package/` prefix.
 * @throws {Error} when an entry lies outside `package/`.
 */
export function readArchive(archive: Buffer): Map<string, Buffer> {
  const tar = gunzipSync(archive)
  const files = new Map<string, Buffer>()
  let longName: string | undefined
  for (let entry = readEntry(tar, 0); entry !== undefined; entry = readEntry(tar, entry.next)) {
    // A pax header carries the full path of the next entry.
    if (entry.type === 'x') longName = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(String(entry.body))?.[1]
    if (entry.type !== '0' && entry.type !== '') continue
    const path = longName ?? entry.path
    longName = undefined
    if (!path.startsWith('package/')) throw new Error(`archive entry ${path} is outside package/`)
    files.set(path.slice('package/'.length), entry.body)
  }
  return files
}

function readEntry(
  tar: Buffer,
  offset: number,
): { path: string; type: string; body: Buffer; next: number } | undefined {
  if (offset + BLOCK > tar.length) return undefined
  const header = tar.subarray(offset, offset + BLOCK)
  const name = text(header, 0, 100)
  if (name === '') return undefined
  const parseInteger = parseInt
  const sizeField = text(header, 124, 12).trim()
  const size = parseInteger(sizeField || '0', 8)
  const prefix = text(header, 345, 155)
  return {
    path: prefix === '' ? name : `${prefix}/${name}`,
    type: text(header, 156, 1),
    body: tar.subarray(offset + BLOCK, offset + BLOCK + size),
    next: offset + BLOCK + Math.ceil(size / BLOCK) * BLOCK,
  }
}

// `files` and `exports` patterns use `*` for one path segment part.
const pattern = (glob: string): RegExp =>
  new RegExp(
    `^${glob
      .replace(/^\.\//, '')
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replaceAll('*', '[^/]*')}$`,
  )

const matches = (paths: string[], glob: string): boolean =>
  paths.some((path) => pattern(glob).test(path))

function exportProblems(paths: string[], exports: Manifest['exports']): string[] {
  return Object.entries(exports ?? {}).flatMap(([key, target]) => {
    const targets =
      typeof target === 'string'
        ? [[key, target] as const]
        : Object.entries(target).map(
            ([condition, file]) => [`${key} (${condition})`, file] as const,
          )
    return targets
      .filter(([, file]) => !matches(paths, file))
      .map(([label, file]) => `missing export ${label}: ${file}`)
  })
}

/**
 * List what is wrong with the files of a packed plugin.
 * @param files - archive contents from {@link readArchive}.
 * @returns one line per problem; empty when the archive is complete.
 */
export function packageProblems(files: Map<string, Buffer>): string[] {
  const raw = files.get('package.json')
  if (raw === undefined) return ['missing package.json']
  const manifest = JSON.parse(raw.toString('utf8')) as Manifest
  const paths = [...files.keys()]
  const listed = manifest.files ?? []
  const problems = [
    ...paths
      .filter(
        (path) => !ALWAYS_PACKED.test(path) && !listed.some((glob) => pattern(glob).test(path)),
      )
      .map((path) => `unexpected file ${path}`),
    ...listed.filter((glob) => !matches(paths, glob)).map((glob) => `missing ${glob}`),
    ...exportProblems(paths, manifest.exports),
  ]
  const patch = manifest.dsh?.bundle?.patch
  if (patch !== undefined && !matches(paths, patch)) problems.push(`missing bundle patch ${patch}`)
  return [...problems, ...bundleProblems(files, manifest)]
}

function bundleProblems(files: Map<string, Buffer>, manifest: Manifest): string[] {
  const problems = registrationProblems(files, manifest)
  for (const [path, body] of files) {
    if (!path.endsWith('.js')) continue
    const inlined = new Set<string>()
    const productClient = manifest.name === 'dsh-learn' && path === 'lib/client.js'
    for (const [, module, file] of body.toString('utf8').matchAll(HOST_MODULE)) {
      if (
        module === undefined ||
        (productClient && `${module}/${String(file)}` === GENERATED_DESCRIPTOR_FACTORY)
      )
        continue
      inlined.add(module)
    }
    for (const module of inlined) problems.push(`${path} inlines the host module ${module}`)
  }
  return problems
}

function registrationProblems(files: Map<string, Buffer>, manifest: Manifest): string[] {
  const client = manifest.exports?.['./client']
  if (typeof client !== 'string') return []
  const clientPath = client.replace(/^\.\//, '')
  const clientCode = files.get(clientPath)?.toString('utf8')
  // scripts/build.ts writes this registration of the Web module loader.
  const registration = `window.__ModuleLoader__.load({\n  id: ${JSON.stringify(manifest.name)},`
  return clientCode?.includes(registration) === false
    ? [`${clientPath} does not register the client id ${String(manifest.name)}`]
    : []
}
