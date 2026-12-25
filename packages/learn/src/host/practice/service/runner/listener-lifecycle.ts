import { once } from 'node:events'
import type { Server } from 'node:http'

import { prepareRunnerSocket } from './socket-address.ts'

/**
 * Attach ownership of a single IPC address to the listener's async disposal.
 * @param server Native HTTP server that has not started listening.
 * @param home Profile directory for the socket.
 * @returns The listening server and IPC address.
 */
export async function bindRunnerListener(server: Server, home: string) {
  const socket = await prepareRunnerSocket(home)
  try {
    server.listen({ path: socket.path })
    await once(server, 'listening')
  } catch {
    await socket[Symbol.asyncDispose]()
    throw new Error('Runner listener failed to bind')
  }

  const close = server[Symbol.asyncDispose].bind(server)
  server[Symbol.asyncDispose] = async () => {
    await close()
    await socket[Symbol.asyncDispose]()
  }
  return { server, socketPath: socket.path }
}
