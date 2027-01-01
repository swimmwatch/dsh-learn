import { randomUUID } from 'node:crypto'
import {
  link,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import type {
  BuildPart,
  KnowledgeBase,
} from '../../packages/learn/src/host/materials/model/knowledge-base.ts'
import { parseProcessingResultRecord } from '../../packages/learn/src/host/materials/storage/source-records.ts'
import { parseCourseFileRecord } from '../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { courseId, stepId } from '../fixtures/storage/course-crash-profile.ts'
import { call, mounted, valueOf } from '../integration/fixtures/material-chat.ts'
import { withNativeStore } from '../integration/fixtures/native-store.ts'
import { runCorpusFixture, withCorpusCache } from '../qa/t4-ollama/cache.ts'
import {
  captureLearn,
  expectedCorpusPoints,
  readCachedLearn,
  restoreLearn,
  validateCorpusCapsule,
} from '../qa/t4-ollama/cached-learn.ts'
import { seedReadResult } from '../qa/t4-ollama/corpus.ts'
import { cachedLookupAbsent } from '../qa/t4-ollama/native.ts'
import { rejectSnapshotStartup } from '../qa/t4-ollama/qdrant.ts'

const collection = 'dsh_learn__93e371c6-5518-4d58-bf62-3b3667e2a41f__1'
const snapshot = `/tmp/ru.snapshot:${collection}`
const badTar = `Failed to recover snapshot ${collection}: Service internal error: File IO error: Failed to read tar archive, unable to read next entry: invalid data`

test('only the exact native authenticated collection GET identifies missing cached collection content', () => {
  const path = `/collections/${collection}`
  const body = {
    status: { error: `Not found: Collection \`${collection}\` doesn't exist!` },
    time: 0.001,
  }
  const request = { method: 'GET', path, target: 'store' }
  expect(cachedLookupAbsent(courseId, request, 404, body)).toBe(true)
  expect(cachedLookupAbsent(courseId, { ...request, method: 'POST' }, 404, body)).toBe(false)
  expect(cachedLookupAbsent(courseId, { ...request, path: `${path}/exists` }, 404, body)).toBe(
    false,
  )
  expect(cachedLookupAbsent(courseId, { ...request, authorization: 'wrong' }, 404, body)).toBe(
    false,
  )
  for (const status of [401, 502])
    expect(cachedLookupAbsent(courseId, request, status, body)).toBe(false)
  for (const response of [
    {},
    { status: { error: 'Not Found' } },
    { ...body, status: { error: body.status.error.replace(collection, 'other') } },
  ])
    expect(cachedLookupAbsent(courseId, request, 404, response)).toBe(false)
})

test.each(['missing index', 'missing EN publication'] as const)(
  'rejects a correctly sealed partial capsule before launch: %s',
  async (failure) => {
    const tmp = await realpath(await mkdtemp(join(tmpdir(), 't4-corpus-partial-')))
    const root = join(tmp, 'cache')
    const signal = new AbortController().signal
    const ru = { courseId, materialId: randomUUID(), operationId: randomUUID() }
    const en = { courseId: stepId, materialId: randomUUID(), operationId: randomUUID() }
    const launch = vi.fn(() => Promise.resolve())
    const notes: object[] = []
    try {
      await withCorpusCache(
        root,
        { test: failure },
        signal,
        async (cache) => {
          await cache.capture(async (staging) => {
            const index = join(staging, 'index')
            const learn = join(staging, 'learn')
            await mkdir(index)
            await mkdir(learn)
            await writeFile(join(index, 'ru.snapshot'), 'closed RU')
            if (failure === 'missing EN publication')
              await writeFile(join(index, 'en.snapshot'), 'closed EN')
            await writeFile(
              join(learn, 'published.json'),
              JSON.stringify({
                ru,
                en,
                rows: [
                  {
                    key: courseId,
                    table: 'courses',
                    value: { owner: courseId, v: 1, data: { courseId } },
                  },
                ],
              }),
            )
          })
          await runCorpusFixture(
            cache,
            join(tmp, 'copy'),
            launch,
            (note) => {
              notes.push(note)
              return Promise.resolve()
            },
            signal,
            (copy) =>
              validateCorpusCapsule(copy, { ru: courseId, en: stepId }, { ru: ['ru'], en: ['en'] }),
          )
          expect(launch.mock.calls).toEqual([[]])
          expect(notes).toEqual([
            {
              decision: 'rejected',
              failure:
                failure === 'missing index'
                  ? 'Expected exactly two cached Qdrant snapshots'
                  : 'Missing cached Learn course row',
            },
            { decision: 'build-both' },
          ])
        },
        tmp,
      )
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  },
)

test('one frozen whole fragment can map to two exact native spans, but never to the wrong material or result', () => {
  const address = { courseId, materialId: randomUUID(), operationId: randomUUID() }
  const version = { materialId: address.materialId, materialVersion: 1 }
  const timestamp = '2026-01-02T03:04:05.000Z'
  const base: KnowledgeBase = {
    courseId,
    baseNumber: 1,
    operationId: address.operationId,
    model: {
      location: 'local',
      processorId: 'qwen-embedding',
      modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
    },
    sources: [{ version, resultNumber: 2, fragmentCount: 1, indexedCount: 1 }],
    completedAt: timestamp,
    updatedAt: timestamp,
  }
  const part: BuildPart = {
    ...address,
    version,
    partId: '1',
    locator: { kind: 'unknown', label: 'part', start: null, end: null },
    fragmentRange: { first: 0, last: 0, resultNumber: 2 },
    processingKind: 'search-data',
    processorId: 'qwen-embedding',
    state: 'read',
    unreadReason: null,
    updatedAt: timestamp,
    sends: [],
    repeatConfirmationId: null,
    contentFileId: null,
    imageFileIds: [],
    innerGaps: [],
    cost: null,
  }
  const texts = ['x'.repeat(701)]
  const points = expectedCorpusPoints(address, texts, base, [part])
  expect(points.size).toBe(2)
  expect([...points.values()]).toMatchObject([
    { ...version, resultNumber: 2, position: 0, textStart: 0, textEnd: 700 },
    { ...version, resultNumber: 2, position: 0, textStart: 700, textEnd: 701 },
  ])
  expect(() =>
    expectedCorpusPoints({ ...address, materialId: randomUUID() }, texts, base, [part]),
  ).toThrow('source pin differs')
  expect(() =>
    expectedCorpusPoints(address, texts, base, [
      { ...part, fragmentRange: { ...part.fragmentRange, resultNumber: 1 } },
    ]),
  ).toThrow('read range')
})

test.each(['SQLite ENOSPC', 'seal read EIO', 'temporary native HTTP 502'])(
  'retains the capsule on operational failure: %s',
  async (message) => {
    const failure = Error(message)
    const invalidate = vi.fn(() => Promise.resolve())
    const attempt = vi.fn(() => Promise.reject(failure))
    await expect(
      runCorpusFixture(
        { restore: () => Promise.resolve(true), invalidate },
        '/tmp/private-copy',
        attempt,
        () => Promise.resolve(),
        new AbortController().signal,
      ),
    ).rejects.toBe(failure)
    expect(invalidate).not.toHaveBeenCalled()
    expect(attempt).toHaveBeenCalledOnce()
  },
)

test.each([
  ['damaged archive', [snapshot], badTar, 101, false, true],
  [
    'incompatible archive',
    [snapshot],
    `Failed to recover snapshot ${collection}: Wrong input: Snapshot archive does not contain a collection config`,
    101,
    false,
    true,
  ],
  ['wrong collection', [snapshot], badTar.replace(collection, 'other'), 101, false, false],
  [
    'permission denied',
    [snapshot],
    `Failed to recover snapshot ${collection}: Service internal error: IO Error: Permission denied (os error 13)`,
    101,
    false,
    false,
  ],
  [
    'disk failure',
    [snapshot],
    `Failed to recover snapshot ${collection}: Service internal error: IO Error: No space left on device (os error 28)`,
    101,
    false,
    false,
  ],
  ['fresh startup', [], badTar, 101, false, false],
  ['signal exit', [snapshot], badTar, null, false, false],
  ['external deadline', [snapshot], badTar, 101, true, false],
] as const)(
  'only rebuilds once for a proved cached snapshot failure: %s',
  async (_label, snapshots, stderr, exitCode, abort, rebuild) => {
    const deadline = new AbortController()
    const failure = Error('Owned Qdrant exited during startup')
    const secondFailure = Error('Fresh fixture failed, no further rebuild')
    const expired = new DOMException('Run expired', 'TimeoutError')
    const calls: string[] = []
    const attempt = vi.fn(async (restored?: string) => {
      calls.push(restored ? 'cached' : 'fresh')
      if (!restored) throw secondFailure
      await Promise.resolve()
      calls.push('child closed')
      if (abort) deadline.abort(expired)
      throw rejectSnapshotStartup(failure, { snapshots, exitCode, stderr }, deadline.signal)
    })
    const access = {
      restore: vi.fn(() => Promise.resolve(true)),
      invalidate: vi.fn(() => {
        calls.push('invalidate')
        return Promise.resolve()
      }),
    }
    await expect(
      runCorpusFixture(
        access,
        '/tmp/private-copy',
        attempt,
        () => Promise.resolve(),
        deadline.signal,
      ),
    ).rejects.toBe(abort ? expired : rebuild ? secondFailure : failure)
    expect(calls).toEqual(
      rebuild ? ['cached', 'child closed', 'invalidate', 'fresh'] : ['cached', 'child closed'],
    )
    expect(attempt).toHaveBeenCalledTimes(rebuild ? 2 : 1)
  },
)

test('only reuses the jointly sealed Learn and Qdrant capsule for the identical inputs', async () => {
  const tmp = await realpath(await mkdtemp(join(tmpdir(), 't4-corpus-cache-')))
  const cache = join(tmp, 'cache')
  const signal = new AbortController().signal
  const fingerprint = { corpus: 'independent-inputs', model: 'pinned-layer', options: 'cosine' }
  const build = vi.fn(async (capture: string) => {
    await mkdir(join(capture, 'learn'))
    await mkdir(join(capture, 'index'))
    await writeFile(join(capture, 'learn', 'manifest.json'), 'published rows')
    await writeFile(join(capture, 'index', 'closed'), 'real point evidence')
  })
  const use = (basis: typeof fingerprint, destination: string) =>
    withCorpusCache(
      cache,
      basis,
      signal,
      async (capsule) => {
        if (await capsule.restore(destination)) return 'hit'
        await capsule.capture(build)
        return 'rebuilt'
      },
      tmp,
    )
  try {
    expect(await use(fingerprint, join(tmp, 'first'))).toBe('rebuilt')
    expect(await use(fingerprint, join(tmp, 'copy'))).toBe('hit')
    expect(build).toHaveBeenCalledOnce()
    expect(await readFile(join(tmp, 'copy', 'index', 'closed'), 'utf8')).toBe('real point evidence')
    for (const field of ['corpus', 'model', 'options'] as const)
      expect(await use({ ...fingerprint, [field]: 'changed' }, join(tmp, field))).toBe('rebuilt')
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('a fresh mount reads only restored synthetic material under new native Session authority', async () => {
  const tmp = await realpath(await mkdtemp(join(tmpdir(), 't4-corpus-native-')))
  const archive = join(tmp, 'learn')
  const title = 'Portable synthetic course source'
  const text = 'Unique synthetic reference: copper orbit.'
  const old = new Set<string>()
  try {
    await mounted(async (ctx, ru, en, home, store) => {
      const addresses = []
      for (const [agent, address] of [
        [ru, courseId],
        [en, stepId],
      ] as const) {
        old.add(agent.session.id)
        valueOf(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId: address }))
        const { answer } = valueOf(
          await call(ctx, agent, 'learn_material_write', {
            kind: 'add',
            courseId: address,
            title,
            source: { kind: 'chat-text', text },
            addedBy: 'agent',
            purpose: 'basis',
          }),
        )
        expect(answer).toHaveProperty('materialId')
        const materialId = (answer as { materialId: string }).materialId
        await seedReadResult(store, home, address, materialId, [text])
        addresses.push({ courseId: address, materialId, operationId: randomUUID() })
      }
      const [ruAddress, enAddress] = addresses
      if (!ruAddress || !enAddress) throw Error('Expected two independently prepared courses')
      const unrelated = join(
        home,
        'profiles',
        'test-profile',
        'dsh-learn',
        'course-files',
        courseId,
        'unrelated.tmp',
      )
      await writeFile(unrelated, 'not a deciding blob')
      await captureLearn(home, store, { ru: ruAddress, en: enAddress }, archive)
    })
    const restored = await readCachedLearn(archive)
    await expect(readFile(join(archive, courseId, 'unrelated.tmp'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    await mounted(
      async (ctx, ru, en) => {
        for (const [agent, address] of [
          [ru, restored.ru],
          [en, restored.en],
        ] as const) {
          expect(old.has(agent.session.id)).toBe(false)
          valueOf(
            await call(ctx, agent, 'learn_course_read', {
              view: 'course',
              courseId: address.courseId,
            }),
          )
          const { answer } = valueOf(
            await call(ctx, agent, 'learn_material_read', {
              view: 'list',
              courseId: address.courseId,
            }),
          )
          expect(answer).toMatchObject({
            items: [{ materialId: address.materialId, title }],
            total: 1,
          })
        }
      },
      undefined,
      undefined,
      (home, store) => restoreLearn(home, store, archive),
    )
    const resultKey = `${courseId}/${restored.ru.materialId}/1/1`
    const result = parseProcessingResultRecord(
      resultKey,
      restored.rows.find(({ key, table }) => key === resultKey && table === 'processing_results')
        ?.value.data,
    )
    if (!result?.contentFileId) throw Error('Expected native result 1 content file')
    const fileKey = `${courseId}/${result.contentFileId}`
    const file = parseCourseFileRecord(
      fileKey,
      restored.rows.find(({ key, table }) => key === fileKey && table === 'course_files')?.value
        .data,
    )
    if (!file) throw Error('Missing native selected file row')
    const blob = join(archive, courseId, file.relativePath)
    // Both refusals happen before importing rows or mounting the Host. Keep native SQLite and
    // distinct filesystem destinations without opening two more file-backed profiles.
    await withNativeStore(':memory:', async (facility) => {
      const store = await facility.open(nativeDomain)
      try {
        const alias = join(tmp, 'second-name-for-blob')
        await link(blob, alias)
        await expect(restoreLearn(join(tmp, 'link-refusal'), store, archive)).rejects.toThrow(
          'Invalid cached Learn file identity',
        )
        await unlink(alias)
        const bytes = await readFile(blob)
        bytes[0] = (bytes[0] ?? 0) ^ 1
        await writeFile(blob, bytes)
        await expect(restoreLearn(join(tmp, 'checksum-refusal'), store, archive)).rejects.toThrow(
          'Cached Learn file checksum differs',
        )
      } finally {
        await store.close()
      }
    })
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('interrupted preparation and checksum corruption never restore one side alone', async () => {
  const tmp = await realpath(await mkdtemp(join(tmpdir(), 't4-corpus-corrupt-')))
  const basis = { corpus: 'fixed' }
  const root = join(tmp, 'store')
  const signal = new AbortController().signal
  const use = (run: Parameters<typeof withCorpusCache>[3]) =>
    withCorpusCache(root, basis, signal, run, tmp)
  try {
    await expect(
      use(({ capture }) =>
        capture(async (staging) => {
          await mkdir(join(staging, 'learn'))
          throw Error('interrupted fixture')
        }),
      ),
    ).rejects.toThrow('interrupted fixture')
    await use(async ({ restore, capture, path }) => {
      expect(await restore(join(tmp, 'missing'))).toBe(false)
      await capture(async (staging) => {
        await mkdir(join(staging, 'learn'))
        await mkdir(join(staging, 'index'))
        await writeFile(join(staging, 'learn', 'manifest.json'), 'committed')
        await writeFile(join(staging, 'index', 'closed'), 'sealed points')
      })
      await writeFile(join(path, 'index', 'closed'), 'corrupt')
    })
    await use(async ({ restore }) => {
      const target = join(tmp, 'not-restored')
      expect(await restore(target)).toBe(false)
      await expect(readFile(join(target, 'learn', 'manifest.json'))).rejects.toMatchObject({
        code: 'ENOENT',
      })
    })
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('refuses a linked cache root even under the canonical fresh fixture parent', async () => {
  const tmp = await realpath(await mkdtemp(join(tmpdir(), 't4-corpus-link-')))
  const target = join(tmp, 'target')
  const cache = join(tmp, 'cache')
  const use = vi.fn(() => Promise.resolve())
  try {
    await mkdir(target, { mode: 0o700 })
    await symlink(target, cache, 'junction')
    await expect(
      withCorpusCache(cache, { test: 'linked root' }, new AbortController().signal, use, tmp),
    ).rejects.toMatchObject({ name: 'AssertionError' })
    expect(use).not.toHaveBeenCalled()
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})
