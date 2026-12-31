export type Language = 'ru' | 'en'
type ByLanguage<T> = Record<Language, readonly T[]>
const languages = ['ru', 'en'] as const

/**
 * One serial timeline per native Session. Abort siblings on a fatal error and join before returning.
 * @param level Maximum total active native requests, not per-language concurrency.
 * @param rows The fixed ordered work of the independently authorized Sessions.
 * @param deadline Hard run deadline.
 * @param run One attempt including its awaited cleanup; ordinary row failures are values.
 * @param admit A shared resource guard; false stops admission without cancelling active rows.
 * @returns Per-language ordered results.
 */
export async function schedule<T, R>(
  level: 1 | 2,
  rows: ByLanguage<T>,
  deadline: AbortSignal,
  run: (language: Language, row: T, signal: AbortSignal) => Promise<R>,
  admit: () => boolean = () => true,
) {
  const cancelled = new AbortController()
  const signal = AbortSignal.any([deadline, cancelled.signal])
  const results: Record<Language, R[]> = { ru: [], en: [] }
  const queue = (language: Language) => rows[language].entries()
  const execute = async (language: Language, row: T) => {
    signal.throwIfAborted()
    if (!admit()) return false
    results[language].push(await run(language, row, signal))
    signal.throwIfAborted()
    return true
  }
  if (level === 1) {
    const ru = queue('ru')
    const en = queue('en')
    for (let position = 0; position < Math.max(rows.ru.length, rows.en.length); position++) {
      const nextRu = ru.next()
      if (!nextRu.done && !(await execute('ru', nextRu.value[1]))) break
      const nextEn = en.next()
      if (!nextEn.done && !(await execute('en', nextEn.value[1]))) break
    }
  } else {
    await Promise.all(
      languages.map(async (language) => {
        try {
          for (const [, row] of queue(language)) {
            if (!(await execute(language, row))) break
          }
        } catch (error) {
          cancelled.abort(error)
        }
      }),
    )
  }
  signal.throwIfAborted()
  return results
}

export type Comparison = {
  wallMs: number
  completed: number
  errors: number
  comparable: boolean
  resourcesSafe: boolean
  p95Ms: number
  wrongScope?: boolean
}

/**
 * @param signal The shared benchmark and run deadline.
 * @param ollama The already approved local adapter's upstream connector.
 * @param snapshot A bounded Qdrant process snapshot, never a storage traversal.
 * @returns Joined GPU and Qdrant observations following one timed block.
 */
export async function collectBlockResources<T>(
  signal: AbortSignal,
  ollama: OllamaTransport,
  snapshot: () => T,
) {
  signal.throwIfAborted()
  const gpu = await observeOllama('gpu', ollama, signal)
  signal.throwIfAborted()
  const index = snapshot()
  signal.throwIfAborted()
  return { gpu, index }
}
const limitMs = 11 * 60 * 60 * 1000
const safe = (sample: Comparison) =>
  sample.completed > 0 && sample.errors === 0 && sample.comparable && sample.resourcesSafe
const fasterSafely = (one: Comparison, two: Comparison) =>
  safe(two) &&
  two.completed === one.completed &&
  two.p95Ms <= 2 * one.p95Ms &&
  two.wallMs < 0.95 * one.wallMs

/**
 * @param one Conservative worst timed block at level one.
 * @param two Conservative worst timed block at level two.
 * @param basis Elapsed setup/benchmark, original paired estimate, and fixed scored size.
 * @param basis.elapsedMs Entire run so far.
 * @param basis.pairedProjectionMs Original sequential paired-pilot projection.
 * @param basis.questions All scored questions, not just one language.
 * @returns Fixed score concurrency and both independent admission bounds.
 */
export function selectConcurrency(
  one: Comparison,
  two: Comparison,
  basis: {
    elapsedMs: number
    pairedProjectionMs: number
    questions: number
  },
) {
  const baseline = safe(one)
  // The smaller level wins when it is within five percent of best measured throughput.
  const concurrency: 1 | 2 = baseline && fasterSafely(one, two) ? 2 : 1
  const measured = concurrency === 1 ? one : two
  const projection = basis.elapsedMs + (basis.questions * measured.wallMs) / measured.completed
  const isolated = !one.wrongScope && !two.wrongScope
  const timely = basis.pairedProjectionMs < limitMs && projection < limitMs
  return {
    concurrency,
    projection,
    pairedProjectionMs: basis.pairedProjectionMs,
    admitted: baseline && isolated && timely,
  }
}
import { observeOllama } from './bridge.ts'
import type { OllamaTransport } from './loopback.ts'
