import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { courseId, stepId } from '../fixtures/storage/course-crash-profile.ts'
import { call, mounted, valueOf } from '../integration/fixtures/material-chat.ts'
import { withCorpusCache } from '../qa/t4-ollama/cache.ts'
import { captureLearn, readCachedLearn, restoreLearn } from '../qa/t4-ollama/cached-learn.ts'
import { seedReadResult } from '../qa/t4-ollama/corpus.ts'

test('only reuses the jointly sealed Learn and Qdrant capsule for the identical inputs', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 't4-corpus-cache-'))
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
    withCorpusCache(cache, basis, signal, async (capsule) => {
      if (await capsule.restore(destination)) return 'hit'
      await capsule.capture(build)
      return 'rebuilt'
    })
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
  const tmp = await mkdtemp(join(tmpdir(), 't4-corpus-native-'))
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
      await captureLearn(home, store, { ru: ruAddress, en: enAddress }, archive)
    })
    const restored = await readCachedLearn(archive)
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
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('interrupted preparation and checksum corruption never restore one side alone', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 't4-corpus-corrupt-'))
  const basis = { corpus: 'fixed' }
  const root = join(tmp, 'store')
  const signal = new AbortController().signal
  const use = (run: Parameters<typeof withCorpusCache>[3]) =>
    withCorpusCache(root, basis, signal, run)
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
