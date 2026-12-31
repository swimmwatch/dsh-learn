import assert from 'node:assert/strict'
import { type ChildProcess, execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import {
  closeSync,
  createReadStream,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
} from 'node:fs'
import { lstat, readdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

const binaryDigest = '699b23c516bc5660b4ded07882381e877c066a4c7ba7c7124a929f3cd2cb1dc9'

/**
 * @param binary Existing extracted Linux GNU x64 binary from the pinned 1.21.0 archive.
 * @returns The verified version and SHA-256 for the evidence.
 */
export async function verifyQdrant(binary: string) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(binary)) hash.update(chunk as Buffer)
  assert.equal(hash.digest('hex'), binaryDigest, 'Not the pinned Qdrant GNU x64 binary')
  const { stdout } = await promisify(execFile)(binary, ['--version'], { timeout: 5000 })
  assert(/\b1\.21\.0\b/u.test(stdout), 'Wrong Qdrant version')
  return { version: '1.21.0', sha256: binaryDigest }
}

async function reservePort() {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address === 'object')
  await promisify(server.close.bind(server))()
  return address.port
}

/**
 * @param child Only the process created by this invocation.
 * @param binary Expected canonical path for the launched process.
 * @param port Reserved IPv4 loopback listener.
 * @returns Whether the exact child owns that listener, not merely whether a port responds.
 */
function boundBy(child: ChildProcess, binary: string, port: number) {
  const { pid } = child
  if (!pid || child.exitCode !== null || child.signalCode !== null) return false
  try {
    const processPath = `/proc/${String(pid)}`
    if (readlinkSync(`${processPath}/exe`) !== binary) return false
    const sockets = new Set(
      readdirSync(`${processPath}/fd`).flatMap((fd) => {
        try {
          return [readlinkSync(`${processPath}/fd/${fd}`)]
        } catch {
          return []
        }
      }),
    )
    const address = `0100007F:${port.toString(16).toUpperCase().padStart(4, '0')}`
    return readFileSync('/proc/net/tcp', 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .some((line) => {
        const fields = line.trim().split(/\s+/u)
        const inode = fields[9]
        return (
          inode !== undefined &&
          fields[1] === address &&
          fields[3] === '0A' &&
          sockets.has(`socket:[${inode}]`)
        )
      })
  } catch {
    return false
  }
}

const config = (port: number, key: string, evidence: string) => `log_level: WARN
telemetry_disabled: true
cluster:
  enabled: false
service:
  host: 127.0.0.1
  http_port: ${String(port)}
  grpc_port: null
  enable_cors: false
  enable_snapshot_url_recovery: false
  api_key: ${key}
storage:
  storage_path: ${JSON.stringify(join(evidence, 'qdrant-data'))}
  snapshots_path: ${JSON.stringify(join(evidence, 'qdrant-snapshots'))}
`

function spawnIndex(binary: string, file: string, evidence: string, snapshots: readonly string[]) {
  const stdout = openSync(join(evidence, 'qdrant.stdout'), 'wx', 0o600)
  try {
    const stderr = openSync(join(evidence, 'qdrant.stderr'), 'wx', 0o600)
    try {
      return spawn(
        binary,
        ['--config-path', file, ...snapshots.flatMap((snapshot) => ['--snapshot', snapshot])],
        {
          cwd: evidence,
          stdio: ['ignore', stdout, stderr],
          env: { PATH: '/usr/bin:/bin', HOME: evidence },
        },
      )
    } finally {
      closeSync(stderr)
    }
  } finally {
    closeSync(stdout)
  }
}

async function allocatedBytes(path: string, signal: AbortSignal): Promise<number> {
  signal.throwIfAborted()
  const entry = await lstat(path)
  signal.throwIfAborted()
  if (!entry.isDirectory()) return entry.blocks * 512
  const children = await readdir(path)
  let bytes = entry.blocks * 512
  for (const child of children) bytes += await allocatedBytes(join(path, child), signal)
  signal.throwIfAborted()
  return bytes
}

function peakMemory(child: ChildProcess) {
  assert(child.pid)
  const status = readFileSync(`/proc/${String(child.pid)}/status`, 'utf8')
  const value = Number(/^VmHWM:\s+(\d+) kB$/mu.exec(status)?.[1])
  assert(Number.isFinite(value))
  return value
}

async function waitReady(open: () => boolean, signal: AbortSignal) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(120_000)])
  while (!open()) {
    await delay(250, undefined, { signal: deadline })
  }
}

/**
 * @param binary Pinned executable and canonical path.
 * @param key Ephemeral fixture key written only inside the private workspace.
 * @param workspace Private configuration and curl files.
 * @param evidence Private lifecycle output and owned index storage.
 * @param signal Run deadline.
 * @param snapshots Owned closed snapshot addresses paired with exact synthetic collection names.
 * @returns Owned endpoint and cleanup, never an existing configured Qdrant instance.
 */
export async function startQdrant(
  binary: string,
  key: string,
  workspace: string,
  evidence: string,
  signal: AbortSignal,
  snapshots: readonly string[] = [],
) {
  const port = await reservePort()
  assert(![3080, 43181, 43184, 11434].includes(port))
  const file = join(workspace, 'qdrant.yaml')
  await writeFile(file, config(port, key, evidence), { mode: 0o600, flag: 'wx' })
  const child = spawnIndex(binary, file, evidence, snapshots)
  const ended = new Promise<void>((resolve) => {
    child.once('error', () => {
      resolve()
    })
    child.once('exit', () => {
      resolve()
    })
  })
  const open = () => boundBy(child, binary, port)
  const close = async () => {
    child.kill('SIGTERM')
    const timer = AbortSignal.timeout(5000)
    const clean = await Promise.race([
      ended.then(() => true),
      delay(5000, false, { signal: timer }).catch(() => false),
    ])
    if (!clean) child.kill('SIGKILL')
    await ended
  }
  try {
    await Promise.race([
      waitReady(open, signal),
      ended.then(() => {
        throw Error('Owned Qdrant exited during startup')
      }),
    ])
    return {
      port,
      open,
      close,
      snapshot: () => ({ qdrantPeakRssKiB: peakMemory(child) }),
      measure: async (deadline: AbortSignal) => {
        const qdrantDiskBytes = await allocatedBytes(join(evidence, 'qdrant-data'), deadline)
        deadline.throwIfAborted()
        return { qdrantDiskBytes, qdrantPeakRssKiB: peakMemory(child) }
      },
    }
  } catch (error) {
    await close()
    throw error
  }
}
