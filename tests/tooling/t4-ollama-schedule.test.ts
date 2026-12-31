import { expect, test, vi } from 'vitest'

import {
  collectBlockResources,
  type Comparison,
  schedule,
  selectConcurrency,
} from '../qa/t4-ollama/schedule.ts'
import { assessWorker } from '../qa/t4-ollama/worker-guard.ts'

test('bounds an implausible Node constraint by physical memory without relaxing either guard', () => {
  const worker = {
    physicalBytes: 25_193_623_552,
    constraintBytes: 18_446_744_073_709_552_000,
    freeBytes: 20_000_000_000,
    cores: 8,
    load1: 0.8,
  }
  expect(assessWorker(worker)).toMatchObject({ totalBytes: 25_193_623_552, safe: true })
  const gib = 1024 ** 3
  const capped = { ...worker, constraintBytes: 16 * gib, freeBytes: 4 * gib }
  expect(assessWorker(capped)).toMatchObject({ totalBytes: 16 * gib, safe: true })
  expect(assessWorker({ ...capped, freeBytes: 3 * gib }).safe).toBe(false)
  expect(assessWorker({ ...capped, constraintBytes: 4 * gib, freeBytes: 2 * gib - 1 }).safe).toBe(
    false,
  )
  expect(assessWorker({ ...worker, load1: 8.1 }).safe).toBe(false)
  for (const constraintBytes of [0, -1, Infinity, NaN]) {
    expect(assessWorker({ ...worker, constraintBytes }).totalBytes).toBe(worker.physicalBytes)
  }
})

test('deadline during residency aborts the HTTP lifetime and prevents the next metric', async () => {
  const deadline = new AbortController()
  const expired = new DOMException('Benchmark deadline expired', 'TimeoutError')
  const reply = Promise.withResolvers<Response>()
  const index = vi.fn(() => ({ qdrantPeakRssKiB: 88 }))
  const residency = vi.fn<Parameters<typeof collectBlockResources>[1]>(() => reply.promise)
  const collect = () => collectBlockResources(deadline.signal, residency, index)

  const pending = collect()
  deadline.abort(expired)
  reply.resolve(
    Response.json({
      models: [
        {
          name: 'qwen3-embedding:4b',
          digest: 'df5bd2e3c74cd8d069d21dc038f1b359fcdc9458fce1c99bd43c9eb1518ff907',
          size: 4000,
          size_vram: 3000,
        },
      ],
    }),
  )
  await expect(pending).rejects.toBe(expired)
  expect(residency.mock.calls[0]?.[1].signal.aborted).toBe(true)
  expect(index).not.toHaveBeenCalled()
  await expect(collect()).rejects.toBe(expired)
  expect(residency).toHaveBeenCalledOnce()
})

const comparison = (wallMs: number, patch: Partial<Comparison> = {}): Comparison => ({
  wallMs,
  completed: 32,
  errors: 0,
  comparable: true,
  resourcesSafe: true,
  p95Ms: 2000,
  ...patch,
})

test('a resource breach stops new admissions but joins both ordered in-flight outcomes', async () => {
  const entered = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<undefined>()
  const started: string[] = []
  let allowed = true
  const pending = schedule(
    2,
    { ru: [1, 2], en: [1, 2] },
    new AbortController().signal,
    async (lang, id, signal) => {
      started.push(`${lang}${String(id)}`)
      if (started.length === 2) entered.resolve(undefined)
      await release.promise
      expect(signal.aborted).toBe(false)
      return id
    },
    () => allowed,
  )
  await entered.promise
  allowed = false
  release.resolve(undefined)
  await expect(pending).resolves.toEqual({ ru: [1], en: [1] })
  expect(started).toEqual(['ru1', 'en1'])
})

test('a breached serial admission launches no scored question', async () => {
  const run = vi.fn(() => Promise.resolve(0))
  await expect(
    schedule(1, { ru: [1], en: [1] }, new AbortController().signal, run, () => false),
  ).resolves.toEqual({ ru: [], en: [] })
  expect(run).not.toHaveBeenCalled()
})

test('chooses the smallest safe level near the measured best and requires both time gates', () => {
  const choose = (one: Comparison, two: Comparison, elapsed = 900_000, pilot = 36_000_000) =>
    selectConcurrency(one, two, { elapsedMs: elapsed, pairedProjectionMs: pilot, questions: 2380 })
  expect(choose(comparison(160_000), comparison(156_000))).toMatchObject({
    concurrency: 1,
    admitted: true,
  })
  expect(choose(comparison(160_000), comparison(119_000))).toMatchObject({
    concurrency: 2,
    admitted: true,
  })
  for (const patch of [
    { comparable: false },
    { resourcesSafe: false },
    { errors: 1 },
    { p95Ms: 4001 },
  ]) {
    expect(choose(comparison(160_000), comparison(119_000, patch)).concurrency).toBe(1)
  }
  expect(choose(comparison(160_000), comparison(119_000), 900_000, 39_600_000).admitted).toBe(false)
  expect(choose(comparison(600_000), comparison(552_000), 900_000).admitted).toBe(false)
  expect(choose(comparison(160_000), comparison(119_000, { wrongScope: true })).admitted).toBe(
    false,
  )
})

test.each([1, 2] as const)(
  'runs exactly once and preserves per-language order at level %i',
  async (level) => {
    const signal = new AbortController().signal
    const observed: string[] = []
    const active = new Set<string>()
    let peak = 0
    const options = { ru: [1, 2], en: [1, 2] }
    const outcomes = await schedule(level, options, signal, async (language, id) => {
      expect(active.has(language)).toBe(false)
      active.add(language)
      peak = Math.max(peak, active.size)
      observed.push(`${language}${String(id)}`)
      await Promise.resolve()
      active.delete(language)
      return id
    })
    expect(outcomes).toEqual({ ru: [1, 2], en: [1, 2] })
    expect(observed).toEqual(['ru1', 'en1', 'ru2', 'en2'])
    expect(peak).toBe(level)
  },
)

test.each(['sibling failure', 'external deadline'] as const)(
  'joins in-flight cleanup after %s without admitting a second row',
  async (cause) => {
    const entered = Promise.withResolvers<undefined>()
    const cleanup = Promise.withResolvers<undefined>()
    const aborted = Promise.withResolvers<undefined>()
    const deadline = new AbortController()
    const failure = Error('required endpoint lost')
    const attempted: string[] = []
    const pending = schedule(
      2,
      { ru: [1, 2], en: [1, 2] },
      deadline.signal,
      async (lang, id, signal) => {
        attempted.push(`${lang}${String(id)}`)
        if (lang === 'ru') {
          await entered.promise
          if (cause === 'sibling failure') throw failure
          await aborted.promise
          signal.throwIfAborted()
          return
        }
        signal.addEventListener(
          'abort',
          () => {
            aborted.resolve(undefined)
          },
          { once: true },
        )
        entered.resolve(undefined)
        await aborted.promise
        await cleanup.promise
      },
    )
    let joined = false
    const caught = pending.catch((error: unknown) => {
      joined = true
      return error
    })
    await entered.promise
    if (cause === 'external deadline') deadline.abort(failure)
    await aborted.promise
    expect(joined).toBe(false)
    cleanup.resolve(undefined)
    expect(await caught).toBe(failure)
    expect(attempted).toEqual(['ru1', 'en1'])
  },
)
