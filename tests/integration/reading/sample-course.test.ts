import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import * as host from '../../../packages/learn/src/host/index.ts'
import { parseCourseFileRecord } from '../../../packages/learn/src/host/reading/storage/course-file-record.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { ROOT_NAME } from '../../../packages/learn/src/host/storage/course-file-names.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { STORE_OPEN } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import { envelopeSchema } from '../../../packages/learn/src/host/storage/record-envelope.ts'
import { initializeStoreState } from '../../../packages/learn/src/host/storage/store-state.ts'
import { initializeReadingFixture } from '../../fixtures/sample-course/reading-fixture.ts'
import { type Context, withNativeStore } from '../fixtures/native-store.ts'

type FixtureRead = Pick<DshLearnService, 'getStep' | 'getSource'>
type Resource = (
  request: Request,
  peer: { principal: { kind: 'owner' }; signal: AbortSignal },
) => Promise<Response>
const OK = 200
const courseId = 'f5b0d12e-bc67-4a81-b800-000000000100'

/**
 * Follow the historical pin from a published block to the served PDF; invoke the registered
 * resource with the ordinary owner principal without running an HTTP server.
 * @param learn - Published reads from the mounted fixture.
 * @param resource - Registered file resource from that same mount.
 * @returns The first published step for further fixture assertions.
 */
async function expectReadingCourse(learn: FixtureRead, resource: Resource) {
  const [first, second, anotherLesson, final] = [
    'f5b0d12e-bc67-4a81-b800-000000000107',
    'f5b0d12e-bc67-4a81-b800-000000000108',
    'f5b0d12e-bc67-4a81-b800-000000000109',
    'f5b0d12e-bc67-4a81-b800-000000000110',
  ] as const
  const step = (stepId: string) => learn.getStep({ courseId, stepId })
  const intro = await step(first)
  expect(intro.next).toEqual({ kind: 'step', stepId: second, skippedModuleTitles: [] })
  expect(intro.lesson?.title).toBe('Чтение схемы')
  const [text, saved, omitted, supplement] = intro.blocks
  assert(text?.kind === 'text')
  expect(text.markdown).toContain('## Start here: Север и масштаб')
  expect(text.markdown).toContain('```js\nconst scale = 100')
  expect(text.markdown).toContain('```\nLibrary → bridge → park')
  expect(saved).toMatchObject({
    kind: 'image',
    file: { fileName: 'route.svg' },
    caption: 'От библиотеки к парку',
  })
  expect(omitted).toMatchObject({
    kind: 'image',
    file: null,
    altText: 'Недоступная схема квартала',
  })
  expect(supplement).toMatchObject({ kind: 'text', modelSupplement: true })
  const long = await step(second)
  expect(long.next).toEqual({ kind: 'step', stepId: anotherLesson, skippedModuleTitles: [] })
  const full = long.blocks[0]
  assert(full?.kind === 'text')
  expect(Array.from(full.markdown).length).toBeGreaterThan(2000)
  expect(full.markdown).toMatch(
    /\*\*Финиш проверки:\*\* назовите один ориентир после последнего поворота\.$/u,
  )
  expect((await step(anotherLesson)).next).toEqual({
    kind: 'step',
    stepId: final,
    skippedModuleTitles: ['Условные обозначения'],
  })
  expect((await step(final)).next).toEqual({ kind: 'program' })

  const sources = await Promise.all(
    text.sources.map(({ ref }) => learn.getSource({ courseId, stepId: first, ref })),
  )
  expect(sources.map(({ availability }) => availability)).toEqual([
    'copy',
    'original-only',
    'unavailable',
  ])
  const [pinned, original, erased] = sources
  expect(pinned).toMatchObject({
    ref: { materialVersion: 1, resultNumber: 1, locator: { kind: 'page', start: 1, end: 1 } },
    olderVersion: true,
    excerpt: 'Start at the library and face north before taking the first turn.',
  })
  expect(original).toMatchObject({
    originalUrl: 'https://course-fixture.invalid/landmarks',
    files: [],
  })
  expect(erased).toMatchObject({ originalUrl: null, excerpt: null, files: [] })
  const pdf = pinned?.files[0]
  assert(pdf)
  expect(pdf).toMatchObject({ fileName: 'field-notes.pdf', downloadable: true })
  const reply = await resource(new Request(`http://local.invalid${pdf.url}?download=1`), {
    principal: { kind: 'owner' },
    signal: new AbortController().signal,
  })
  expect(reply.status).toBe(OK)
  expect(reply.headers.get('Content-Disposition')).toMatch(/^attachment;/u)
  const bytes = await reply.text()
  expect(bytes).toMatch(/^%PDF-1\.4\n[\s\S]+\n%%EOF\n$/u)
  expect(bytes).toContain('(Start at the library and face north before taking the first turn.) Tj')
  return intro
}

type FixtureOpening = {
  context: Context
  dir: string
  home: string
  get: (key: string) => unknown
  learn: FixtureRead
  resource: Promise<Resource>
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>
}

/**
 * The native adapter opens SQLite before Host can establish freshness, so prepare only its
 * owned stamp. Capture the registered resource without listening and dispose before home cleanup.
 * @param exercise - Assertions against one opening's native reads, rows and file resource.
 */
async function withReadingFixture(exercise: (opening: FixtureOpening) => Promise<void>) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-fixture-')))
  const dir = join(home, 'profiles', 'fixture')
  try {
    await mkdir(join(dir, 'dsh-learn'), { recursive: true })
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      const opening = await facility.open(nativeDomain)
      try {
        const stamp = { pluginVersion: '1.0.0', updatedAt: '2026-01-03T00:00:00.000Z' }
        await initializeStoreState(opening.table('store_state'), stamp, true)
      } finally {
        await opening.close()
      }
      ctx.provide('profileContext', { home, name: 'fixture', dir })
      const captured = Promise.withResolvers<Resource>()
      ctx.provide('webServer', {
        register: ({ resource }: { resource: Resource }) => {
          captured.resolve(resource)
          return () => {}
        },
      })
      const mount = ctx.plugin(host)
      try {
        await mount
        const store = await vi.waitFor(() => {
          const opened = facility.get(nativeDomain.name)
          assert(opened)
          return opened
        })
        await exercise({
          context: ctx,
          dir,
          home,
          get: (key) => ctx.get(key) as unknown,
          learn: ctx.get('dshLearn') as FixtureRead,
          resource: captured.promise,
          store,
        })
      } finally {
        await mount.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

test('one owned native opening exposes the complete synthetic reading course and reuses it without rewriting', async () => {
  await withReadingFixture(async ({ dir, home, get, learn, resource }) => {
    const signal = new AbortController().signal
    await expect(initializeReadingFixture(get, home, signal)).rejects.toThrow(
      'does not own the native profile opening',
    )
    await expect(initializeReadingFixture(get, dir, AbortSignal.abort())).rejects.toMatchObject({
      name: 'AbortError',
    })
    await initializeReadingFixture(get, dir, signal)
    const intro = await expectReadingCourse(learn, await resource)
    await initializeReadingFixture(get, dir, signal)
    await expect(learn.getStep({ courseId, stepId: intro.stepId })).resolves.toStrictEqual(intro)
  })
})

// Failure changes reading-fixture.ts's ownership check; the occupied rows must be preserved.
test.each([
  ['last_places', courseId],
  ['diagnostics', courseId],
  ['set_aside_records', 'f5b0d12e-bc67-4a81-b800-000000000999'],
] as const)('rejects a synthetic course identity already occupied in %s', async (table, key) => {
  await withReadingFixture(async ({ dir, get, store }) => {
    const occupied = { v: 99, owner: courseId, data: { marker: 'Keep this row' } }
    await store.table(table).put(key, occupied)
    const attempt = initializeReadingFixture(get, dir, new AbortController().signal)
    await expect(attempt).rejects.toThrow('already has unconfirmed records')
    expect(store.table(table).get(key)).toStrictEqual(occupied)
    expect(store.table('courses').get(courseId)).toBeUndefined()
    expect([...store.table('course_files').keys()]).toEqual([])
  })
})

// Failure changes reading-fixture.ts's repeat readback, not the product readers.
test('repeat rejects changed dependent records and same-size changed bytes without repair', async () => {
  await withReadingFixture(async ({ dir, get, store }) => {
    const seed = () => initializeReadingFixture(get, dir, new AbortController().signal)
    await seed()
    const authority = store.table('courses').get(courseId)
    const changes = store.table('course_changes')
    const changeKey = `${courseId}/1`
    const originalChange = changes.get(changeKey)
    const changed = { v: 1, owner: courseId, data: { marker: 'Keep changed row' } }
    await changes.put(changeKey, changed)
    await expect(seed()).rejects.toThrow('Reading fixture course_changes differs')
    expect(changes.get(changeKey)).toStrictEqual(changed)
    assert(originalChange)
    await changes.put(changeKey, originalChange)

    const files = store.table('course_files')
    const pdf = [...files.entries()]
      .map(([key, raw]) => {
        const { data } = envelopeSchema.parse(raw)
        return parseCourseFileRecord(key, data)
      })
      .find((file) => file?.fileName === 'field-notes.pdf')
    assert(pdf)
    const path = join(dir, 'dsh-learn', ROOT_NAME, courseId, pdf.relativePath)
    const bytes = await readFile(path)
    bytes[0] = 0
    await writeFile(path, bytes)
    await expect(seed()).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', entity: 'file', reason: 'altered' },
    })
    expect(await readFile(path)).toStrictEqual(bytes)
    expect(store.table('courses').get(courseId)).toStrictEqual(authority)
    expect([...files.keys()]).toHaveLength(4)
  })
})

// Failure changes reading-fixture.ts's post-dispatch fence, not native acknowledgement.
test('loss of the ready binding during final dispatch prevents reporting fixture readiness', async () => {
  await withReadingFixture(async ({ context, dir, get, store }) => {
    let withdrawn = false
    const unsubscribe = context.on('domain/changed', ({ table, key }) => {
      if (table === 'courses' && key === courseId) withdrawn = true
    })
    const lookup = (key: string) => (withdrawn && key === STORE_OPEN ? undefined : get(key))
    try {
      const attempt = initializeReadingFixture(lookup, dir, new AbortController().signal)
      await expect(attempt).rejects.toThrow('lost the native profile opening')
      // The final put already committed; do not roll it back or re-seed.
      expect(store.table('courses').get(courseId)).toMatchObject({ owner: courseId })
    } finally {
      unsubscribe()
    }
  })
})
