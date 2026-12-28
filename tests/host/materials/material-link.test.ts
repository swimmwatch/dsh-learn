import { once } from 'node:events'
import { createServer, type RequestListener } from 'node:http'
import { createConnection, type Socket } from 'node:net'
import { ReadableStream } from 'node:stream/web'
import { connect as connectTLS } from 'node:tls'
import { gzipSync } from 'node:zlib'

import { describe, expect, it, vi } from 'vitest'

import {
  acquireMaterialLink,
  type MaterialLinkTransport,
} from '../../../packages/learn/src/host/materials/service/acquire-material-link.ts'
import {
  acquireCheckedMaterialLink,
  createMaterialLinkTransport,
} from '../../../packages/learn/src/host/materials/tools/material-link-transport.ts'

vi.mock('node:tls', { spy: true })

const unusedConnection = () => Promise.reject(new Error('Unexpected connection'))
const FIXTURE_HOST = '127.0.0.1'
const CHECKED_IP = '192.0.2.10'
const HTML_BYTES = 4 * 1024 * 1024
const FILE_BYTES = 32 * 1024 * 1024
const FOUND = 302
const TEMPORARY_REDIRECT = 307
const UNAUTHORIZED = 401
const PAYMENT_REQUIRED = 402
const FORBIDDEN = 403
const NOT_FOUND = 404
const SUCCESS = 200
const PARTIAL_CONTENT = 206

/**
 * Use real HTTP framing on a loopback server without admitting loopback in production.
 * @param handler The fixture response handler.
 * @param run Test actions to perform while the fixture is listening.
 */
async function withLinkFixture(
  handler: RequestListener,
  run: (
    origin: string,
    transport: MaterialLinkTransport,
    socket: () => Socket | undefined,
  ) => Promise<void>,
) {
  const server = createServer(handler).listen(0, FIXTURE_HOST)
  try {
    await once(server, 'listening')
    const bound = server.address()
    if (!bound || typeof bound === 'string') throw new Error('Expected an owned fixture port')
    let connectedSocket: Socket | undefined
    const transport = createMaterialLinkTransport(
      () => Promise.resolve(['::ffff:c000:20a']),
      async (address, port) => {
        expect([address, port]).toEqual(['192.0.2.10', bound.port])
        const socket = createConnection({ host: FIXTURE_HOST, port: bound.port })
        await once(socket, 'connect')
        // Only this fixture substitutes the peer fact; the real adapter still verifies the fact.
        Object.defineProperty(socket, 'remoteAddress', { value: CHECKED_IP })
        connectedSocket = socket
        return socket
      },
    )
    await run(`http://materials.test:${String(bound.port)}`, transport, () => connectedSocket)
  } finally {
    server.close()
    server.closeAllConnections()
  }
}

async function collectCopy(bytes: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const chunks: Uint8Array[] = []
  for await (const chunk of bytes) chunks.push(chunk)
  return Buffer.concat(chunks)
}

describe('supplied material link acquisition', () => {
  it.each([
    ['not a URL', 'address-not-allowed'],
    ['ftp://materials.test/file', 'scheme-not-allowed'],
    ['https://learner@materials.test/', 'address-not-allowed'],
    ['http://localhost./', 'address-not-allowed'],
    ['http://127.0.0.1/', 'address-not-allowed'],
    ['http://[::1]/', 'address-not-allowed'],
    ['http://169.254.1.2/', 'address-not-allowed'],
    ['http://[::ffff:169.254.1.2]/', 'address-not-allowed'],
    ['http://0.0.0.0/', 'address-not-allowed'],
    ['http://[::]/', 'address-not-allowed'],
  ])('refuses %s without resolution or a connection', async (address, reason) => {
    const resolve = vi.fn(() => Promise.resolve(['192.0.2.10']))
    const connect = vi.fn(unusedConnection)
    const transport: MaterialLinkTransport = { resolve, connect }

    await expect(acquireMaterialLink(address, transport)).resolves.toEqual({
      kind: 'material-unavailable',
      reason,
    })
    expect(resolve).not.toHaveBeenCalled()
    expect(connect).not.toHaveBeenCalled()
  })

  it.each([
    { addresses: ['192.0.2.10', '::FFFF:A9FE:0102'], reason: 'address-not-allowed' },
    { addresses: ['192.0.2.10', 'fe80::1%fixture'], reason: 'address-not-allowed' },
    { addresses: [], reason: 'unreachable' },
  ])('does not open a route for DNS result $addresses', async ({ addresses, reason }) => {
    const resolve = vi.fn(() => Promise.resolve(addresses))
    const connect = vi.fn(unusedConnection)

    await expect(
      acquireMaterialLink('http://materials.test/', { resolve, connect }),
    ).resolves.toEqual({ kind: 'material-unavailable', reason })
    expect(connect).not.toHaveBeenCalled()
  })

  it.each([undefined, '127.0.0.1', '192.0.2.11'])(
    'closes an unexpected peer (%s) without sending an HTTP request',
    async (peerAddress) => {
      const read = vi.fn()
      const close = vi.fn()
      const connect = vi.fn(() => Promise.resolve({ peerAddress, read, close }))

      await expect(
        acquireMaterialLink('https://192.0.2.10/', { resolve: unusedConnection, connect }),
      ).resolves.toEqual({ kind: 'material-unavailable', reason: 'address-not-allowed' })
      expect(read).not.toHaveBeenCalled()
      expect(close).toHaveBeenCalledOnce()
    },
  )

  it('pins an allowed private route while preserving the original HTTPS name for the request', async () => {
    const resolve = vi.fn(() => Promise.resolve(['192.168.0.23']))
    const read = vi.fn((url: URL) => {
      expect(url.href).toBe('https://materials.test/closed')
      return Promise.resolve({
        status: UNAUTHORIZED,
        location: undefined,
        mediaType: undefined,
        contentEncoding: undefined,
        body: new ReadableStream<Uint8Array>(),
      })
    })
    const connect = vi.fn(() =>
      Promise.resolve({ peerAddress: '::ffff:c0a8:17', read, close: vi.fn() }),
    )

    await expect(
      acquireMaterialLink('https://materials.test/closed', { resolve, connect }),
    ).resolves.toMatchObject({ kind: 'acquired', source: { mediaType: 'text/html', open: null } })
    expect(resolve).toHaveBeenCalledExactlyOnceWith('materials.test')
    expect(connect).toHaveBeenCalledExactlyOnceWith('192.168.0.23', 443, expect.any(AbortSignal))
    expect(read).toHaveBeenCalledOnce()
  })

  it('reads one admitted relative hop without cookies or a subresource request', async () => {
    const requests: {
      path: string | undefined
      host: string | undefined
      cookie: string | undefined
      authorization: string | undefined
    }[] = []
    await withLinkFixture(
      (request, response) => {
        const { host, cookie, authorization } = request.headers
        requests.push({ path: request.url, host, cookie, authorization })
        if (request.url === '/start') {
          response.writeHead(FOUND, { location: 'page.pdf', 'set-cookie': 'learner=fixture' })
          response.end()
          return
        }
        response.end('<main>Owned static fixture<img src="/not-requested"></main>')
      },
      async (origin, transport) => {
        const address = `${origin}/start`
        const resolve = vi.fn((hostname: string) => transport.resolve(hostname))
        const result = await acquireMaterialLink(address, { ...transport, resolve })
        expect(result).toMatchObject({
          kind: 'acquired',
          source: { kind: 'link', address, mediaType: 'text/html' },
        })
        if (result.kind !== 'acquired' || result.source.kind !== 'link' || !result.source.open) {
          throw new Error('Expected readable link fixture')
        }
        const firstCopy = await collectCopy(result.source.open())
        expect(firstCopy.toString()).toBe(
          '<main>Owned static fixture<img src="/not-requested"></main>',
        )
        expect(await collectCopy(result.source.open())).toEqual(firstCopy)
        expect(resolve.mock.calls).toEqual([['materials.test'], ['materials.test']])
        const host = new URL(origin).host
        expect(requests).toStrictEqual([
          { path: '/start', host, cookie: undefined, authorization: undefined },
          { path: '/page.pdf', host, cookie: undefined, authorization: undefined },
        ])
      },
    )
  })

  it('does not contact the forbidden endpoint of a redirect', async () => {
    let requests = 0
    await withLinkFixture(
      (_request, response) => {
        requests += 1
        response
          .writeHead(TEMPORARY_REDIRECT, { location: 'http://127.0.0.1/must-not-request' })
          .end()
      },
      async (origin, transport) => {
        await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
          kind: 'material-unavailable',
          reason: 'address-not-allowed',
        })
        expect(requests).toBe(1)
      },
    )
  })

  it('stops at the sixth redirect without requesting its Location', async () => {
    const paths: (string | undefined)[] = []
    await withLinkFixture(
      (request, response) => {
        paths.push(request.url)
        response.writeHead(FOUND, { location: `/hop-${String(paths.length)}` }).end()
      },
      async (origin, transport) => {
        await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
          kind: 'material-unavailable',
          reason: 'unreachable',
          limit: 'redirects',
        })
        expect(paths).toEqual(['/', '/hop-1', '/hop-2', '/hop-3', '/hop-4', '/hop-5'])
      },
    )
  })

  it.each([UNAUTHORIZED, PAYMENT_REQUIRED, FORBIDDEN])(
    'keeps allowed but inaccessible HTTP %i distinct',
    async (status) => {
      await withLinkFixture(
        (_request, response) => {
          response.writeHead(status).end('Closed fixture that must not be copied')
        },
        async (origin, transport) => {
          await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
            kind: 'acquired',
            source: { kind: 'link', address: origin, mediaType: 'text/html', open: null },
          })
        },
      )
    },
  )

  it('distinguishes a missing page from an acquired but inaccessible page', async () => {
    await withLinkFixture(
      (_request, response) => {
        response.writeHead(NOT_FOUND).end('Missing fixture')
      },
      async (origin, transport) => {
        await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
          kind: 'material-unavailable',
          reason: 'not-found',
        })
      },
    )
  })

  it('reads a compressed document by its bytes even if both the path and header say HTML', async () => {
    const bytes = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(HTML_BYTES)])
    await withLinkFixture(
      (_request, response) => {
        response.setHeader('content-type', 'text/html')
        response.setHeader('content-encoding', 'gzip')
        response.end(gzipSync(bytes))
      },
      async (origin, transport) => {
        const result = await acquireMaterialLink(`${origin}/file.html`, transport)
        expect(result).toMatchObject({ kind: 'acquired', source: { mediaType: 'application/pdf' } })
        if (result.kind !== 'acquired' || result.source.kind !== 'link' || !result.source.open) {
          throw new Error('Expected the complete linked file')
        }
        expect((await collectCopy(result.source.open())).equals(bytes)).toBe(true)
      },
    )
  })

  it.each([
    ['WebVTT', 'WEBVTT\n\n00:00.000 --> 00:01.000\nOwned caption\n', 'text/vtt'],
    ['SRT', '1\r\n00:00:00,000 --> 00:00:01,000\r\nOwned caption\r\n', 'application/x-subrip'],
    ['PNG', '\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR', 'image/png'],
    ['JPEG', '\xff\xd8\xff\xe0', 'image/jpeg'],
    ['GIF', 'GIF89a', 'image/gif'],
    ['WebP', 'RIFF\x00\x00\x00\x00WEBP', 'image/webp'],
    ['WAV', 'RIFF\x00\x00\x00\x00WAVE', 'audio/wav'],
    ['Ogg', 'OggS\x00', 'application/ogg'],
    ['FLAC', 'fLaC', 'audio/flac'],
    ['MP4', '\x00\x00\x00\x18ftypisom', 'application/mp4'],
    ['legacy Office container', '\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', 'application/x-ole-storage'],
  ])(
    'uses the file budget for identifiable %s bytes despite a wrong MIME type',
    async (_title, signature, mediaType) => {
      const bytes = Buffer.alloc(HTML_BYTES + 1, ' ')
      bytes.write(signature, 'latin1')
      await withLinkFixture(
        (_request, response) => {
          response.setHeader('content-type', 'text/html')
          response.end(bytes)
        },
        async (origin, transport) => {
          const result = await acquireMaterialLink(`${origin}/file.html`, transport)
          expect(result).toMatchObject({ kind: 'acquired', source: { mediaType } })
          if (result.kind !== 'acquired' || result.source.kind !== 'link' || !result.source.open) {
            throw new Error('Expected the complete linked file')
          }
          expect(await collectCopy(result.source.open())).toEqual(bytes)
        },
      )
    },
  )

  it.each([
    {
      title: 'HTML with UTF-16LE BOM split across chunks',
      chunks: [
        Buffer.from([0xff]),
        Buffer.from([0xfe, 0x3c, 0x00]),
        Buffer.from('main>Owned', 'utf16le'),
      ],
      expectedType: 'text/html',
    },
    {
      title: 'HTML with UTF-16BE BOM',
      chunks: [Buffer.from('\uFEFF<article>Owned', 'utf16le').swap16()],
      expectedType: 'text/html',
    },
    {
      title: 'XHTML with an XML declaration',
      chunks: [Buffer.from('<?xml version="1.0"?><html></html>')],
      mediaType: 'application/octet-stream',
      expectedType: 'text/html',
    },
    {
      title: 'small XHTML with only a MIME hint',
      chunks: [Buffer.from('<aside>Owned fixture</aside>')],
      mediaType: 'application/xhtml+xml; charset=utf-8',
      expectedType: 'text/html',
    },
    {
      title: 'ZIP mislabeled as HTML',
      chunks: [Buffer.from('PK\x03\x04fixture')],
      mediaType: 'text/html',
      expectedType: 'application/zip',
    },
  ])(
    'recognizes $title from the available format evidence',
    async ({ chunks, mediaType, expectedType }) => {
      const transport: MaterialLinkTransport = {
        resolve: unusedConnection,
        connect: () =>
          Promise.resolve({
            peerAddress: CHECKED_IP,
            close: vi.fn(),
            read: () =>
              Promise.resolve({
                status: SUCCESS,
                location: undefined,
                mediaType,
                contentEncoding: undefined,
                body: ReadableStream.from(chunks),
              }),
          }),
      }
      await expect(
        acquireMaterialLink('http://192.0.2.10/file.data', transport),
      ).resolves.toMatchObject({
        kind: 'acquired',
        source: { mediaType: expectedType },
      })
    },
  )

  it('does not publish an unsupported encoded body as a document', async () => {
    await withLinkFixture(
      (_request, response) => {
        response.setHeader('content-encoding', 'fixture-unknown-coding')
        response.end('<main>Not an admitted encoding</main>')
      },
      async (origin, transport) => {
        await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
          kind: 'material-unavailable',
          reason: 'unreachable',
        })
      },
    )
  })

  it.each([
    {
      title: 'decoded HTML',
      limit: 'html-bytes',
      prefix: '<html>',
      size: HTML_BYTES + 1,
      level: 1,
    },
    { title: 'streamed HTML', limit: 'html-bytes', prefix: '<html>', size: HTML_BYTES, level: 0 },
    {
      title: 'XML-declared XHTML without a MIME hint',
      limit: 'html-bytes',
      prefix: '<?xml version="1.0"?><html>',
      size: HTML_BYTES + 1,
    },
    {
      title: 'unresolved markup mislabeled as a file',
      limit: 'html-bytes',
      prefix: '<aside>Owned fixture',
      mediaType: 'application/pdf',
      size: HTML_BYTES + 1,
    },
    {
      title: 'unproved plain text with a file-like header hint',
      limit: 'html-bytes',
      prefix: 'Owned synthetic text without a format signature',
      mediaType: 'text/plain',
      size: HTML_BYTES + 1,
    },
    { title: 'streamed file', limit: 'file-bytes', prefix: '%PDF-1.7\n', size: FILE_BYTES + 1 },
  ])(
    'refuses oversized $title without yielding a truncated copy',
    async ({ limit, prefix, size, level, mediaType }) => {
      const bytes = Buffer.alloc(size, ' ')
      bytes.write(prefix)
      await withLinkFixture(
        (_request, response) => {
          let body = bytes
          if (mediaType) response.setHeader('content-type', mediaType)
          if (level !== undefined) {
            response.setHeader('content-encoding', 'gzip')
            body = gzipSync(body, { level })
          }
          response.write(body)
          response.end()
        },
        async (origin, transport) => {
          await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
            kind: 'material-unavailable',
            reason: 'too-large',
            limit,
          })
        },
      )
    },
  )

  it.each([SUCCESS, PARTIAL_CONTENT])(
    'does not make an incomplete HTTP %i response available',
    async (status) => {
      await withLinkFixture(
        (_request, response) => {
          response.statusCode = status
          if (status === PARTIAL_CONTENT) {
            response.end('<main>A completed partial response</main>')
            return
          }
          response.setHeader('content-length', 1_000)
          response.write('<main>A fragment', () => {
            response.destroy()
          })
        },
        async (origin, transport) => {
          await expect(acquireMaterialLink(origin, transport)).resolves.toEqual({
            kind: 'material-unavailable',
            reason: 'unreachable',
          })
        },
      )
    },
  )

  it('counts DNS time against the 30-second budget of an endless response', async () => {
    vi.useFakeTimers()
    const releaseDNS = Promise.withResolvers<null>()
    const sent = Promise.withResolvers<null>()
    try {
      await withLinkFixture(
        (_request, response) => {
          response.write('<main>Not complete', () => {
            sent.resolve(null)
          })
        },
        async (origin, transport) => {
          const result = acquireMaterialLink(origin, {
            ...transport,
            async resolve(hostname) {
              await releaseDNS.promise
              return transport.resolve(hostname)
            },
          })
          await vi.advanceTimersByTimeAsync(20_000)
          releaseDNS.resolve(null)
          await sent.promise
          await vi.advanceTimersByTimeAsync(10_000)
          await expect(result).resolves.toEqual({
            kind: 'material-unavailable',
            reason: 'unreachable',
            limit: 'time',
          })
        },
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['timeout', 'cancel'])(
    'handles DNS %s without allowing a late result to open a connection',
    async (action) => {
      vi.useFakeTimers()
      const dns = Promise.withResolvers<readonly string[]>()
      const connect = vi.fn(unusedConnection)
      const caller = new AbortController()
      try {
        const result = acquireMaterialLink(
          'https://materials.test/',
          {
            resolve: () => dns.promise,
            connect,
          },
          caller.signal,
        )
        if (action === 'timeout') await vi.advanceTimersByTimeAsync(30_000)
        else caller.abort()
        await expect(result).resolves.toEqual({
          kind: 'material-unavailable',
          reason: 'unreachable',
          ...(action === 'timeout' ? { limit: 'time' } : {}),
        })
        dns.resolve(['192.0.2.10'])
        await vi.advanceTimersByTimeAsync(0)
        expect(connect).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    },
  )

  it.each(['materials.test', '192.0.2.10'])(
    'passes the checked socket and URL identity to normal TLS without fallback (%s)',
    async (host) => {
      let requests = 0
      const observedTLS = vi.mocked(connectTLS).mockClear()
      await withLinkFixture(
        (_request, response) => {
          requests += 1
          response.end('Must not receive a cleartext request')
        },
        async (origin, transport, socket) => {
          const url = new URL(origin)
          url.protocol = 'https:'
          url.hostname = host
          await expect(acquireMaterialLink(url.href, transport)).resolves.toEqual({
            kind: 'material-unavailable',
            reason: 'unreachable',
          })
          expect(socket()).toBeDefined()
          expect(observedTLS).toHaveBeenCalledExactlyOnceWith({
            socket: socket(),
            host,
            servername: host === 'materials.test' ? 'materials.test' : undefined,
            rejectUnauthorized: true,
          })
          expect(requests).toBe(0)
        },
      )
    },
  )

  it('uses the same refusal in the production adapter without contacting the local endpoint', async () => {
    await expect(acquireCheckedMaterialLink('http://127.0.0.1/')).resolves.toEqual({
      kind: 'material-unavailable',
      reason: 'address-not-allowed',
    })
  })
})
