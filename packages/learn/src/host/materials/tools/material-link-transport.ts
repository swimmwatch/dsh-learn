import { lookup } from 'node:dns/promises'
import { once } from 'node:events'
import { type IncomingMessage, request } from 'node:http'
import { createConnection, isIP, type Socket } from 'node:net'
import { connect as connectTLS } from 'node:tls'

import {
  acquireMaterialLink,
  type MaterialLinkAcquisition,
  type MaterialLinkTransport,
} from '../service/acquire-material-link.ts'
import { linkHostname } from '../service/material-link-policy.ts'

type DialAddress = (address: string, port: number, signal: AbortSignal) => Promise<Socket>

async function lookupAddresses(hostname: string): Promise<string[]> {
  const records = await lookup(hostname, { all: true })
  return records.map(({ address }) => address)
}

async function dialAddress(address: string, port: number, signal: AbortSignal): Promise<Socket> {
  const socket = createConnection({ host: address, port })
  try {
    await once(socket, 'connect', { signal })
    return socket
  } catch (error) {
    socket.destroy()
    throw error
  }
}

async function secureConnection(
  socket: Socket,
  hostname: string,
  signal: AbortSignal,
): Promise<Socket> {
  const tls = connectTLS({
    socket,
    host: hostname,
    servername: isIP(hostname) ? undefined : hostname,
    rejectUnauthorized: true,
  })
  try {
    await once(tls, 'secureConnect', { signal })
    return tls
  } catch (error) {
    tls.destroy()
    throw error
  }
}

function sendRequest(socket: Socket, url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  // An existing direct connection prevents agent pooling, proxies and another DNS resolution.
  return new Promise((resolve, reject) => {
    const exchange = request(
      {
        createConnection: () => socket,
        path: url.pathname + url.search,
        headers: { host: url.host, connection: 'close', 'accept-encoding': 'gzip, deflate, br' },
        signal,
      },
      resolve,
    )
    exchange.once('error', reject)
    exchange.once('close', () => {
      reject(new Error('HTTP response not received'))
    })
    exchange.end()
  })
}

/**
 * Expose direct TCP peer evidence before starting TLS or HTTP.
 * @param resolve Native use resolves all addresses in a single lookup.
 * @param dial Connects directly to the chosen IP, without resolving the hostname again.
 * @returns The native HTTP/TLS adapter with its resolver and socket boundary supplied.
 */
export function createMaterialLinkTransport(
  resolve: MaterialLinkTransport['resolve'],
  dial: DialAddress,
): MaterialLinkTransport {
  return {
    resolve,
    /**
     * Keep ownership of the socket from the initial peer proof through HTTP body completion.
     * @param address The selected canonical IP, never the URL hostname.
     * @param port The effective URL port.
     * @param signal The link's common deadline and cancellation signal.
     * @returns One connection whose request is not sent until its peer is checked.
     */
    async connect(address, port, signal) {
      const socket = await dial(address, port, signal)
      let active = socket
      return {
        peerAddress: socket.remoteAddress,
        async read(url, readSignal) {
          if (url.protocol === 'https:')
            active = await secureConnection(socket, linkHostname(url), readSignal)
          readSignal.throwIfAborted()
          const response = await sendRequest(active, url, readSignal)
          // No text encoding is set. Node destroys an incomplete message with an error,
          // so consuming the byte stream to completion never publishes a truncated body.
          const body: AsyncIterable<Buffer> = response
          return {
            status: Number(response.statusCode),
            location: response.headers.location,
            mediaType: response.headers['content-type'],
            contentEncoding: response.headers['content-encoding'],
            body,
          }
        },
        close: () => {
          active.destroy()
        },
      }
    },
  }
}

/**
 * Acquire a supplied link with the production resolver and direct socket transport.
 * @param address Original address supplied to acquisition.
 * @param signal Optional cancellation of the calling operation.
 * @returns The acquisition outcome, never the final redirect URL or transport diagnostics.
 */
export function acquireCheckedMaterialLink(
  address: string,
  signal?: AbortSignal,
): Promise<MaterialLinkAcquisition> {
  return acquireMaterialLink(
    address,
    createMaterialLinkTransport(lookupAddresses, dialAddress),
    signal,
  )
}
