import { createConnection, createServer, type Socket } from 'node:net'
import { join, relative } from 'node:path'

export const sampleRequest = {
  change: 'change-sample',
  retireSource: 'retire-reread-source',
  publishEdition: 'publish-reread-edition',
} as const

export type SampleRequest = (typeof sampleRequest)[keyof typeof sampleRequest]
const requests = Object.values(sampleRequest)
const maxFrameLength = 32
const timeoutMs = 30_000

export const sampleReply = {
  changed: 'changed',
  alreadyChanged: 'already-changed',
  alreadyRequested: 'already-requested',
  sourceRetired: 'source-retired',
  editionPublished: 'edition-published',
  refused: 'refused',
} as const

type Reply = (typeof sampleReply)[keyof typeof sampleReply]
type Commands = Partial<Record<SampleRequest, (signal: AbortSignal) => Promise<Reply>>>

/**
 * @param runDirectory The private disposable stand run directory.
 * @param run A verified launch ID, not user input.
 * @returns A short, relative Unix socket pathname, also in deeply nested worktrees.
 */
export function sampleEndpoint(runDirectory: string, run: string): string {
  return relative(process.cwd(), join(runDirectory, `sample-${run}.sock`))
}

function readFrame(socket: Socket): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    socket.setEncoding('utf8').on('data', (part: string) => {
      body += part
      if (body.length > maxFrameLength) socket.destroy(new Error('Invalid sample frame'))
    })
    socket.once('end', () => {
      resolve(body)
    })
    socket.once('error', reject)
    socket.once('close', () => {
      reject(new Error('Sample connection closed'))
    })
    socket.setTimeout(timeoutMs, () => socket.destroy(new Error('Sample connection timed out')))
  })
}

/**
 * @param path The verified socket for this stand start.
 * @param request A fixed command frame, with no payload or target.
 * @returns One complete fixture reply.
 */
export async function sendSampleRequest(path: string, request: SampleRequest): Promise<string> {
  const socket = createConnection(path)
  socket.once('connect', () => socket.end(request))
  try {
    return await readFrame(socket)
  } finally {
    socket.destroy()
  }
}

/**
 * @param path The private endpoint for this disposable fixture activation.
 * @param commands Only the writers enabled for this fixture activation.
 * @param lifetime The owning fixture's lifetime, also aborted if the listener fails.
 * @returns The readiness of the scoped listener.
 */
export function listenSampleCommand(
  path: string,
  commands: Commands,
  lifetime: AbortController,
): Promise<void> {
  const { signal } = lifetime
  const sockets = new Set<Socket>()
  const server = createServer({ allowHalfOpen: true }, (socket) => {
    sockets.add(socket)
    socket.once('close', () => sockets.delete(socket))
    async function respond() {
      const frame = await readFrame(socket)
      const request = requests.find((candidate) => candidate === frame)
      if (request === undefined || signal.aborted) return socket.destroy()
      const write = commands[request]
      return socket.end(write === undefined ? sampleReply.refused : await write(signal))
    }
    void respond().catch(() => socket.destroy())
  })
  function dispose() {
    server.close()
    for (const socket of sockets) socket.destroy()
  }
  const ready = new Promise<void>((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
    server.once('close', resolve)
  })
  signal.addEventListener('abort', dispose, { once: true })
  server.on('error', () => {
    lifetime.abort()
  })
  server.listen(path)
  return ready
}
