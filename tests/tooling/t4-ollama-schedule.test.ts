import { expect, test } from 'vitest'

import { type Comparison, schedule, selectConcurrency } from '../qa/t4-ollama/schedule.ts'

const comparison = (wallMs: number, patch: Partial<Comparison> = {}): Comparison => ({
  wallMs,
  completed: 32,
  errors: 0,
  comparable: true,
  resourcesSafe: true,
  p95Ms: 2000,
  ...patch,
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
