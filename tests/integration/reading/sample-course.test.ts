import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import * as host from '../../../packages/learn/src/host/index.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { initializeStoreState } from '../../../packages/learn/src/host/storage/store-state.ts'
import { initializeReadingFixture } from '../../fixtures/sample-course/reading-fixture.ts'
import { withNativeStore } from '../fixtures/native-store.ts'

type FixtureRead = Pick<DshLearnService, 'getStep' | 'getSource'>
type Resource = (
  request: Request,
  peer: { principal: { kind: 'owner' }; signal: AbortSignal },
) => Promise<Response>

async function expectReadingCourse(learn: FixtureRead, resource: Resource) {
  const courseId = 'f5b0d12e-bc67-4a81-b800-000000000100'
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
  // Captured product resource with the ordinary owner principal; no connection or HTTP server.
  const reply = await resource(new Request(`http://local.invalid${pdf.url}?download=1`), {
    principal: { kind: 'owner' },
    signal: new AbortController().signal,
  })
  expect(reply.status).toBe(200)
  expect(reply.headers.get('Content-Disposition')).toMatch(/^attachment;/u)
  const bytes = await reply.text()
  expect(bytes).toMatch(/^%PDF-1\.4\n[\s\S]+\n%%EOF\n$/u)
  expect(bytes).toContain('(Start at the library and face north before taking the first turn.) Tj')
  return intro
}

test('one owned native opening exposes the complete synthetic reading course and reuses it without rewriting', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-fixture-')))
  const dir = join(home, 'profiles', 'fixture')
  try {
    await mkdir(join(dir, 'dsh-learn'), { recursive: true })
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      // This adapter mounts SQLite before Host can establish freshness. Prepare only its owned stamp.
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
        const learn = ctx.get('dshLearn') as FixtureRead
        const get = (key: string) => ctx.get(key) as unknown
        const signal = new AbortController().signal
        await expect(initializeReadingFixture(get, home, signal)).rejects.toThrow(
          'does not own the native profile opening',
        )
        await expect(initializeReadingFixture(get, dir, AbortSignal.abort())).rejects.toMatchObject(
          {
            name: 'AbortError',
          },
        )
        await initializeReadingFixture(get, dir, signal)
        const resource = await captured.promise
        const intro = await expectReadingCourse(learn, resource)
        await initializeReadingFixture(get, dir, signal)
        const { courseId, stepId } = intro
        await expect(learn.getStep({ courseId, stepId })).resolves.toStrictEqual(intro)
      } finally {
        await mount.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
