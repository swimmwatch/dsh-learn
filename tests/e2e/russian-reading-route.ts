import { expect, type Page, type Request, type Route } from '@playwright/test'

import { RUSSIAN_READING_SAMPLE } from '../../scripts/stand/layout.ts'
import { russianReadingVisualByCourseId } from '../fixtures/sample-course/russian-reading-visual.ts'

const origin = 'http://127.0.0.1:43182'
const refusal = {
  ok: false,
  error: {
    code: 'dsh-learn/storage-unavailable',
    message: 'Stored data cannot be read',
    details: { reason: 'read-failed' },
  },
}

/**
 * @param value - Untrusted value from a native Learn unary.
 * @param key - The contract field being observed.
 * @returns The field without assigning a shape to the rest of the response.
 */
export function responseField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined
}

function exact(value: unknown, fields: Record<string, unknown>) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(fields)
  if (Object.keys(value).length !== keys.length) return false
  return keys.every((key) => responseField(value, key) === fields[key])
}

/**
 * Read only the documented unary address. Never return credentials, other headers or the URL.
 * @param request - A request observed by the current Playwright page.
 * @param operation - An allowlisted Learn unary.
 * @returns The request address and private response correlation field, when valid.
 */
export function unaryAddress(request: Request, operation: 'getStep' | 'listCourses') {
  if (request.method() !== 'POST' || request.url() !== `${origin}/api/dsh-learn/${operation}`)
    return undefined
  let body: unknown
  try {
    body = request.postDataJSON()
  } catch {
    return undefined
  }
  if (responseField(body, 'type') !== 'client-request') return undefined
  if (responseField(body, 'method') !== `dsh-learn/${operation}`) return undefined
  const rpcId = responseField(body, 'rpcId')
  if (typeof rpcId !== 'string' || rpcId.length === 0) return undefined
  const payload = responseField(body, 'payload')
  const args = responseField(payload, 'args')
  return { rpcId, input: responseField(args, 'request') }
}

/**
 * The callers have already proved ownership of the listener and obtained a genuine fixture read.
 * Revalidate the authenticated page at install and before forwarding or changing a matched reply.
 * @param page - The single signed-in disposable page.
 * @param operation - The only pathname registered for this handler.
 * @param handle - Return false to leave an unselected address to normal routing.
 * @returns Cleanup for this exact registration, never another handler or page.
 */
async function routeRead(
  page: Page,
  operation: 'getStep' | 'listCourses',
  handle: (route: Route, rpcId: string, input: unknown) => Promise<boolean>,
) {
  function ownsPage() {
    const url = new URL(page.url())
    return url.origin === origin && !url.search && !url.hash
  }
  if (process.env.DSH_LEARN_STEP6_CONTINUE_READING !== RUSSIAN_READING_SAMPLE || !ownsPage())
    throw new Error('Russian reading routing requires the authenticated disposable fixture page')
  const endpoint = `${origin}/api/dsh-learn/${operation}`
  const handler = async (route: Route) => {
    try {
      const request = route.request()
      const address = ownsPage() ? unaryAddress(request, operation) : undefined
      if (address && request.frame() === page.mainFrame()) {
        if (await handle(route, address.rpcId, address.input)) return
      }
      await route.fallback()
    } catch {
      throw new Error('The scoped Russian reading route could not handle the native request')
    }
  }
  await page.route(endpoint, handler)
  return () => page.unroute(endpoint, handler)
}

/**
 * Fail closed on a redirect, a transport error or a reply without native request correlation.
 * @param route - The original matched read, never a new endpoint or custom request.
 * @param rpcId - Correlation field from that request.
 * @returns Genuine acknowledged response and its value, kept in memory only.
 */
async function acknowledgedRead(route: Route, rpcId: string) {
  const response = await route.fetch({ maxRedirects: 0, timeout: 5000 })
  try {
    if (!response.ok()) throw new Error('The matched read did not return HTTP success')
    const body: unknown = await response.json()
    const result = responseField(body, 'result')
    if (responseField(body, 'type') !== 'server-response' || responseField(body, 'rpcId') !== rpcId)
      throw new Error('The matched read did not return a correlated response')
    if (responseField(result, 'ok') !== true)
      throw new Error('The matched read was not acknowledged')
    return { response, value: responseField(result, 'value') }
  } catch (error) {
    await response.dispose()
    throw error
  }
}

/**
 * Hold one exact Next reply. A later action can arm a single native-shaped refusal of the same
 * address; every other request, including Retry, is untouched.
 * @param page - Owned authenticated page, after the ordinary Russian course read.
 * @param address - Fixture course and step selected by Next.
 * @param address.courseId - The seeded Russian course.
 * @param address.stepId - The exact next step in that course.
 * @returns State gates and exact cleanup for this one experiment.
 */
export async function controlNextRead(page: Page, address: { courseId: string; stepId: string }) {
  const gate = Promise.withResolvers<undefined>()
  const state = { held: 0, refused: 0, released: 0, carrierCancelled: false }
  let armRefusal = false
  let delivery: Promise<void> | undefined
  const unroute = await routeRead(page, 'getStep', async (route, rpcId, input) => {
    if (!exact(input, address)) return false
    if (armRefusal && state.refused === 0) {
      state.refused++
      await route.fulfill({ json: { type: 'server-response', rpcId, result: refusal } })
      return true
    }
    if (delivery !== undefined) return false
    delivery = (async () => {
      const { response, value } = await acknowledgedRead(route, rpcId)
      try {
        if (responseField(value, 'stepId') !== address.stepId)
          throw new Error('Held read returned another step')
        state.held++
        await gate.promise
        await route.fulfill({ response })
        state.released++
        state.carrierCancelled = route.request().failure() !== null
      } finally {
        await response.dispose()
      }
    })().catch(() => {
      throw new Error('Could not hold and release the acknowledged Next reply')
    })
    await delivery
    return true
  })
  return {
    state,
    async release() {
      gate.resolve(undefined)
      await delivery
    },
    refuseNext: () => {
      armRefusal = true
    },
    async close() {
      gate.resolve(undefined)
      try {
        await unroute()
      } finally {
        await delivery
      }
    },
  }
}

type Row = Record<string, unknown> & { courseId: string }

/**
 * @param value - Unchanged native list value, from the ordinary browser reads.
 * @returns The genuine rows with their course identity checked.
 */
export function nativeRows(value: unknown) {
  const items = responseField(value, 'items')
  if (!Array.isArray(items)) throw new Error('Expected native course rows')
  const rows = items.filter(
    (row: unknown): row is Row => typeof responseField(row, 'courseId') === 'string',
  )
  if (rows.length !== items.length) throw new Error('A native list row has no course identity')
  return rows
}

/**
 * Preserve real content and identities, adding only facts owned by the shared visual map.
 * @param rows - Previously acknowledged fixture library rows.
 * @param recent - Select the recent cards rather than the Completed list.
 * @returns Scoped presentation rows, never stored results.
 */
function visualRows(rows: readonly Row[], recent: boolean) {
  return rows.flatMap((row) => {
    const facts = russianReadingVisualByCourseId.get(row.courseId)
    if (!facts || (recent ? facts.lastActivityAt === null : facts.section !== 'completed'))
      return []
    const metrics = responseField(row, 'metrics')
    if (typeof metrics !== 'object' || metrics === null)
      throw new Error('Native row has no metrics')
    return [
      {
        ...row,
        section: facts.section,
        lastActivityAt: facts.lastActivityAt,
        currentLesson: facts.currentLesson,
        metrics: {
          ...metrics,
          progressPercent: facts.progressPercent,
          score: facts.score,
          maxScore: facts.maxScore,
        },
      },
    ]
  })
}

/**
 * The request has no course IDs. Only the exact native empty Completed and recent queries may
 * receive rows, and only from this run's previously witnessed Russian fixture identities.
 * @param page - The same authenticated page that observed the unmodified rows.
 * @param rows - Real rows from the normal All Courses pages, in native order.
 * @returns Cleanup and separate projection receipts, with no native progress claim.
 */
export async function projectRussianLibrary(page: Page, rows: readonly Row[]) {
  const projected = { recent: 0, completed: 0 }
  const close = await routeRead(page, 'listCourses', async (route, rpcId, input) => {
    const recent = exact(input, {
      section: 'in-progress',
      hasActivity: true,
      sort: '-lastActivityAt',
      limit: 2,
    })
    if (!recent && !exact(input, { section: 'completed', offset: 0 })) return false
    const { response, value } = await acknowledgedRead(route, rpcId)
    try {
      if (typeof value !== 'object' || value === null)
        throw new Error('Expected a native list value')
      expect(nativeRows(value)).toHaveLength(0)
      expect(responseField(value, 'total')).toBe(0)
      const items = visualRows(rows, recent)
      expect(items).toHaveLength(2)
      await route.fulfill({
        // The replacement body has a different length; do not copy the original body's headers.
        status: response.status(),
        json: {
          type: 'server-response',
          rpcId,
          result: {
            ok: true,
            value: {
              ...value,
              items,
              total: items.length,
            },
          },
        },
      })
      projected[recent ? 'recent' : 'completed']++
    } finally {
      await response.dispose()
    }
    return true
  })
  return { close, projected }
}
