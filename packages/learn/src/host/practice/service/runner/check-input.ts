export type CheckFile = Readonly<{ path: string; contentBase64: string }>

const BLOCK = 512
const NAME_BYTES = 100
const PATH = /^[\w.-]+(?:\/[\w.-]+)*$/u
export const EXERCISE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

function addPath(path: string, entries: Map<string, 'file' | 'dir'>) {
  if (path.length > NAME_BYTES || !PATH.test(path) || entries.has(path)) return false
  const segments = path.split('/')
  if (segments.some((part) => part === '.' || part === '..')) return false
  let directory = ''
  for (const part of segments.slice(0, -1)) {
    directory = directory ? `${directory}/${part}` : part
    if (entries.get(directory) === 'file') return false
    entries.set(directory, 'dir')
  }
  entries.set(path, 'file')
  return true
}

function header(path: string, size: number) {
  const block = Buffer.alloc(BLOCK)
  block.write(path)
  block.write('0000644\0' + '0000000\0'.repeat(2), NAME_BYTES) // mode, uid, gid
  block.write(`${size.toString(8).padStart(11, '0')}\0` + '00000000000\0', 124) // size, mtime
  block.fill(32, 148, 156)
  block[156] = 48 // POSIX regular file
  block.write('ustar\0' + '00', 257)
  const checksum = block.reduce((total, byte) => total + byte, 0)
  block.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148)
  return block
}

function* tar(files: ReadonlyMap<string, Buffer>) {
  for (const [path, data] of files) {
    yield header(path, data.length)
    if (data.length) yield data
    const padding = (BLOCK - (data.length % BLOCK)) % BLOCK
    if (padding) yield Buffer.alloc(padding)
  }
  yield Buffer.alloc(2 * BLOCK)
}

export const prepareCheckInput = (
  files: readonly CheckFile[],
  solutionPath: string,
  { bytes, inodes }: { bytes: number; inodes: number },
) => {
  if (files.length > inodes) return
  const entries = new Map<string, 'file' | 'dir'>()
  const decoded = new Map<string, Buffer>()
  let remaining = bytes
  for (const { path, contentBase64 } of files) {
    if (!addPath(path, entries) || entries.size >= inodes) return // includes the tmpfs root
    if (contentBase64.length > 4 * Math.ceil(remaining / 3)) return
    const data = Buffer.from(contentBase64, 'base64')
    if (data.length > remaining || data.toString('base64') !== contentBase64) return
    remaining -= data.length
    decoded.set(path, data)
  }
  if (!decoded.has(solutionPath)) return
  return {
    stdin: tar(decoded),
    otherPaths: [...decoded.keys()].filter((path) => path !== solutionPath),
  }
}
