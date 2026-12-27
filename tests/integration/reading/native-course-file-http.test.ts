import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { PeerScope } from '@deepseek-ai/dsh-typert-protocol'
import { expect, test, vi } from 'vitest'

import manifest from '../../../packages/learn/package.json' with { type: 'json' }
import * as deletionStatus from '../../../packages/learn/src/host/authoring/storage/course-deletion-status.ts'
import * as Host from '../../../packages/learn/src/host/index.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { courseFileError } from '../../../packages/learn/src/host/storage/course-file-errors.ts'
import * as bytes from '../../../packages/learn/src/host/storage/stream-course-file.ts'
import {
  courseId,
  files,
  initializeProfile,
  publication,
  stepId,
} from '../../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from '../fixtures/native-store.ts'

type Plugin = { apply(ctx: Context): void }
type WebServer = { getOrigin(): string }
type Connection = {
  createPeer(options: { principal: { kind: 'owner' } }): PeerScope
  authentication: {
    register(provider: {
      authenticate(request: {
        readonly headers: Headers | Readonly<Record<string, string | readonly string[] | undefined>>
      }): PeerScope | undefined
    }): () => Promise<void>
  }
}

function nativeEntries() {
  const dir = process.env.DSH_INSTALL_DIR
  if (!dir) return
  try {
    const path = join(dir, 'package.json')
    const release = JSON.parse(readFileSync(path, 'utf8')) as { name?: string; version?: string }
    if (release.name !== '@deepseek-ai/dsh' || release.version !== manifest.engines.dsh) return
    const { resolve } = createRequire(path)
    return {
      web: resolve('@deepseek-ai/dsh-host-webserver'),
      connection: resolve('@deepseek-ai/dsh-client-connection'),
    }
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      if (['ENOENT', 'MODULE_NOT_FOUND'].includes(String(error.code))) return
    }
    throw error
  }
}

const entries = nativeEntries()
const load = async <T>(path: string) => (await import(pathToFileURL(path).href)) as T
const fileId = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><path d="M0 0h1v1z"/></svg>'
const OK = 200
const FORBIDDEN = 403
const NOT_FOUND = 404
const GONE = 410
const UNAVAILABLE = 503

/**
 * Give the file a published use; a matching metadata row alone does not grant browser access.
 * @param facility - The mounted Host's native storage facility for the existing published course.
 * @param home - Temporary profile root used by both its installed file handler and the fixture writer.
 */
async function seedImage(facility: Context['storageDomain'], home: string) {
  const store = facility.get('dsh_learn')
  assert.ok(store)
  const relativePath = `${fileId}.blob`
  await mkdir(files(home), { recursive: true })
  await writeFile(join(files(home), relativePath), svg)
  await store.table('course_files').put(`${courseId}/${fileId}`, {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      fileId,
      relativePath,
      fileName: 'triangle.svg',
      mediaType: 'image/svg+xml',
      role: 'step-media',
      audience: 'browser',
      byteSize: Buffer.byteLength(svg),
      checksum: `sha256:${createHash('sha256').update(svg).digest('hex')}`,
      createdAt: '2026-01-02T03:04:05.000Z',
    },
  })
  const table = store.table('step_contents')
  const key = `${courseId}/${stepId}/1/0`
  const row = table.get(key) as { v: number; owner: string; data: { blocks: object[] } }
  const image = {
    kind: 'image',
    fileId,
    altText: 'Triangle',
    caption: null,
    blockId: 'diagram',
    modelSupplement: false,
    sources: [],
  }
  await table.put(key, { ...row, data: { ...row.data, blocks: [...row.data.blocks, image] } })
}

function expectFileHeaders(response: Response) {
  expect(response.status).toBe(OK)
  expect(response.headers.get('Content-Type')).toBe('image/svg+xml')
  expect(response.headers.get('Content-Length')).toBe(String(Buffer.byteLength(svg)))
  expect(response.headers.get('Content-Range')).toBeNull()
  expect(response.headers.get('Content-Disposition')).toBeNull()
  expect(response.headers.get('ETag')).toBe(`"${fileId}"`)
  expect(response.headers.get('Accept-Ranges')).toBe('bytes')
  expect(response.headers.get('Cache-Control')).toBe('private, no-cache')
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(response.headers.get('Content-Security-Policy')).toBe(
    "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'",
  )
}

// Failure changes Host route composition, published file-use binding or the owned file handler.
test(`serves a published course image to an authenticated owner over native HTTP GET and HEAD${entries ? '' : ' (requires the native DSH 0.3.0-rc.4 installation)'}`, async ({
  skip,
}) => {
  if (!entries) return skip()
  const [web, connection, host] = await Promise.all([
    load<{ default: new (ctx: Context, config: { host: string; port: number }) => WebServer }>(
      entries.web,
    ),
    load<Plugin>(entries.connection),
    import(
      new URL(`../../../packages/learn/${manifest.exports['.'].default}`, import.meta.url).href
    ) as Promise<typeof Host>,
  ])
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-native-http-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      const owner = ctx.plugin(async (scope) => {
        await scope.plugin(web.default, { host: '127.0.0.1', port: 0 })
        await scope.plugin(connection)
        await scope.plugin(host)
      })
      try {
        await owner
        const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
        assert.equal(await readiness.wait(), 'ready')
        const learn = ctx.get('dshLearn') as DshLearnService
        await expect(
          learn.publishCourseContent(publication('Native geometry', 'Triangle', 0)),
        ).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
        await seedImage(facility, home)
        const native = ctx.get('connection') as Connection
        const peer = native.createPeer({ principal: { kind: 'owner' } })
        const credential = randomUUID()
        const release = native.authentication.register({
          authenticate({ headers }) {
            const value =
              headers instanceof Headers ? headers.get('authorization') : headers.authorization
            return value === credential ? peer : undefined
          },
        })
        try {
          const server = ctx.get('webServer') as WebServer
          const url = new URL(`/dsh-learn/files/${courseId}/${fileId}`, server.getOrigin())
          const headers = { Authorization: credential }
          const get = await fetch(url, { headers })
          expectFileHeaders(get)
          expect(Buffer.from(await get.arrayBuffer())).toEqual(Buffer.from(svg))
          const head = await fetch(url, {
            method: 'HEAD',
            headers: { ...headers, Range: 'bytes=0-1' },
          })
          expectFileHeaders(head)
          expect((await head.arrayBuffer()).byteLength).toBe(0)
        } finally {
          await release()
          await peer.dispose()
        }
      } finally {
        await owner.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

// Failure changes the Host's readiness/registration or its file opener binding, not native admission.
test('disposes late and failed bodies with an already admitted substitute and unregisters on unload', async () => {
  type Opened = Awaited<ReturnType<typeof bytes.openCourseFile>>
  type Owner = { readonly principal: { readonly kind: 'owner' }; readonly signal: AbortSignal }
  type Resource = (request: Request, peer?: Owner) => Promise<Response>
  const delayed = Promise.withResolvers<Opened>()
  const opening = Promise.withResolvers<undefined>()
  const dispose = vi.fn(() => Promise.resolve())
  const stream = vi.fn<Opened['stream']>()
  const selected: Opened = {
    byteSize: Buffer.byteLength(svg),
    closed: Promise.resolve(),
    readPrefix: () => Promise.reject(courseFileError(fileId, 'missing')),
    stream,
    dispose,
  }
  using open = vi
    .spyOn(bytes, 'openCourseFile')
    .mockImplementationOnce(() => {
      opening.resolve(undefined)
      return delayed.promise
    })
    .mockResolvedValueOnce(selected)
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-scoped-file-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      const unregister = vi.fn()
      let resource: Resource | undefined
      ctx.provide('webServer', {
        register(route: { resource: Resource }) {
          resource = route.resource
          return unregister
        },
      })
      const mount = ctx.plugin(Host)
      try {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
        assert.equal(await readiness.wait(), 'ready')
        const learn = ctx.get('dshLearn') as DshLearnService
        await learn.publishCourseContent(publication('Native geometry', 'Triangle', 0))
        await seedImage(facility, home)
        assert.ok(resource)
        const url = `http://fixture.test/dsh-learn/files/${courseId}/${fileId}`
        const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal } as const
        expect((await resource(new Request(url))).status).toBe(FORBIDDEN)
        const view = await learn.getStep({ courseId, stepId })
        expect(view.blocks[1]).toMatchObject({
          file: { url: `/dsh-learn/files/${courseId}/${fileId}` },
        })
        const request = new AbortController()
        const pending = resource(new Request(url, { signal: request.signal }), peer)
        await opening.promise
        const reason = new Error('Fixture request ended')
        request.abort(reason)
        delayed.resolve(selected)
        await expect(pending).rejects.toBe(reason)
        expect((await resource(new Request(url), peer)).status).toBe(UNAVAILABLE)
        expect(dispose).toHaveBeenCalledTimes(2)
        expect(stream).not.toHaveBeenCalled()
        const store = facility.get('dsh_learn')
        assert.ok(store)
        const table = store.table('course_files')
        const key = `${courseId}/${fileId}`
        const row = table.get(key) as { v: number; owner: string; data: object }
        await table.put(key, { ...row, data: { ...row.data, role: 'material-original' } })
        expect((await resource(new Request(url), peer)).status).toBe(NOT_FOUND)
        expect(open).toHaveBeenCalledTimes(2)
      } finally {
        await mount.dispose()
      }
      expect(unregister).toHaveBeenCalledOnce()
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test.for(['damaged course pending', 'unconfirmed write'] as const)(
  'the mounted step, source and file share course admission (%s)',
  async (state, { onTestFinished }) => {
    const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-course-admission-')))
    onTestFinished(() => rm(home, { recursive: true, force: true }))
    const dir = join(home, 'profiles', 'test-profile')
    const bind = deletionStatus.bindCourseDeletionStatus
    let status: ReturnType<typeof bind> | undefined
    let showDamagedPending = false
    using bindStatus = vi
      .spyOn(deletionStatus, 'bindCourseDeletionStatus')
      .mockImplementation((cleanup) => {
        status = bind({
          ...cleanup,
          readPending(id) {
            if (!showDamagedPending || id !== courseId) return cleanup.readPending(id)
            return {
              basis: 'damaged',
              courseId,
              callingSessionId: 'fixture-session',
              confirmationId: stepId,
              scope: {
                courseId,
                generation: 8,
                authorityChecksum: `sha256:${'1'.repeat(64)}`,
                inventory: { rows: [], files: [] },
              },
              confirmedAt: '2026-01-02T03:04:05.000Z',
              archiveSessionIds: [],
              lastFailure: null,
            }
          },
        })
        return status
      })
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      type Owner = { readonly principal: { readonly kind: 'owner' }; readonly signal: AbortSignal }
      type Resource = (request: Request, peer: Owner) => Promise<Response>
      let resource: Resource | undefined
      ctx.provide('webServer', {
        register(route: { resource: Resource }) {
          resource = route.resource
          return () => {}
        },
      })
      const mount = ctx.plugin(Host)
      try {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
        assert.equal(await readiness.wait(), 'ready')
        const learn = ctx.get('dshLearn') as DshLearnService
        const store = facility.get('dsh_learn')
        assert.ok(status && store && resource)
        const damaged = state === 'damaged course pending'
        if (damaged) {
          // A confirmed damaged deletion can keep its own authority after the course row is gone.
          await store.table('courses').delete(courseId)
          showDamagedPending = true
        } else {
          await learn.publishCourseContent(publication('Native geometry', 'Triangle', 0))
          await seedImage(facility, home)
          status.noteUnknownDecision(courseId)
        }
        using plan = vi.spyOn(store.table('plan_versions'), 'get')
        using file = vi.spyOn(store.table('course_files'), 'get')
        const code = damaged ? 'dsh-learn/course-deleting' : 'dsh-learn/storage-unavailable'
        const details = damaged ? { courseId, lastFailure: null } : { reason: 'read-failed' }
        await expect(learn.getProgram({ courseId })).rejects.toMatchObject({ code, details })
        await expect(learn.getStep({ courseId, stepId })).rejects.toMatchObject({ code, details })
        const ref = {
          materialId: fileId,
          materialVersion: 1,
          resultNumber: null,
          locator: { kind: 'whole', label: 'Whole source', start: null, end: null },
          fragmentKind: 'verbatim',
        } as const
        await expect(learn.getSource({ courseId, stepId, ref })).rejects.toMatchObject({
          code,
          details,
        })
        const request = new Request(`http://fixture.test/dsh-learn/files/${courseId}/${fileId}`)
        const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal } as const
        const response = await resource(request, peer)
        expect(response.status).toBe(damaged ? GONE : UNAVAILABLE)
        await expect(response.json()).resolves.toMatchObject({ error: { code, details } })
        expect(plan).not.toHaveBeenCalled()
        expect(file).not.toHaveBeenCalled()
        expect(bindStatus).toHaveBeenCalledOnce()
      } finally {
        await mount.dispose()
      }
    })
  },
)
