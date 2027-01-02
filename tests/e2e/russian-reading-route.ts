import { expect, type Page, type Request, type Response, type Route } from '@playwright/test'

import {
  browserErrorDetail,
  RUSSIAN_DESIGN_BATCH,
  RUSSIAN_READING_PORT,
  russianReadingPort,
} from '../../scripts/stand/browser-safety.ts'
import { RUSSIAN_READING_SAMPLE, SOURCE_REREAD_SAMPLE } from '../../scripts/stand/layout.ts'
import {
  pythonTitle,
  readingCourseKeys,
  readingCourseSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { russianReadingVisualByCourseId } from '../fixtures/sample-course/russian-reading-visual.ts'

export const RUSSIAN_COMPLETED_BADGE = 'russian-completed-badge'
export const NATIVE_CHOICE_LOSS_WITNESS = 'dsl21-native-choice-loss'
type DesignRead = 'listCourses' | 'getCourse' | 'getProgram' | 'getStep'
export type NativeReadingWrite = 'saveDraft' | 'saveLastPlace' | 'savePanelPreferences'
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

/**
 * @param value - Untrusted unary address.
 * @param fields - Exact fields required for the selected design read.
 * @returns Whether there are no missing, different, or additional fields.
 */
function exact(value: unknown, fields: Record<string, unknown>) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(fields)
  if (Object.keys(value).length !== keys.length) return false
  return keys.every((key) => responseField(value, key) === fields[key])
}

export { exact as exactRussianReadAddress }

export const retainedLearnReads: ReadonlySet<string> = new Set([
  'listCourses',
  'getCourse',
  'getProgram',
  'getStep',
  'getSource',
  'watchChanges',
  'getResumeTarget',
  'getPanelPreferences',
])

const retainedOrigin = 'http://127.0.0.1:43180'
const learnPrefix = '/api/dsh-learn/'
const nativeCreate = '/api/session/create'
const nativeInitialize = '/api/workspace/initializeDefault'

/**
 * @param url - Browser context URL.
 * @returns Whether this is an audited path on the owned stand.
 */
export function retainedTraffic(url: URL) {
  return (
    url.origin === retainedOrigin &&
    (url.pathname === nativeCreate ||
      url.pathname === nativeInitialize ||
      url.pathname.startsWith(learnPrefix))
  )
}

/**
 * Classify exact native HTTP reads; other browser traffic is not part of this scoped guard.
 * @param url - Request URL, kept private.
 * @param method - Browser request method.
 * @param redirected - Whether the request came from a redirect.
 * @returns Whether this is an exact documented read/watch operation on the retained stand.
 */
function retainedReadTraffic(url: URL, method: string, redirected: boolean) {
  const operation = url.pathname.slice(learnPrefix.length)
  return (
    retainedTraffic(url) &&
    url.pathname.startsWith(learnPrefix) &&
    method === 'POST' &&
    !redirected &&
    retainedLearnReads.has(operation) &&
    url.href === `${retainedOrigin}${learnPrefix}${operation}`
  )
}

/**
 * @param url - An audited request URL.
 * @param method - Browser request method.
 * @param redirected - Whether the request came from a redirect.
 * @param consumeWrite - Only supplied after native fixture proof; matches and consumes the exact pending action.
 * @returns Whether the audited request may reach the Host.
 */
export function admitRetainedTraffic(
  url: URL,
  method: string,
  redirected: boolean,
  consumeWrite?: () => boolean,
) {
  if (retainedReadTraffic(url, method, redirected)) return true
  if (!retainedTraffic(url) || method !== 'POST' || redirected) return false
  const { pathname } = url
  const permitted =
    pathname === `${learnPrefix}saveLastPlace` || pathname === `${learnPrefix}savePanelPreferences`
  return permitted && url.href === `${retainedOrigin}${pathname}` && consumeWrite?.() === true
}

/**
 * End the write scope before draining slower siblings after a native action fails or times out.
 * @param result - The fail-fast result of this action's observed requests and UI action.
 * @param pending - The same started observers, drained before any product recovery begins.
 * @param verify - Check that every armed write was consumed on apparent success.
 * @param revoke - Revoke synchronously; a failed action seals all further write admission.
 * @returns The verified action result.
 */
export async function finishRetainedAction<T>(
  result: Promise<T>,
  pending: readonly Promise<unknown>[],
  verify: () => void,
  revoke: (failed: boolean) => void,
): Promise<T> {
  let failed = true
  try {
    const confirmed = await result
    verify()
    failed = false
    return confirmed
  } finally {
    revoke(failed)
    if (failed) await Promise.allSettled(pending)
  }
}

/**
 * @param path - Parsed request pathname, kept in memory only.
 * @returns A fixed category for unexpected operations, never the input pathname.
 */
export function retainedUnexpectedCategory(path: string) {
  switch (path) {
    case nativeCreate:
      return 'native-session-create'
    case nativeInitialize:
      return 'native-workspace-initialize'
    case '/api/dsh-learn/saveLastPlace':
      return 'unplanned-place'
    case '/api/dsh-learn/savePanelPreferences':
      return 'unplanned-preference'
    case '/api/dsh-learn/saveDraft':
      return 'unplanned-draft'
    default:
      return 'other-learn-operation'
  }
}

type UnaryRequest = Pick<Request, 'method' | 'url'> & {
  redirectedFrom(): object | null
  postDataJSON(): unknown
}

/**
 * Read only the documented unary address. Never return credentials, other headers or the URL.
 * @param request - A request observed by the current Playwright page.
 * @param operation - An allowlisted Learn unary.
 * @param port - Reserved owned port already proved by the calling test, if not the existing Russian selection.
 * @returns The request address and private response correlation field, when valid.
 */
export function unaryAddress(
  request: UnaryRequest,
  operation:
    | DesignRead
    | 'getSource'
    | 'getResumeTarget'
    | 'getPanelPreferences'
    | 'submitAnswer'
    | 'resolveSubmission'
    | NativeReadingWrite,
  port = russianReadingPort(process.env),
) {
  const origin = `http://127.0.0.1:${String(port)}`
  if (request.method() !== 'POST' || request.url() !== `${origin}/api/dsh-learn/${operation}`)
    return undefined
  if (request.redirectedFrom() !== null) return undefined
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
 * Match exact input instead of treating a write name as authorization for other fixture data.
 * @param actual - Untrusted native write argument.
 * @param expected - The addressed write and exact field values expected for one learner action.
 * @returns Whether only the expected fields and values are present.
 */
export function exactNativeReadingWrite(actual: unknown, expected: Record<string, unknown>) {
  const { answer, ...fields } = expected
  if (answer === undefined) return exact(actual, fields)
  const supplied = responseField(actual, 'answer')
  const value = responseField(answer, 'value')
  return exact(actual, { ...fields, answer: supplied }) && exact(supplied, { kind: 'text', value })
}

class RouteEvidenceError extends Error {}

/**
 * Expose fixed read-boundary reasons; never forward a library error's text, which may contain
 * the request headers, IDs or payload even after ordinary stand redaction.
 * @param stage - Fixed stage of the selected read, never a request parameter.
 * @param error - Error kept inside the handler.
 * @returns A diagnostic safe to publish in the browser report.
 */
function routeEvidenceError(stage: string, error: unknown) {
  if (error instanceof RouteEvidenceError) return error
  const detail = browserErrorDetail(error, []).split('\n')[0] ?? ''
  const knownReason = /TimeoutError|SyntaxError|ERR_ABORTED|ECONNREFUSED|Target closed/u.exec(
    detail,
  )
  return new RouteEvidenceError(`${stage}: ${knownReason?.[0] ?? 'unexpected browser failure'}`)
}

/**
 * The callers have already proved ownership of the listener and obtained a genuine fixture read.
 * Revalidate the authenticated page at install and before forwarding or changing a matched reply.
 * @param page - The single signed-in disposable page.
 * @param operation - The only pathname registered for this handler.
 * @param handle - Return false to leave an unselected address to normal routing.
 * @param retained - Already admitted retained observation, only for the two scoped course reads.
 * @returns Cleanup for this exact registration, never another handler or page.
 */
async function routeRead(
  page: Page,
  operation: DesignRead,
  handle: (
    route: Route,
    rpcId: string,
    input: unknown,
    ownsPage: () => boolean,
  ) => Promise<boolean>,
  retained = false,
) {
  const port = retained ? 43180 : russianReadingPort(process.env)
  const origin = `http://127.0.0.1:${String(port)}`
  function ownsPage() {
    const url = new URL(page.url())
    if (url.username || url.password) return false
    return url.origin === origin && !url.search && !url.hash
  }
  const phase = process.env.DSH_LEARN_STEP6_CONTINUE_READING
  const badgeProjection = phase === RUSSIAN_COMPLETED_BADGE && operation === 'listCourses'
  const designCapture = phase === RUSSIAN_DESIGN_BATCH
  const nativeReread = phase === SOURCE_REREAD_SAMPLE && operation === 'getStep'
  const fixtureRead = [
    retained,
    badgeProjection,
    designCapture,
    nativeReread,
    phase === RUSSIAN_READING_SAMPLE,
  ].includes(true)
  if (!fixtureRead || !ownsPage())
    throw new Error('Russian reading routing requires the authenticated disposable fixture page')
  const endpoint = `${origin}/api/dsh-learn/${operation}`
  const handler = async (route: Route) => {
    let stage = 'Match the owned unary read'
    try {
      const request = route.request()
      const address = ownsPage() ? unaryAddress(request, operation, port) : undefined
      if (address && request.frame() === page.mainFrame()) {
        stage = 'Handle the selected unary read'
        if (await handle(route, address.rpcId, address.input, ownsPage)) return
      }
      stage = 'Pass through an unselected read'
      await route.fallback()
    } catch (error) {
      throw routeEvidenceError(stage, error)
    }
  }
  await page.route(endpoint, handler).catch((error: unknown) => {
    throw routeEvidenceError('Register the exact page-local unary route', error)
  })
  return () =>
    page.unroute(endpoint, handler).catch((error: unknown) => {
      throw routeEvidenceError('Remove the exact page-local unary route', error)
    })
}

/**
 * Fail closed on a redirect, a transport error or a reply without native request correlation.
 * @param route - The original matched unary, never a new endpoint or custom request.
 * @param route.fetch - Forward the original unary using the restricted native route options.
 * @param rpcId - Correlation field from that request.
 * @param stage - Fixed operation label for sanitized diagnostics.
 * @returns Genuine acknowledged response and its value, kept in memory only.
 */
async function acknowledgedRead<
  T extends Pick<Response, 'ok' | 'json'> & { dispose(): Promise<void> },
>(
  route: { fetch(options: Parameters<Route['fetch']>[0]): Promise<T> },
  rpcId: string,
  stage = 'Native read',
) {
  const response = await route
    .fetch({ maxRedirects: 0, maxRetries: 0, timeout: 5000 })
    .catch((error: unknown) => {
      throw routeEvidenceError(`${stage}: forward the exact unary`, error)
    })
  try {
    const acknowledgement = await correlatedReply(response, rpcId, stage)
    return { response, ...acknowledgement }
  } catch (error) {
    await response.dispose().catch(() => undefined)
    throw routeEvidenceError(`${stage}: decode acknowledgement`, error)
  }
}

async function correlatedReply(reply: Pick<Response, 'ok' | 'json'>, rpcId: string, stage: string) {
  if (!reply.ok()) throw new RouteEvidenceError(`${stage}: expected HTTP success`)
  const body: unknown = await reply.json()
  if (!record(body) || body.type !== 'server-response' || body.rpcId !== rpcId)
    throw new RouteEvidenceError(`${stage}: expected a correlated response`)
  const result = body.result
  if (!record(result) || result.ok !== true)
    throw new RouteEvidenceError(`${stage}: expected an acknowledged result`)
  return { body, result, value: result.value }
}

const choiceNavigationPort = 43186
const choiceNavigationOrigin = `http://127.0.0.1:${String(choiceNavigationPort)}`
type NavigationIntent =
  | { operation: 'getStep' | 'saveLastPlace'; input: StepAddress }
  | {
      operation: 'savePanelPreferences'
      input: { lastCourseId: string } | { outlineVisible: boolean }
    }
type NavigationRequest = Parameters<typeof unaryAddress>[0] & {
  frame(): object
  serviceWorker(): object | null
}
type NavigationResponse = Pick<Response, 'ok' | 'json' | 'url'> & { dispose(): Promise<void> }
type NavigationRoute<T extends NavigationResponse> = {
  request(): NavigationRequest
  fetch(options: Parameters<Route['fetch']>[0]): Promise<T>
  fulfill(options: { response: T }): Promise<void>
  abort(): Promise<void>
}
type NavigationPage = { url(): string; mainFrame(): object }

function exactStepIntent(input: unknown): StepAddress | undefined {
  const courseId = responseField(input, 'courseId')
  const stepId = responseField(input, 'stepId')
  if (typeof courseId !== 'string' || typeof stepId !== 'string' || !courseId || !stepId) return
  const address = { courseId, stepId }
  if (exact(input, address)) return address
}

function exactPreferenceIntent(input: unknown) {
  const course = responseField(input, 'lastCourseId')
  const outline = responseField(input, 'outlineVisible')
  if (typeof course === 'string' && course && exact(input, { lastCourseId: course }))
    return { lastCourseId: course }
  if (typeof outline === 'boolean' && exact(input, { outlineVisible: outline }))
    return { outlineVisible: outline }
}

function navigateAddress(
  operation: NavigationIntent['operation'],
  input: unknown,
): Record<string, string | boolean> {
  let address
  switch (operation) {
    case 'getStep':
    case 'saveLastPlace':
      address = exactStepIntent(input)
      break
    case 'savePanelPreferences':
      address = exactPreferenceIntent(input)
      break
  }
  if (address) return address
  throw new RouteEvidenceError('Invalid owned choice navigation intent')
}

function proveNavigationFrame(page: NavigationPage, request: NavigationRequest, frame: object) {
  const url = new URL(page.url())
  const clean = url.href === `${choiceNavigationOrigin}${url.pathname}`
  const direct = request.serviceWorker() === null && request.frame() === frame
  if (!clean || !direct || page.mainFrame() !== frame)
    throw new RouteEvidenceError('Owned choice navigation frame is not current')
}

function nativeNavigationAck(operation: NavigationIntent['operation'], value: unknown) {
  if (operation === 'saveLastPlace') {
    const time = responseField(value, 'openedAt')
    if (typeof time !== 'string') return false
    return Number.isFinite(Date.parse(time))
  }
  if (operation === 'savePanelPreferences') {
    const course = responseField(value, 'lastCourseId')
    const outline = responseField(value, 'outlineVisible')
    return (course === null || typeof course === 'string') && typeof outline === 'boolean'
  }
  return true
}

/**
 * Own one exact navigation unary offered by a caller's scoped route. No other request falls
 * through this handler. This does not register routes or fence sign-in or other traffic. The
 * close operation drains work submitted to this handler, not future Playwright deliveries;
 * the caller owns closing the page/context and must not remove its fence on an open page.
 * An unconfirmed forward is never authority to retry.
 * @param page - The one disposable page bound by the caller before private sign-in.
 * @param intent - A single authorized read, last place, or one-field panel preference.
 * @param verify - Return true only after a synchronous live proof of the caller-owned launcher, listener, workspace and actor.
 * @returns The scoped route handler and a close/drain operation with a sanitized disposition.
 */
export function scopeOwnedChoiceNavigation(
  page: NavigationPage,
  intent: NavigationIntent,
  verify: () => boolean,
) {
  const frame = page.mainFrame()
  const { operation, input } = intent
  const address = navigateAddress(operation, input)
  const endpoint = `${choiceNavigationOrigin}${learnPrefix}${operation}`
  let sealed = false
  let refused = false
  let forwarded = false
  let delivered = false
  let claimed = false
  let abortFailed = false
  let disposalFailure: RouteEvidenceError | undefined
  const active = new Set<Promise<void>>()

  const track = (pending: Promise<void>) => {
    active.add(pending)
    const settled = () => active.delete(pending)
    void pending.then(settled, settled)
    return pending
  }

  const abort = async (route: Pick<Route, 'abort'>) => {
    refused = true
    sealed = true
    try {
      await route.abort()
    } catch {
      abortFailed = true
      throw new RouteEvidenceError('Could not abort owned choice navigation')
    }
  }

  const requireOpen = () => {
    if (sealed) throw new RouteEvidenceError('Owned choice navigation scope is closed')
  }
  const proveScope = (request: NavigationRequest) => {
    requireOpen()
    proveNavigationFrame(page, request, frame)
    if (!Object.is(verify(), true))
      throw new RouteEvidenceError('Owned choice navigation scope is not proved')
    requireOpen()
  }

  const dispose = async (response: NavigationResponse) => {
    try {
      await response.dispose()
    } catch {
      const state = delivered ? 'delivered' : 'undelivered'
      disposalFailure = new RouteEvidenceError(
        `Could not dispose the ${state} owned choice navigation response`,
      )
    }
  }

  /** @param route - The sole claimed route, kept in memory until its original response settles. */
  async function forward<T extends NavigationResponse>(route: NavigationRoute<T>) {
    try {
      const request = route.request()
      const matching = unaryAddress(request, operation, choiceNavigationPort)
      if (!matching || !exact(matching.input, address))
        throw new RouteEvidenceError('Unexpected owned choice navigation unary')
      proveScope(request)
      forwarded = true
      const { response, value } = await acknowledgedRead(route, matching.rpcId)
      try {
        const addressed = Object.keys(address).every(
          (key) => responseField(value, key) === address[key],
        )
        if (response.url() !== endpoint || !addressed || !nativeNavigationAck(operation, value))
          throw new RouteEvidenceError('Unexpected owned choice navigation acknowledgement')
        proveScope(request)
        await route.fulfill({ response })
        delivered = true
      } finally {
        // A cleanup fault after fulfilment must not try to settle the same route again.
        await dispose(response)
      }
    } catch {
      await abort(route)
    }
  }

  return {
    handle<T extends NavigationResponse>(route: NavigationRoute<T>) {
      if (sealed || claimed) return track(abort(route))
      // Mark the slot before even entering the route adapter; no parallel request can claim it.
      claimed = true
      return track(Promise.resolve().then(() => (sealed ? abort(route) : forward(route))))
    },
    async close() {
      sealed = true
      while (active.size > 0) await Promise.allSettled(active)
      if (abortFailed) throw new RouteEvidenceError('Could not abort owned choice navigation')
      if (disposalFailure) throw disposalFailure
      if (delivered && !refused) return 'acknowledged'
      if (forwarded) return 'unconfirmed'
      return refused ? 'refused' : 'not-seen'
    },
  }
}

const choiceLossOrigin = `http://127.0.0.1:${String(RUSSIAN_READING_PORT)}`
const submitPath = `${learnPrefix}submitAnswer`
const resolvePath = `${learnPrefix}resolveSubmission`
type StepAddress = { courseId: string; stepId: string }
type ChoiceResolutionAddress = StepAddress & { submissionId: string }

function ownsChoiceLossPage(page: Page) {
  const url = new URL(page.url())
  if (url.username || url.password || url.search || url.hash) return false
  return url.origin === choiceLossOrigin
}

function fromChoiceFrame(page: Page, request: Request) {
  if (!ownsChoiceLossPage(page) || request.serviceWorker() !== null) return false
  try {
    return request.frame() === page.mainFrame()
  } catch {
    // A request without an established frame cannot consume the allowance.
    return false
  }
}

function choiceLossRequest(url: URL) {
  return url.origin === choiceLossOrigin && url.pathname === submitPath
}

function choiceLossTraffic(url: URL) {
  return (
    url.origin === choiceLossOrigin && (url.pathname === submitPath || url.pathname === resolvePath)
  )
}

/**
 * The Host can durably close even an absent submission ID. Admit only a known accepted choice.
 * @param route - The original browser status request, continued without overrides if allowed.
 * @param request - The unmodified browser unary address.
 * @param accepted - Exact identity established by the genuine submit acknowledgement, if any.
 * @param verify - Re-prove frame, page origin and listener ownership before continuing.
 */
export async function continueAcceptedChoiceResolution(
  route: Pick<Route, 'continue'>,
  request: Parameters<typeof unaryAddress>[0],
  accepted: ChoiceResolutionAddress | undefined,
  verify: () => void,
) {
  if (!accepted) throw new RouteEvidenceError('Choice status: no prior native acceptance')
  const call = unaryAddress(request, 'resolveSubmission', RUSSIAN_READING_PORT)
  if (!call || !exact(call.input, accepted))
    throw new RouteEvidenceError('Choice status: unexpected unary address')
  verify()
  await route.continue()
}

function choiceSubmissionId(input: unknown, step: StepAddress, optionId: string) {
  const submissionId = responseField(input, 'submissionId')
  if (typeof submissionId !== 'string') return
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu.test(submissionId)) return
  const answer = responseField(input, 'answer')
  if (
    !exact(input, {
      ...step,
      submissionId,
      stepVersion: 1,
      presentationRevision: 0,
      variantId: null,
      answer,
    })
  )
    return
  const optionIds = responseField(answer, 'optionIds')
  if (!exact(answer, { kind: 'single-choice', optionIds }) || !Array.isArray(optionIds)) return
  if (optionIds.length === 1 && optionIds[0] === optionId) return submissionId
}

function sameChoice(value: unknown, step: StepAddress, submissionId: string) {
  return (
    responseField(value, 'submissionId') === submissionId &&
    responseField(value, 'stepId') === step.stepId &&
    responseField(value, 'rejection') === null
  )
}

/**
 * Bind one ordinary getStep acknowledgement before navigation; never send a protocol request.
 * @param page - The authenticated page used for the loss witness.
 * @param step - Exact fixture address for the browser read.
 * @param open - Native action that issues that read.
 * @returns The correlated native step, only for in-memory checks.
 */
export async function readChoiceLossStep(page: Page, step: StepAddress, open: () => Promise<void>) {
  try {
    const [reply] = await Promise.all([
      page.waitForResponse(
        (response) => {
          const request = response.request()
          const address = unaryAddress(request, 'getStep')
          return (
            address !== undefined && exact(address.input, step) && fromChoiceFrame(page, request)
          )
        },
        { timeout: 12_000 },
      ),
      open(),
    ])
    const address = unaryAddress(reply.request(), 'getStep')
    if (address) return (await correlatedReply(reply, address.rpcId, 'Choice step read')).value
  } catch {
    // Playwright diagnostics can include the page's private selectors or request identifiers.
  }
  throw new RouteEvidenceError('Choice loss: no acknowledged native step read')
}

/**
 * Admit exactly one original page submit and status only after its acknowledged acceptance.
 * Refuse all other local submit/status requests before they reach the Host.
 * @param page - The single authenticated disposable page, with service workers blocked.
 * @param step - The exact fixture choice step, verified fresh before arming.
 * @param optionId - The one independently expected answer option.
 * @param verify - Re-prove the existing stand and page immediately before a guarded release.
 * @returns Controls and fixed evidence for this route registration.
 */
export async function armRussianChoiceLoss(
  page: Page,
  step: StepAddress,
  optionId: string,
  verify: () => void,
) {
  if (
    process.env.DSH_LEARN_STEP6_CONTINUE_READING !== RUSSIAN_DESIGN_BATCH ||
    process.env.DSH_LEARN_DESIGN_READING_WITNESS !== NATIVE_CHOICE_LOSS_WITNESS ||
    process.env.DSH_LEARN_RUSSIAN_DESIGN_PORT !== undefined ||
    !ownsChoiceLossPage(page)
  )
    throw new RouteEvidenceError('Choice loss requires the explicit authenticated fixture on 43182')

  let armed = false
  let original: Request | undefined
  let submissionId: string | undefined
  let acceptedAddress: ChoiceResolutionAddress | undefined
  let fault: RouteEvidenceError | undefined
  let abortIssued = false
  let abortConfirmed = false
  const evidence = {
    originals: 0,
    forwards: 0,
    accepted: false,
    aborted: false,
    browserReply: false,
    resolveBeforeFailure: false,
    sameIdGradedAfterFailure: false,
  }
  const afterFailure = new WeakSet<Request>()
  const resolutions: Promise<boolean | undefined>[] = []

  const onRequest = (request: Request) => {
    if (choiceLossRequest(new URL(request.url()))) evidence.originals++
    if (submissionId === undefined) return
    const call = unaryAddress(request, 'resolveSubmission')
    if (!call || !exact(call.input, { ...step, submissionId }) || !fromChoiceFrame(page, request))
      return
    if (evidence.aborted) afterFailure.add(request)
    else evidence.resolveBeforeFailure = true
  }
  const onFailed = (request: Request) => {
    if (request !== original || !abortIssued) return
    evidence.aborted = request.failure()?.errorText === 'net::ERR_ABORTED'
  }
  const onResponse = (reply: Response) => {
    const request = reply.request()
    if (request === original) evidence.browserReply = true
    if (!afterFailure.has(request) || submissionId === undefined) return
    const call = unaryAddress(request, 'resolveSubmission')
    if (!call) return
    const id = submissionId
    const read = correlatedReply(reply, call.rpcId, 'Choice status read')
      .then(({ value }) => {
        const graded = sameChoice(value, step, id) && responseField(value, 'status') === 'graded'
        return (evidence.sameIdGradedAfterFailure ||= graded)
      })
      .catch(() => undefined)
    resolutions.push(read)
  }

  const canAbortDelivery = (request: Request) =>
    !fault && !evidence.browserReply && fromChoiceFrame(page, request)
  const canAdmitSubmit = () => armed && !original && !fault

  async function dropAcknowledgement(route: Route, rpcId: string, id: string) {
    evidence.forwards++
    const { response, value } = await acknowledgedRead(route, rpcId, 'Choice submit')
    try {
      const status = responseField(value, 'status')
      const accepted =
        sameChoice(value, step, id) && (status === 'accepted' || status === 'checking')
      if (!accepted || response.url() !== `${choiceLossOrigin}${submitPath}`)
        throw new RouteEvidenceError('Choice submit: no correlated native acceptance')
      evidence.accepted = true
      acceptedAddress = { ...step, submissionId: id }
      if (!canAbortDelivery(route.request()))
        throw new RouteEvidenceError('Choice submit: delivery scope was lost after acceptance')
      abortIssued = true
      await route.abort('aborted').catch(() => {
        throw new RouteEvidenceError('Choice submit: could not abort the original browser delivery')
      })
    } finally {
      await response.dispose()
    }
    abortConfirmed = true
  }

  /**
   * Never release an unproved local submit to normal routing, even after an uncertain forward.
   * @param route The pending original browser route, never a direct RPC client.
   */
  const submit = async (route: Route) => {
    const request = route.request()
    try {
      const call = canAdmitSubmit() ? unaryAddress(request, 'submitAnswer') : undefined
      const id = call && choiceSubmissionId(call.input, step, optionId)
      if (!call || !id || !fromChoiceFrame(page, request))
        throw new RouteEvidenceError('Choice loss: unexpected or duplicate submit; not forwarded')
      original = request
      submissionId = id
      verify()
      await dropAcknowledgement(route, call.rpcId, id)
    } catch (error) {
      fault ??= routeEvidenceError('Choice submit: guard or route failure', error)
      if (!abortIssued || request !== original) await route.abort().catch(() => undefined)
    }
  }

  const resolve = async (route: Route) => {
    const request = route.request()
    try {
      const accepted = armed && !fault ? acceptedAddress : undefined
      await continueAcceptedChoiceResolution(route, request, accepted, () => {
        if (!fromChoiceFrame(page, request))
          throw new RouteEvidenceError('Choice status: outside the owned page or frame')
        verify()
      })
    } catch (error) {
      fault ??= routeEvidenceError('Choice status: guard or route failure', error)
      await route.abort().catch(() => undefined)
    }
  }

  await page
    .route(choiceLossTraffic, (route) => {
      return choiceLossRequest(new URL(route.request().url())) ? submit(route) : resolve(route)
    })
    .catch(() => {
      throw new RouteEvidenceError(
        'Choice loss: could not install the exact submit and status guard',
      )
    })
  page.on('request', onRequest)
  page.on('requestfailed', onFailed)
  page.on('response', onResponse)
  return {
    evidence,
    arm() {
      if (fault) throw fault
      armed = true
    },
    async waitForLoss() {
      const settled = () => (abortConfirmed && evidence.aborted) || fault !== undefined
      await expect
        .poll(settled, { message: 'Confirmed abort and original browser failure', timeout: 6500 })
        .toBe(true)
      if (fault) throw fault
    },
    matchesOutcome(value: unknown) {
      return submissionId !== undefined && sameChoice(value, step, submissionId)
    },
    async close() {
      armed = false
      try {
        // Close before unregistering: even after a failure there is no fallthrough to a write.
        await page.close().catch(() => {
          throw new RouteEvidenceError('Choice loss: could not close the guarded page')
        })
        if (fault) throw fault
      } finally {
        page.off('request', onRequest)
        page.off('requestfailed', onFailed)
        page.off('response', onResponse)
      }
    },
    async settleResolutions() {
      if (fault) throw fault
      await Promise.all(resolutions)
    },
  }
}

/**
 * Own one read on the exact authenticated design page. All unselected operations pass through.
 * @param page - The authenticated disposable page.
 * @param operation - A listed Learn read, never a write or a stream.
 * @param matches - Exact request address for the design state.
 * @param mode - Hold a genuine native reply or deliver one documented storage refusal.
 * @param verifyRetained - Positive retained runner, authenticated chat and pane check before the scoped course read.
 * @returns The observed gate and cleanup for this read only.
 */
export async function armRussianDesignRead(
  page: Page,
  operation: DesignRead,
  matches: (input: unknown) => boolean,
  mode: 'hold' | 'refuse',
  verifyRetained?: () => Promise<void>,
) {
  const phase = process.env.DSH_LEARN_STEP6_CONTINUE_READING
  const sourceRecoveryRead =
    phase === SOURCE_REREAD_SAMPLE && operation === 'getStep' && mode === 'hold'
  const retained =
    verifyRetained !== undefined &&
    phase === 'dsl12-retained-appearance' &&
    (operation === 'getCourse' || operation === 'getProgram')
  if (retained) await verifyRetained()
  else if (phase !== RUSSIAN_DESIGN_BATCH && !sourceRecoveryRead)
    throw new RouteEvidenceError('Design reads require the explicit capture-only mode')
  const gate = Promise.withResolvers<undefined>()
  let observed = false
  let closing = false
  let delivery: Promise<void> | undefined
  const remove = await routeRead(
    page,
    operation,
    async (route, rpcId, input) => {
      if (closing || delivery || !matches(input)) return false
      if (retained) {
        const courseId = readingRecordId(readingCourseSlot(readingCourseKeys.python))
        if (!exact(input, { courseId })) return false
      }
      delivery = (async () => {
        if (mode === 'refuse') {
          await route.fulfill({ json: { type: 'server-response', rpcId, result: refusal } })
          observed = true
          return
        }
        const { response } = await acknowledgedRead(route, rpcId)
        try {
          observed = true
          await gate.promise
          await route.fulfill({ response })
        } finally {
          await response.dispose()
        }
      })()
      await delivery
      return true
    },
    retained,
  )
  const release = () => {
    gate.resolve(undefined)
  }
  return {
    seen: () => observed,
    release,
    async close() {
      closing = true
      release()
      try {
        await delivery
      } finally {
        // Removing the last handler while its response is in flight can release the route
        // before the selected native response has been delivered.
        await remove()
      }
    },
  }
}

type Settlement = 'delivered' | 'cancelled' | 'failed'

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
  const state = { held: 0, refused: 0, released: 0, settlement: null as Settlement | null }
  let heldRequest: Request | undefined
  let deliveryFailure: Error | undefined
  let armRefusal = false
  let delivery: Promise<void> | undefined
  const finished = (request: Request) => {
    if (request === heldRequest) state.settlement = state.released > 0 ? 'delivered' : 'failed'
  }
  const failed = (request: Request) => {
    if (request === heldRequest)
      state.settlement =
        request.failure()?.errorText === 'net::ERR_ABORTED' ? 'cancelled' : 'failed'
  }
  const unroute = await routeRead(page, 'getStep', async (route, rpcId, input) => {
    if (!exact(input, address)) return false
    if (armRefusal && state.refused === 0) {
      state.refused++
      await route.fulfill({ json: { type: 'server-response', rpcId, result: refusal } })
      return true
    }
    if (delivery !== undefined) return false
    heldRequest = route.request()
    delivery = (async () => {
      const { response, value } = await acknowledgedRead(route, rpcId)
      try {
        if (responseField(value, 'stepId') !== address.stepId)
          throw new RouteEvidenceError('Hold Next reply: expected the selected step')
        state.held++
        await gate.promise
        state.released++
        if (state.settlement !== 'cancelled') {
          await route.fulfill({ response }).catch((error: unknown) => {
            deliveryFailure = routeEvidenceError('Release the held Next reply', error)
          })
        }
      } finally {
        await response.dispose()
      }
    })().catch((error: unknown) => {
      throw routeEvidenceError('Hold and dispose of the native Next reply', error)
    })
    await delivery
    return true
  })
  page.on('requestfinished', finished)
  page.on('requestfailed', failed)
  return {
    state,
    async release() {
      gate.resolve(undefined)
      await delivery
      await expect
        .poll(() => state.settlement, 'Browser settlement of the held request')
        .not.toBeNull()
        .catch((error: unknown) => {
          throw (
            deliveryFailure ??
            routeEvidenceError('Wait for the held browser request to settle', error)
          )
        })
      if (state.settlement === 'cancelled') return
      if (deliveryFailure) throw deliveryFailure
      if (state.settlement !== 'delivered') throw new RouteEvidenceError('Held Next carrier failed')
    },
    refuseNext: () => {
      armRefusal = true
    },
    async close() {
      gate.resolve(undefined)
      try {
        await unroute()
      } finally {
        try {
          await delivery
        } finally {
          page.off('requestfinished', finished)
          page.off('requestfailed', failed)
        }
      }
    },
  }
}

type Row = Record<string, unknown> & { courseId: string }

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function zeroOutline(value: unknown, courseId: string, moduleId: string) {
  if (!record(value) || value.courseId !== courseId || !record(value.metrics))
    throw new RouteEvidenceError('Outline projection requires the acknowledged fixture course')
  const { metrics, modules } = value
  if (metrics.progressPercent !== 0 || !Array.isArray(modules) || modules.length !== 6)
    throw new RouteEvidenceError('Outline projection requires the six-module native zero state')
  const nativeModules = modules.map(
    (module: unknown): Record<string, unknown> & { progressPercent: 0 } => {
      if (!record(module) || module.progressPercent !== 0)
        throw new RouteEvidenceError('Outline projection requires unchanged native module metrics')
      return { ...module, progressPercent: module.progressPercent }
    },
  )
  const first = nativeModules[0]
  if (first?.moduleId !== moduleId || first.weightPercent !== 10)
    throw new RouteEvidenceError('Outline projection requires the exact first module')
  const progress = nativeModules.map((module) => module.progressPercent)
  return { program: value, metrics, nativeModules, progress }
}

/**
 * Replace only two presentation values in one acknowledged native fixture reply. This does not
 * write progress, change the target, or construct a module or lesson that the Host did not return.
 * @param page - The authenticated page that already captured its ordinary zero outline.
 * @param courseId - The exact course revisited through the ordinary Content action.
 * @param moduleId - Its first published module, paired with the first scale contrast sample.
 * @returns Exact route cleanup and a distinct native/synthetic receipt after successful delivery.
 */
export async function projectRussianOutline(page: Page, courseId: string, moduleId: string) {
  if (process.env.DSH_LEARN_STEP6_CONTINUE_READING !== RUSSIAN_DESIGN_BATCH)
    throw new RouteEvidenceError('Outline projection requires the exact design capture phase')
  let closing = false
  let delivery: Promise<void> | undefined
  let receipt: { course: number; modules: number[] } | undefined
  const remove = await routeRead(page, 'getProgram', async (route, rpcId, input) => {
    if (closing || delivery || !exact(input, { courseId })) return false
    delivery = (async () => {
      const { response, body, result, value } = await acknowledgedRead(route, rpcId)
      try {
        const { program, metrics, nativeModules, progress } = zeroOutline(value, courseId, moduleId)
        const modules = nativeModules.map((module, index) =>
          index === 0 ? { ...module, progressPercent: 50 } : module,
        )
        await route.fulfill({
          status: response.status(),
          json: {
            ...body,
            result: {
              ...result,
              value: { ...program, metrics: { ...metrics, progressPercent: 5 }, modules },
            },
          },
        })
        receipt = { course: 0, modules: progress }
      } finally {
        await response.dispose()
      }
    })().catch((error: unknown) => {
      throw routeEvidenceError('Deliver and dispose of the projected outline reply', error)
    })
    await delivery
    return true
  })
  return {
    nativeZero: () => receipt,
    async close() {
      // Unregistering the last route can release a request before our delivery has settled.
      closing = true
      try {
        await delivery
      } finally {
        await remove()
      }
    },
  }
}

/**
 * @param value - Unchanged native list value, from the ordinary browser reads.
 * @returns The genuine rows with their course identity checked.
 */
export function nativeRows(value: unknown) {
  const items = responseField(value, 'items')
  if (!Array.isArray(items))
    throw new RouteEvidenceError('Native library read: expected course rows')
  const rows = items.filter(
    (row: unknown): row is Row => typeof responseField(row, 'courseId') === 'string',
  )
  if (rows.length !== items.length)
    throw new RouteEvidenceError('Native library row lacked a course identity')
  return rows
}

/**
 * Preserve real content and identities, adding only facts owned by the shared visual map.
 * @param rows - Previously acknowledged fixture library rows.
 * @param scope - Select the recent cards or the exact section of the library list.
 * @returns Scoped presentation rows, never stored results.
 */
function visualRows(rows: readonly Row[], scope: 'recent' | 'in-progress' | 'completed') {
  return rows.flatMap((row) => {
    const facts = russianReadingVisualByCourseId.get(row.courseId)
    if (!facts) return []
    if (scope === 'recent' ? facts.lastActivityAt === null : facts.section !== scope) return []
    const metrics = row.metrics
    if (!record(metrics) || typeof metrics.passThreshold !== 'number')
      throw new RouteEvidenceError('Project library row: expected the native metrics and threshold')
    const passed = facts.score >= metrics.passThreshold
    if ((facts.section === 'completed') !== passed)
      throw new RouteEvidenceError(
        'Project library row: the synthetic section and passing threshold disagree',
      )
    return [
      {
        ...row,
        section: facts.section,
        lastActivityAt: facts.lastActivityAt,
        currentLesson: facts.currentLesson,
        canContinue: facts.section === 'completed' ? false : row.canContinue,
        metrics: {
          ...metrics,
          progressPercent: facts.progressPercent,
          score: facts.score,
          maxScore: facts.maxScore,
          passed,
        },
      },
    ]
  })
}

function visualScope(input: unknown) {
  if (
    exact(input, { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 })
  )
    return { scope: 'recent', offset: 0, limit: 2 } as const
  if (exact(input, { section: 'completed', offset: 0 }))
    return { scope: 'completed', offset: 0, limit: 5 } as const
  for (const offset of [0, 5]) {
    if (exact(input, { section: 'in-progress', offset }))
      return { scope: 'in-progress', offset, limit: 5 } as const
  }
}

function nativeProjectionPage(
  value: unknown,
  target: NonNullable<ReturnType<typeof visualScope>>,
  rows: readonly Row[],
) {
  const { scope, offset, limit } = target
  if (!record(value) || value.limit !== limit || value.offset !== offset)
    throw new RouteEvidenceError('Projection source: unexpected native page address')
  const source = nativeRows(value)
  const expected = scope === 'in-progress' ? rows.slice(offset, offset + limit) : []
  const total = scope === 'in-progress' ? 13 : 0
  const hasMore = offset + expected.length < total
  if (
    value.total !== total ||
    value.hasMore !== hasMore ||
    source.length !== expected.length ||
    !source.every(({ courseId }, index) => courseId === expected[index]?.courseId)
  )
    throw new RouteEvidenceError(
      'Projection source: native page did not match the observed fixture',
    )
  return value
}

/**
 * The request has no course IDs. Only exact recent and section-only reads can receive projected
 * rows. Keep the acknowledged envelope of each view's own read and never derive new identities.
 * @param page - The same authenticated page that observed the unmodified rows.
 * @param rows - Real rows from the normal All Courses pages, in native order.
 * @returns Cleanup and separate projection receipts, with no native progress claim.
 */
export async function projectRussianLibrary(page: Page, rows: readonly Row[]) {
  const projected = { recent: 0, completed: 0, inProgressOffsets: [] as number[] }
  const witnessed = new Set(rows.map(({ courseId }) => courseId))
  if (witnessed.size !== 13 || rows.length !== 13)
    throw new RouteEvidenceError('Projection requires 13 distinct observed native rows')
  const close = await routeRead(page, 'listCourses', async (route, rpcId, input) => {
    const target = visualScope(input)
    if (!target) return false
    const { scope, offset, limit } = target
    const { response, body, result, value } = await acknowledgedRead(route, rpcId)
    try {
      const nativePage = nativeProjectionPage(value, target, rows)
      const selection = visualRows(rows, scope)
      const total = selection.length
      if (total !== (scope === 'in-progress' ? 10 : 2))
        throw new RouteEvidenceError('Projection selection did not match the shared visual scope')
      const items = selection.slice(offset, offset + limit)
      await route.fulfill({
        // The replacement body has a different length; do not copy the original body's headers.
        status: response.status(),
        json: {
          ...body,
          result: {
            ...result,
            value: {
              ...nativePage,
              items,
              total,
              hasMore: offset + items.length < total,
            },
          },
        },
      })
      if (scope === 'in-progress') projected.inProgressOffsets.push(offset)
      else projected[scope]++
    } finally {
      await response.dispose()
    }
    return true
  })
  return { close, projected }
}

/**
 * Parse the acknowledged search page before changing a metric. An unfiltered page, different
 * course, unreadable row, or nonzero native result cannot serve as this fixture's source.
 * @param value - Correlated and acknowledged native listCourses value.
 * @param courseId - The exact Russian Python fixture identity.
 * @returns The original page, with the selected row and its confirmed metrics.
 */
function nativeLibraryTrackPage(value: unknown, courseId: string) {
  if (!record(value) || value.offset !== 0 || value.limit !== 5 || value.total !== 1)
    throw new RouteEvidenceError('Library track projection requires the exact native search page')
  if (value.hasMore !== false || !Array.isArray(value.unreadable) || value.unreadable.length !== 0)
    throw new RouteEvidenceError('Library track projection requires a single readable result')
  return { page: value, ...nativeLibraryTrackRow(nativeRows(value), courseId) }
}

function nativeLibraryTrackRow(rows: readonly Row[], courseId: string) {
  const row = rows[0]
  if (rows.length !== 1 || row?.courseId !== courseId || row.title !== pythonTitle)
    throw new RouteEvidenceError('Library track projection requires the exact native Python row')
  const { metrics } = row
  if (!record(metrics) || metrics.progressPercent !== 0 || row.section !== 'in-progress')
    throw new RouteEvidenceError('Library track projection requires the native zero progress row')
  return { row, metrics, nativeProgress: metrics.progressPercent } as const
}

/**
 * Use only distinct title searches that return the same native row. Project only the board's
 * existing progress value, including on the rapid reversal and final reduced-motion read.
 * @param page - The authenticated disposable design page, on All Courses.
 * @returns The exact search inputs, release of the rapid reply, separate receipts and cleanup.
 */
export async function projectRussianLibraryTrack(page: Page) {
  if (process.env.DSH_LEARN_STEP6_CONTINUE_READING !== RUSSIAN_DESIGN_BATCH)
    throw new RouteEvidenceError('Library track projection requires the exact design capture phase')
  const courseId = readingRecordId(readingCourseSlot(readingCourseKeys.python))
  const progress = russianReadingVisualByCourseId.get(courseId)?.progressPercent
  if (progress !== 16)
    throw new RouteEvidenceError('Library track projection requires the accepted Python metric')
  const searches = {
    baseline: 'Python: от основ',
    increase: 'от основ к практике',
    decrease: pythonTitle,
    competing: 'Python: от основ к',
    cancel: 'основ к практике',
    reduced: 'Python: от основ к пр',
  }
  const stages = Object.entries(searches)
  const native: { stage: string; courseId: string; offset: number; total: number; progress: 0 }[] =
    []
  const projected: { stage: string; courseId: string; progress: 16 }[] = []
  const gate = Promise.withResolvers<undefined>()
  const deliveries: Promise<void>[] = []
  let closing = false
  const isClosing = () => closing
  const remove = await routeRead(page, 'listCourses', async (route, rpcId, input, ownsPage) => {
    const next = stages[deliveries.length]
    if (isClosing() || !next) return false
    const [stage, search] = next
    if (!exact(input, { offset: 0, search })) return false
    const delivery = (async () => {
      const { response, body, result, value } = await acknowledgedRead(route, rpcId)
      try {
        const source = nativeLibraryTrackPage(value, courseId)
        native.push({ stage, courseId, offset: 0, total: 1, progress: source.nativeProgress })
        if (stage === 'competing') await gate.promise
        if (!ownsPage()) throw new RouteEvidenceError('Library track read lost the fixture page')
        const project = stage === 'increase' || stage === 'competing' || stage === 'reduced'
        if (!isClosing() && project) {
          const row = { ...source.row, metrics: { ...source.metrics, progressPercent: progress } }
          await route.fulfill({
            status: response.status(),
            json: { ...body, result: { ...result, value: { ...source.page, items: [row] } } },
          })
          projected.push({ stage, courseId, progress })
        } else await route.fulfill({ response })
      } finally {
        await response.dispose()
      }
    })()
    deliveries.push(delivery)
    await delivery
    return true
  })
  return {
    searches,
    native,
    projected,
    release: () => {
      gate.resolve(undefined)
    },
    async close() {
      closing = true
      gate.resolve(undefined)
      try {
        const settled = await Promise.allSettled(deliveries)
        if (settled.some(({ status }) => status === 'rejected'))
          throw new RouteEvidenceError('The selected library track read did not complete')
      } finally {
        await remove()
      }
    },
  }
}
