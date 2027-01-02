import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

import { test, vi } from 'vitest'

const origin = 'https://penpot.example.test'
const file = '11111111-1111-1111-1111-111111111111'
const team = '22222222-2222-2222-2222-222222222222'
const project = '33333333-3333-3333-3333-333333333333'
const page = '44444444-4444-4444-4444-444444444444'
const activePage = '88888888-8888-8888-8888-888888888888'
const objectId = '55555555-5555-5555-5555-555555555555'
const job = '66666666-6666-6666-6666-666666666666'
const asset = '77777777-7777-7777-7777-777777777777'
const path = `/assets/by-id/${asset}`
const editor = `${origin}/?team-id=${team}&file-id=${file}#/workspace`
const workspaceQuery = `screen=workspace&team-id=${team}&file-id=${file}&page-id=${activePage}`
const workspace = `${origin}/?${workspaceQuery}`
const wireType = 'application/transit+json'
const marker = '/* PENPOT_EXPORT_REQUEST */ null'
const source = readFileSync(
  new URL('../../scripts/penpot-export/browser.js', import.meta.url),
  'utf8',
)
const HTTP_OK = 200
const HTTP_ACCEPTED = 202
const HTTP_UNAUTHORIZED = 401

function transit(value: unknown, status = HTTP_OK): Response {
  return Response.json(value, { status, headers: { 'Content-Type': `${wireType};charset=utf-8` } })
}

/**
 * Run only the repository payload in a fresh realm without access to the actual editor or fetch.
 * @param href - Synthetic active page URL.
 * @param topFrame - Whether this page is the top frame.
 * @returns The request evaluator and observable fetch substitute.
 */
function editorMock(href = editor, topFrame = true) {
  const fetch = vi.fn<(target: string, init: RequestInit) => Promise<Response>>()
  const window: { fetch: typeof fetch; location: URL; top: object } = {
    fetch,
    location: new URL(href),
    top: {},
  }
  if (topFrame) window.top = window
  async function run(fields: Record<string, unknown>): Promise<unknown> {
    const request = JSON.stringify({ origin, file, ...fields })
    const result: unknown = await runInNewContext(
      source.replace(marker, () => request),
      {
        window,
        AbortSignal,
        URL,
        btoa,
      },
    )
    return JSON.parse(JSON.stringify(result))
  }
  return { fetch, run }
}

test.each([
  ['legacy editor', editor],
  ['query workspace on a different page', workspace],
])('submits the manifest page group from the %s', async (_title, href) => {
  assert.equal(source.split(marker).length, 2)
  const { fetch, run } = editorMock(href)
  fetch.mockResolvedValue(
    transit(
      { '~:id': `~u${job}`, '~:state': 'queued', '~:backend': 'browser', '~:total': 1 },
      HTTP_ACCEPTED,
    ),
  )
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), {
    http: HTTP_ACCEPTED,
    id: job,
    state: 'queued',
    backend: 'browser',
    total: 1,
  })
  assert.equal(fetch.mock.calls.length, 1)
  const [target, init] = fetch.mock.calls[0] ?? []
  assert.equal(target, `${origin}/api/export/jobs`)
  assert.ok(init)
  assert.equal(init.method, 'POST')
  assert.equal(init.mode, 'same-origin')
  assert.equal(init.credentials, 'same-origin')
  assert.equal(init.redirect, 'error')
  assert.equal(init.cache, 'no-store')
  assert.ok(init.signal instanceof AbortSignal)
  assert.deepEqual(Object.fromEntries(new Headers(init.headers)), {
    accept: 'application/transit+json',
    'content-type': 'application/transit+json',
    'x-client': 'dsh-learn-penpot-export/1',
  })
  assert.ok(typeof init.body === 'string')
  assert.deepEqual(JSON.parse(init.body), {
    '~:cmd': '~:export-shapes',
    '~:force-multiple': true,
    '~:is-wasm': false,
    '~:name': 'penpot-boards',
    '~:exports': [
      {
        '~:file-id': '~u11111111-1111-1111-1111-111111111111',
        '~:page-id': '~u44444444-4444-4444-4444-444444444444',
        '~:object-id': '~u55555555-5555-5555-5555-555555555555',
        '~:type': '~:png',
        '~:suffix': '',
        '~:scale': 1,
        '~:name': '55555555-5555-5555-5555-555555555555',
      },
    ],
  })
})

test('preserves ordered objects in a four-item page group', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(transit({ '~:id': `~u${job}`, '~:state': 'queued' }, HTTP_ACCEPTED))
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId, asset, job, team] }), {
    http: HTTP_ACCEPTED,
    id: job,
    state: 'queued',
  })
  const body = fetch.mock.calls[0]?.[1].body
  assert.ok(typeof body === 'string')
  const expected = [
    '55555555-5555-5555-5555-555555555555',
    '77777777-7777-7777-7777-777777777777',
    '66666666-6666-6666-6666-666666666666',
    '22222222-2222-2222-2222-222222222222',
  ]
  assert.deepEqual(
    body.match(/"~:object-id":"~u[0-9-]+"/gu),
    expected.map((id) => `"~:object-id":"~u${id}"`),
  )
})

test.each([
  ['different origin', editor.replace(origin, 'https://other.example.test'), true],
  ['different file', editor.replace(file, team), true],
  ['ambiguous file', `${origin}/?team-id=${team}&file-id=${file}&file-id=${team}#/workspace`, true],
  ['missing file', `${origin}/?team-id=${team}#/workspace`, true],
  ['different route', editor.replace('#/workspace', '#/dashboard'), true],
  ['non-root legacy path', editor.replace(`${origin}/`, `${origin}/workspace`), true],
  ['fragment identity', `${editor}?page-id=${activePage}`, true],
  ['legacy workspace with a query dashboard', editor.replace('?', '?screen=dashboard&'), true],
  ['duplicate legacy team', editor.replace('?', `?team-id=${team}&`), true],
  ['duplicate legacy page', editor.replace('?', `?page-id=${page}&page-id=${page}&`), true],
  ['child frame', editor, false],
])('does not send a request from this editor context: %s', async (_title, href, topFrame) => {
  const { fetch, run } = editorMock(href, topFrame)
  const result = await run({ op: 'submit', page, ids: [objectId] })
  assert.equal(fetch.mock.calls.length, 0)
  assert.deepEqual(result, { error: 'editor-origin-file-guard' })
})

test.each([
  ['different origin', workspace.replace(origin, 'https://other.example.test'), true],
  ['different file', workspace.replace(file, project), true],
  ['child frame', workspace, false],
  ['non-root path', `${origin}/workspace?${workspaceQuery}`, true],
  ['dashboard', workspace.replace('screen=workspace', 'screen=dashboard'), true],
  ['viewer', workspace.replace('screen=workspace', 'screen=viewer'), true],
  ['missing screen', workspace.replace('screen=workspace&', ''), true],
  ['duplicate screen', `${workspace}&screen=workspace`, true],
  ['conflicting screen', `${workspace}&screen=dashboard`, true],
  ['duplicate file', `${workspace}&file-id=${file}`, true],
  ['duplicate team', `${workspace}&team-id=${team}`, true],
  ['duplicate page under an encoded key', `${workspace}&page%2Did=${activePage}`, true],
  ['missing file', workspace.replace(`&file-id=${file}`, ''), true],
  ['missing team', workspace.replace(`&team-id=${team}`, ''), true],
  ['missing page', workspace.replace(`&page-id=${activePage}`, ''), true],
  ['malformed team', workspace.replace(team, 'invalid'), true],
  ['malformed page', workspace.replace(activePage, 'invalid'), true],
  ['unrecognized query key', `${workspace}&route=workspace`, true],
  ['workspace fragment collision', `${workspace}#/workspace`, true],
  ['dashboard fragment', `${workspace}#/dashboard`, true],
  ['bare fragment delimiter', `${workspace}#`, true],
])('does not send a request from this query context: %s', async (_title, href, topFrame) => {
  const { fetch, run } = editorMock(href, topFrame)
  const result = await run({ op: 'submit', page, ids: [objectId] })
  assert.equal(fetch.mock.calls.length, 0)
  assert.deepEqual(result, { error: 'editor-origin-file-guard' })
})

test.each([[[]], [[file, team, project, page, objectId]], [[file, 'invalid']], [file]])(
  'does not submit an invalid group: %j',
  async (ids) => {
    const { fetch, run } = editorMock()
    assert.deepEqual(await run({ op: 'submit', page, ids }), { error: 'request-guard' })
    assert.equal(fetch.mock.calls.length, 0)
  },
)

test('reads the file revision with the query workspace team and Transit epoch', async () => {
  const { fetch, run } = editorMock(workspace)
  fetch.mockResolvedValue(
    transit([
      ['^ ', '~:id', `~u${objectId}`, '~:revn', 80],
      [
        '^ ',
        '~:id',
        `~u${file}`,
        '~:project-id',
        `~u${project}`,
        '~:revn',
        39,
        '~:modified-at',
        '~m1704067200000',
        '~:name',
        'private file name',
      ],
    ]),
  )
  assert.deepEqual(await run({ op: 'revision' }), {
    http: HTTP_OK,
    file,
    project,
    revn: 39,
    modifiedMs: 1704067200000,
  })
  assert.equal(fetch.mock.calls.length, 1)
  const [target, init] = fetch.mock.calls[0] ?? []
  assert.equal(
    target,
    `${origin}/api/main/methods/get-team-recent-files?team-id=22222222-2222-2222-2222-222222222222`,
  )
  assert.ok(init)
  assert.equal(init.method, 'GET')
  assert.equal(init.mode, 'same-origin')
  assert.equal(init.credentials, 'same-origin')
  assert.equal(init.redirect, 'error')
  assert.equal(init.body, undefined)
})

test('reads revision from the follow-up project and accepts a Transit ISO instant', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(
    transit([
      {
        '~:id': `~u${file}`,
        '~:project-id': `~u${project}`,
        '~:revn': 40,
        '~:modified-at': '~t2024-01-01T00:00:00.000Z',
      },
    ]),
  )
  assert.deepEqual(await run({ op: 'revision', project }), {
    http: HTTP_OK,
    file,
    project,
    revn: 40,
    modifiedMs: 1704067200000,
  })
  assert.equal(
    fetch.mock.calls[0]?.[0],
    `${origin}/api/main/methods/get-project-files?project-id=${project}`,
  )
})

test('refuses revision follow-up when the active editor has no valid team', async () => {
  const { fetch, run } = editorMock(`${origin}/?file-id=${file}&team-id=invalid#/workspace`)
  assert.deepEqual(await run({ op: 'revision', project }), { error: 'editor-origin-file-guard' })
  assert.equal(fetch.mock.calls.length, 0)
})

test('returns an accepted submit ID without echoing malformed metadata', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(
    transit({ '~:id': `~u${job}`, '~:state': 'private-state', '~:total': 'private-value' }),
  )
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), { http: HTTP_OK, id: job })
})

test('recovers a unique submit ID without trusting any ambiguous compact job metadata', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(transit(['^ ', '~:id', `~u${job}`, '~:total', 1, '~:total', 2]))
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), { http: HTTP_OK, id: job })
  fetch.mockResolvedValue(transit(['^ ', '~:id', `~u${job}`, '~:id', `~u${objectId}`]))
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), { error: 'transit-map' })
})

test.each([
  [{ '~:id': `~u${objectId}`, '~:revn': 41 }, 'revision-schema'],
  [
    {
      '~:id': `~u${file}`,
      '~:project-id': `~u${project}`,
      '~:revn': 41,
      '~:modified-at': 'private-text',
    },
    'revision-metadata-schema',
  ],
  [['^ ', '~:id'], 'transit-map'],
  [['^ ', '~:id', `~u${objectId}`, '~:id', `~u${file}`], 'transit-map'],
])(
  'rejects malformed or mismatched revision data with a controlled code: %j',
  async (value, error) => {
    const { fetch, run } = editorMock()
    fetch.mockResolvedValue(transit([value]))
    assert.deepEqual(await run({ op: 'revision' }), { error })
  },
)

test('does not pin a revision from multiple rows for the same file', async () => {
  const { fetch, run } = editorMock()
  const row = {
    '~:id': `~u${file}`,
    '~:project-id': `~u${project}`,
    '~:modified-at': '~m1704067200000',
  }
  fetch.mockResolvedValue(
    transit([
      { ...row, '~:revn': 41 },
      { ...row, '~:revn': 42 },
    ]),
  )
  assert.deepEqual(await run({ op: 'revision' }), { error: 'revision-schema' })
})

test.each([[path], [`~r${origin}${path}`], [['~#uri', path]], [{ '~#uri': path }]])(
  'projects only allowed fields and the canonical asset path from an ended poll: %j',
  async (uri) => {
    const { fetch, run } = editorMock()
    fetch.mockResolvedValue(
      transit({
        '~:id': `~u${job}`,
        '~:state': 'ended',
        '~:backend': '~:browser',
        '~:done': 2,
        '~:total': 2,
        '~:resource-uri': uri,
        '~:created-at': 'unneeded',
        '~:error': 'private upstream error',
      }),
    )
    assert.deepEqual(await run({ op: 'poll', id: job }), {
      http: HTTP_OK,
      id: job,
      state: 'ended',
      backend: 'browser',
      done: 2,
      total: 2,
      path,
    })
    assert.equal(fetch.mock.calls[0]?.[0], `${origin}/api/export/jobs/${job}`)
    assert.equal(fetch.mock.calls[0][1].method, 'GET')
  },
)

test('ignores a non-ended job resource, unknown backend, and private error properties', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(
    transit({
      '~:id': `~u${job}`,
      '~:state': 'error',
      '~:backend': 'privatehost.example.test',
      '~:error': { '~:code': 'private-code', '~:type': 'private-type' },
      '~:resource-uri': 'https://other.example.test/',
    }),
  )
  assert.deepEqual(await run({ op: 'poll', id: job }), { http: HTTP_OK, id: job, state: 'error' })
})

test.each([
  { '~:id': `~u${objectId}`, '~:state': 'queued' },
  { '~:id': `~u${job}`, '~:state': 'private-state' },
  { '~:id': `~u${job}`, '~:state': 'running', '~:done': { private: 'do not expose' } },
])('refuses a poll with mismatched identity or malformed state: %j', async (value) => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(transit(value))
  assert.deepEqual(await run({ op: 'poll', id: job }), { error: 'job-schema' })
})

test.each([
  `https://other.example.test${path}`,
  `//other.example.test${path}`,
  `https://user@penpot.example.test${path}`,
  `${path}?secret=1`,
  `${path}#fragment`,
  `${path}\n`,
  `/different/..${path}`,
  `/assets/%62y-id/${asset}`,
  `/assets/by-id/private-file`,
])('refuses an unsafe asset returned from a poll or supplied for download: %j', async (uri) => {
  const { fetch, run } = editorMock()
  assert.deepEqual(await run({ op: 'download', path: uri }), { error: 'asset-guard' })
  assert.equal(fetch.mock.calls.length, 0)
  fetch.mockResolvedValue(
    transit({ '~:id': `~u${job}`, '~:state': 'ended', '~:resource-uri': uri }),
  )
  assert.deepEqual(await run({ op: 'poll', id: job }), { error: 'asset-guard' })
  assert.equal(fetch.mock.calls.length, 1)
})

test('returns only HTTP status when the server refuses a query workspace submit', async () => {
  const { fetch, run } = editorMock(workspace)
  const response = transit(
    { '~:code': 'private-code', '~:message': 'private error' },
    HTTP_UNAUTHORIZED,
  )
  fetch.mockResolvedValue(response)
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), { http: HTTP_UNAUTHORIZED })
  assert.equal(fetch.mock.calls.length, 1)
  assert.equal(response.bodyUsed, false)
})

test('does not retry a query workspace submit rejected by the redirect policy', async () => {
  const { fetch, run } = editorMock(workspace)
  fetch.mockImplementation((_target, init) => {
    assert.equal(init.redirect, 'error')
    return Promise.reject(new TypeError('Redirect refused by fetch'))
  })
  assert.deepEqual(await run({ op: 'submit', page, ids: [objectId] }), { error: 'fetch-TypeError' })
  assert.equal(fetch.mock.calls.length, 1)
  assert.equal(fetch.mock.calls[0]?.[0], `${origin}/api/export/jobs`)
})

test('maps browser transport errors to a controlled code', async () => {
  const { fetch, run } = editorMock()
  fetch.mockRejectedValue(new TypeError('private error'))
  assert.deepEqual(await run({ op: 'poll', id: job }), { error: 'fetch-TypeError' })
})

test('returns binary ZIP bytes as base64 from an absolute same-origin GET', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(
    new Response(Uint8Array.of(0x50, 0x4b, 0x03, 0x04, 0xff), {
      headers: { 'Content-Type': 'application/octet-stream' },
    }),
  )
  assert.deepEqual(await run({ op: 'download', path }), {
    http: HTTP_OK,
    bytes: 5,
    zip: 'UEsDBP8=',
  })
  assert.equal(fetch.mock.calls[0]?.[0], `${origin}${path}`)
  assert.equal(fetch.mock.calls[0][1].method, 'GET')
  assert.equal(fetch.mock.calls[0][1].redirect, 'error')
})

test('rejects a successful HTML response instead of returning it as a ZIP', async () => {
  const { fetch, run } = editorMock()
  fetch.mockResolvedValue(
    new Response('<p>private login page</p>', { headers: { 'Content-Type': 'text/html' } }),
  )
  assert.deepEqual(await run({ op: 'download', path }), { error: 'zip-content-type' })
})

test('cancels the ZIP stream on overflow without exposing bytes', async () => {
  const { fetch, run } = editorMock()
  const cancel = vi.fn<() => void>()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(8 * 1024 * 1024 + 1))
    },
    cancel,
  })
  fetch.mockResolvedValue(new Response(body, { headers: { 'Content-Type': 'application/zip' } }))
  assert.deepEqual(await run({ op: 'download', path }), { error: 'zip-byte-limit' })
  assert.equal(cancel.mock.calls.length, 1)
})
