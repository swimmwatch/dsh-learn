import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test, vi } from 'vitest'

import {
  assertLocalBrowserEnvironment,
  browserErrorDetail,
  prepareDsl83Observation,
  redactBrowserDetail,
  redactStandEvidence,
  russianDesignListenerPid,
  russianReadingPort,
} from '../../scripts/stand/browser-safety.ts'
import { fixtureFile } from '../e2e/russian-design-reading.ts'
import {
  admitRetainedTraffic,
  continueAcceptedChoiceResolution,
  exactNativeReadingWrite,
  finishRetainedAction,
  retainedTraffic,
  retainedUnexpectedCategory,
  scopeOwnedChoiceNavigation,
  unaryAddress,
} from '../e2e/russian-reading-route.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const observationCheckout = resolve('/example', 'checkout')
const observationRoot = join(observationCheckout, '.local', 'stand')
const observationOrigin = 'http://127.0.0.1:43184'

// Failure changes the browser preflight, not the environment or the listener tool.
test('only the Russian design batch can opt into its exact reserved ports', () => {
  const batch = { DSH_LEARN_STEP6_CONTINUE_READING: 'russian-design-batch' }
  const override = { DSH_LEARN_RUSSIAN_DESIGN_PORT: '43180' }
  const nativeControls = { DSH_LEARN_RUSSIAN_DESIGN_PORT: '43186' }
  const transitions = { DSH_LEARN_RUSSIAN_DESIGN_PORT: '43188' }
  assert.equal(russianReadingPort(batch), 43182)
  assert.equal(russianReadingPort(override), 43182)
  assert.equal(russianReadingPort(nativeControls), 43182)
  assert.equal(russianReadingPort(transitions), 43182)
  assert.equal(russianReadingPort({ ...batch, ...override }), 43180)
  assert.equal(russianReadingPort({ ...batch, ...nativeControls }), 43186)
  assert.equal(russianReadingPort({ ...batch, ...transitions }), 43188)
  for (const invalid of ['43181', '43182', '43184', '43187', '3080', '043188', '43188\n']) {
    assert.throws(() => russianReadingPort({ ...batch, DSH_LEARN_RUSSIAN_DESIGN_PORT: invalid }), {
      message: 'The Russian design batch port override must be exactly 43180 or 43186 or 43188',
    })
  }
})

test('the reserved design port requires one exact loopback listener with one PID', () => {
  const other = 'LISTEN 0 511 127.0.0.1:43180 0.0.0.0:* users:(("node",pid=121,fd=29))'
  const owned = 'LISTEN 0 511 127.0.0.1:43186 0.0.0.0:* users:(("node",pid=121,fd=29))'
  const loss = 'LISTEN 0 511 127.0.0.1:43182 0.0.0.0:* users:(("node",pid=121,fd=29))'
  assert.equal(russianDesignListenerPid(other, 43180), 121)
  assert.equal(russianDesignListenerPid(owned, 43186), 121)
  assert.equal(russianDesignListenerPid(owned.replace('43186', '43188'), 43188), 121)
  assert.equal(russianDesignListenerPid(loss, 43182), 121)
  assert.throws(() => russianDesignListenerPid(`${loss}\nLISTEN 0 511 [::]:43182 [::]:*`, 43182), {
    message: 'Expected exactly one identified loopback design listener',
  })
  assert.throws(() => russianDesignListenerPid(owned, 43188), {
    message: 'Expected exactly one identified loopback design listener',
  })
  for (const foreign of [
    other,
    owned.replace('43186', '43182'),
    owned.replace('127.0.0.1', '0.0.0.0'),
    owned.replace(' users:(("node",pid=121,fd=29))', ''),
    owned.replace('fd=29', 'fd=29),("node",pid=122,fd=30'),
    `${owned}\nLISTEN 0 511 [::]:43186 [::]:*`,
  ]) {
    assert.throws(() => russianDesignListenerPid(foreign, 43186), {
      message: 'Expected exactly one identified loopback design listener',
    })
  }
})

// Failure changes the loss witness's status admission, not the browser or Host transport.
test('only an owned exact status for an acknowledged choice continues unchanged', async () => {
  const exact = {
    courseId: 'fixture-course',
    stepId: 'fixture-step',
    submissionId: 'fixture-submit',
  }
  const endpoint = 'http://127.0.0.1:43182/api/dsh-learn/resolveSubmission'
  const request = {
    url: () => endpoint,
    method: () => 'POST',
    redirectedFrom: () => null,
    postDataJSON: () => ({
      type: 'client-request',
      method: 'dsh-learn/resolveSubmission',
      rpcId: 'fixture-rpc',
      payload: { args: { request: exact } },
    }),
  }
  const route = { continue: vi.fn(async () => {}) }
  const verify = vi.fn(() => {})
  await assert.rejects(continueAcceptedChoiceResolution(route, request, undefined, verify), {
    message: 'Choice status: no prior native acceptance',
  })
  for (const foreign of [
    { ...request, url: () => `${endpoint}?other` },
    { ...request, method: () => 'GET' },
    ...[
      { ...exact, submissionId: 'other' },
      { ...exact, stepId: 'other' },
      { ...exact, courseId: 'other' },
      { ...exact, extra: true },
    ].map((input) => ({
      ...request,
      postDataJSON: () => ({ ...request.postDataJSON(), payload: { args: { request: input } } }),
    })),
  ]) {
    await assert.rejects(continueAcceptedChoiceResolution(route, foreign, exact, verify), {
      message: 'Choice status: unexpected unary address',
    })
  }
  assert.equal(verify.mock.calls.length, 0)
  const lostOwnership = () => {
    throw new Error('Ownership lost')
  }
  await assert.rejects(continueAcceptedChoiceResolution(route, request, exact, lostOwnership), {
    message: 'Ownership lost',
  })
  assert.deepEqual(route.continue.mock.calls, [])
  await continueAcceptedChoiceResolution(route, request, exact, verify)
  assert.deepEqual(route.continue.mock.calls, [[]])
  assert.equal(verify.mock.calls.length, 1)
})

const navigationOrigin = 'http://127.0.0.1:43186'
const navigationFrame = {}
const navigationAddress = { courseId: 'fixture-course', stepId: 'fixture-choice' }
const navigationPage = {
  url: () => `${navigationOrigin}/`,
  mainFrame: () => navigationFrame,
}

/**
 * @param operation - Original wire method, including deliberately unapproved methods.
 * @param input - Wire request value from this fake browser boundary.
 * @param value - Reply value from the fake native forward.
 * @returns Observed adapter calls without starting Playwright or a listener.
 */
function nativeNavigationRoute(operation: string, input: unknown, value: unknown) {
  const endpoint = `${navigationOrigin}/api/dsh-learn/${operation}`
  const request = {
    url: () => endpoint,
    method: () => 'POST',
    redirectedFrom: (): object | null => null,
    postDataJSON: () => ({
      type: 'client-request',
      method: `dsh-learn/${operation}`,
      rpcId: 'fixture-request',
      payload: { args: { request: input } },
    }),
    frame: () => navigationFrame,
    serviceWorker: (): object | null => null,
  }
  const response = {
    url: () => endpoint,
    ok: () => true,
    json: (): Promise<unknown> =>
      Promise.resolve({
        type: 'server-response',
        rpcId: 'fixture-request',
        result: { ok: true, value },
      }),
    dispose: vi.fn(async () => {}),
  }
  const route = {
    request: () => request,
    fetch: vi.fn(() => Promise.resolve(response)),
    fulfill: vi.fn(async () => {}),
    abort: vi.fn(async () => {}),
  }
  return { request, response, route }
}

// Failure changes the exact pre-forward navigation gate, not Playwright or native RPC.
test('one owned choice read forwards once and delivers only the original acknowledged response', async () => {
  const owned = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const verify = vi.fn(() => true)
  const scope = scopeOwnedChoiceNavigation(
    navigationPage,
    { operation: 'getStep', input: navigationAddress },
    verify,
  )
  await scope.handle(owned.route)
  assert.equal(await scope.close(), 'acknowledged')
  assert.deepEqual(owned.route.fetch.mock.calls, [
    [{ maxRedirects: 0, maxRetries: 0, timeout: 5000 }],
  ])
  assert.deepEqual(owned.route.fulfill.mock.calls, [[{ response: owned.response }]])
  assert.deepEqual(owned.route.abort.mock.calls, [])
  assert.equal(owned.response.dispose.mock.calls.length, 1)
  assert.equal(verify.mock.calls.length, 2)
})

test('only each armed navigation write can return its matching native acknowledgement', async () => {
  for (const [operation, input, value] of [
    [
      'saveLastPlace',
      navigationAddress,
      { ...navigationAddress, openedAt: '2027-01-02T13:00:00.000Z' },
    ],
    [
      'savePanelPreferences',
      { lastCourseId: 'fixture-course' },
      { lastCourseId: 'fixture-course', outlineVisible: true },
    ],
    [
      'savePanelPreferences',
      { outlineVisible: false },
      { lastCourseId: 'fixture-course', outlineVisible: false },
    ],
  ] as const) {
    const scope = bindNavigationWrite(operation, input)
    const native = nativeNavigationRoute(operation, input, value)
    await scope.handle(native.route)
    assert.equal(await scope.close(), 'acknowledged')
    assert.equal(native.route.fetch.mock.calls.length, 1)
    assert.deepEqual(native.route.fulfill.mock.calls, [[{ response: native.response }]])
  }
})

function bindNavigationWrite(
  operation: 'saveLastPlace' | 'savePanelPreferences',
  input: typeof navigationAddress | { lastCourseId: string } | { outlineVisible: boolean },
) {
  if (operation === 'saveLastPlace' && 'courseId' in input)
    return scopeOwnedChoiceNavigation(navigationPage, { operation, input }, () => true)
  if (operation === 'savePanelPreferences' && !('courseId' in input))
    return scopeOwnedChoiceNavigation(navigationPage, { operation, input }, () => true)
  throw new Error('Invalid test case')
}

test('a wire success without the native navigation acknowledgement is not delivered or retried', async () => {
  for (const [operation, input, value] of [
    ['saveLastPlace', navigationAddress, { ...navigationAddress }],
    ['savePanelPreferences', { outlineVisible: true }, { outlineVisible: true }],
    [
      'savePanelPreferences',
      { outlineVisible: true },
      { lastCourseId: null, outlineVisible: false },
    ],
  ] as const) {
    const scope = bindNavigationWrite(operation, input)
    const native = nativeNavigationRoute(operation, input, value)
    await scope.handle(native.route)
    assert.equal(await scope.close(), 'unconfirmed')
    assert.equal(native.route.fetch.mock.calls.length, 1)
    assert.equal(native.route.abort.mock.calls.length, 1)
    assert.equal(native.route.fulfill.mock.calls.length, 0)
    assert.equal(native.response.dispose.mock.calls.length, 1)
  }
})

test('foreign, redirected, malformed, and unarmed calls are aborted before any forwarding', async () => {
  const expected = { operation: 'saveLastPlace', input: navigationAddress } as const
  const native = nativeNavigationRoute('saveLastPlace', navigationAddress, navigationAddress)
  const path = `${navigationOrigin}/api/dsh-learn/saveLastPlace`
  const malformed = {
    ...native.request,
    postDataJSON: () => {
      throw new Error('private malformed request')
    },
  }
  const probes = [
    { ...native.request, url: () => path.replace('43186', '43182') },
    { ...native.request, url: () => `${path}?other=1` },
    { ...native.request, method: () => 'GET' },
    { ...native.request, redirectedFrom: () => ({}) },
    { ...native.request, frame: () => ({}) },
    { ...native.request, serviceWorker: () => ({}) },
    malformed,
    ...['getSource', 'markStudied', 'submitAnswer', 'saveDraft', 'newUnknownMethod'].map(
      (operation) => nativeNavigationRoute(operation, navigationAddress, undefined).request,
    ),
    nativeNavigationRoute('saveLastPlace', { ...navigationAddress, stepId: 'other' }, undefined)
      .request,
    nativeNavigationRoute('saveLastPlace', { ...navigationAddress, extra: true }, undefined)
      .request,
  ]
  for (const request of probes) {
    const verify = vi.fn(() => true)
    const scope = scopeOwnedChoiceNavigation(navigationPage, expected, verify)
    const abort = vi.fn(async () => {})
    await scope.handle({ ...native.route, request: () => request, abort })
    const later = nativeNavigationRoute('saveLastPlace', navigationAddress, navigationAddress)
    await scope.handle(later.route)
    assert.equal(await scope.close(), 'refused')
    assert.equal(abort.mock.calls.length, 1)
    assert.equal(later.route.abort.mock.calls.length, 1)
    assert.equal(later.route.fetch.mock.calls.length, 0)
    assert.equal(verify.mock.calls.length, 0)
  }
  assert.equal(native.route.fetch.mock.calls.length, 0)
})

test('a concurrent duplicate never forwards and prevents release of the original response', async () => {
  const first = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const duplicate = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const arrived = Promise.withResolvers<undefined>()
  const native = Promise.withResolvers<typeof first.response>()
  first.route.fetch.mockImplementation(() => {
    arrived.resolve(undefined)
    return native.promise
  })
  const scope = scopeOwnedChoiceNavigation(
    navigationPage,
    { operation: 'getStep', input: navigationAddress },
    () => true,
  )
  const original = scope.handle(first.route)
  await arrived.promise
  await scope.handle(duplicate.route)
  native.resolve(first.response)
  await original
  assert.equal(await scope.close(), 'unconfirmed')
  assert.equal(duplicate.route.fetch.mock.calls.length, 0)
  assert.equal(duplicate.route.abort.mock.calls.length, 1)
  assert.equal(first.route.fetch.mock.calls.length, 1)
  assert.equal(first.route.fulfill.mock.calls.length, 0)
  assert.equal(first.route.abort.mock.calls.length, 1)
  assert.equal(first.response.dispose.mock.calls.length, 1)
})

test('owner proof is required before dispatch and must still hold before release', async () => {
  for (const failAt of [1, 2]) {
    const native = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
    const verify = vi.fn(() => true)
    verify.mockImplementation(() => {
      if (verify.mock.calls.length === failAt) throw new Error('private ownership failure')
      return true
    })
    const scope = scopeOwnedChoiceNavigation(
      navigationPage,
      { operation: 'getStep', input: navigationAddress },
      verify,
    )
    await scope.handle(native.route)
    assert.equal(await scope.close(), failAt === 1 ? 'refused' : 'unconfirmed')
    assert.equal(native.route.fetch.mock.calls.length, failAt - 1)
    assert.equal(native.route.fulfill.mock.calls.length, 0)
    assert.equal(native.route.abort.mock.calls.length, 1)
  }
})

test('a negative caller ownership result is refused before forwarding', async () => {
  const native = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const intent = { operation: 'getStep', input: navigationAddress } as const
  const scope = scopeOwnedChoiceNavigation(navigationPage, intent, () => false)
  await scope.handle(native.route)
  assert.equal(await scope.close(), 'refused')
  assert.equal(native.route.fetch.mock.calls.length, 0)
  assert.equal(native.route.abort.mock.calls.length, 1)
})

test('close seals and drains an in-flight call without releasing or retrying it', async () => {
  const target = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const afterClose = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const arrived = Promise.withResolvers<undefined>()
  const native = Promise.withResolvers<typeof target.response>()
  target.route.fetch.mockImplementation(() => {
    arrived.resolve(undefined)
    return native.promise
  })
  const scope = scopeOwnedChoiceNavigation(
    navigationPage,
    { operation: 'getStep', input: navigationAddress },
    () => true,
  )
  const handling = scope.handle(target.route)
  await arrived.promise
  const closing = scope.close()
  native.resolve(target.response)
  assert.equal(await closing, 'unconfirmed')
  await handling
  await scope.handle(afterClose.route)
  assert.equal(target.response.dispose.mock.calls.length, 1)
  assert.equal(target.route.abort.mock.calls.length, 1)
  assert.equal(target.route.fulfill.mock.calls.length, 0)
  assert.equal(afterClose.route.fetch.mock.calls.length, 0)
  assert.equal(afterClose.route.abort.mock.calls.length, 1)
})

test('close does not finish while a denied browser route is still being aborted', async () => {
  const armed = { operation: 'getStep', input: navigationAddress } as const
  const first = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  const wrong = nativeNavigationRoute('getSource', navigationAddress, undefined)
  const aborting = Promise.withResolvers<undefined>()
  const stopped = Promise.withResolvers<undefined>()
  wrong.route.abort.mockImplementation(() => {
    aborting.resolve(undefined)
    return stopped.promise
  })
  const scope = scopeOwnedChoiceNavigation(navigationPage, armed, () => true)
  await scope.handle(first.route)
  const denied = scope.handle(wrong.route)
  await aborting.promise
  const complete = vi.fn(() => {})
  const closing = scope.close().then(complete)
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(complete.mock.calls.length, 0)
  stopped.resolve(undefined)
  await Promise.all([denied, closing])
  assert.deepEqual(complete.mock.calls, [['unconfirmed']])
  assert.equal(wrong.route.fetch.mock.calls.length, 0)
})

test('a different native response URL, correlation or refusal cannot release a navigation reply', async () => {
  const intent = { operation: 'getStep', input: navigationAddress } as const
  for (const [rpcId, ok, foreignUrl] of [
    ['another-request', true, false],
    ['fixture-request', false, false],
    ['fixture-request', true, true],
  ] as const) {
    const native = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
    const { response } = native
    native.route.fetch.mockResolvedValue({
      ...response,
      url: () => (foreignUrl ? `${response.url()}?other=1` : response.url()),
      json: () =>
        Promise.resolve({
          type: 'server-response',
          rpcId,
          result: { ok, value: navigationAddress },
        }),
    })
    const scope = scopeOwnedChoiceNavigation(navigationPage, intent, () => true)
    await scope.handle(native.route)
    assert.equal(await scope.close(), 'unconfirmed')
    assert.equal(native.route.fetch.mock.calls.length, 1)
    assert.equal(native.route.fulfill.mock.calls.length, 0)
    assert.equal(native.route.abort.mock.calls.length, 1)
    assert.equal(response.dispose.mock.calls.length, 1)
  }
})

test('a disposal failure after delivery reports cleanup without settling the route twice', async () => {
  const native = nativeNavigationRoute('getStep', navigationAddress, navigationAddress)
  native.response.dispose.mockRejectedValue(new Error('private response disposal failure'))
  const scope = scopeOwnedChoiceNavigation(
    navigationPage,
    { operation: 'getStep', input: navigationAddress },
    () => true,
  )
  await scope.handle(native.route)
  await assert.rejects(scope.close(), {
    message: 'Could not dispose the delivered owned choice navigation response',
  })
  assert.equal(native.route.fetch.mock.calls.length, 1)
  assert.equal(native.route.fulfill.mock.calls.length, 1)
  assert.equal(native.route.abort.mock.calls.length, 0)
  assert.equal(native.response.dispose.mock.calls.length, 1)
})

// Failure changes the owned Russian unary route, not the browser request implementation.
test('the batch override moves the exact unary match without admitting another endpoint', () => {
  const address = (url: string) =>
    unaryAddress(
      {
        method: () => 'POST',
        url: () => url,
        redirectedFrom: () => null,
        postDataJSON: () => ({
          type: 'client-request',
          method: 'dsh-learn/getProgram',
          rpcId: 'fixture-rpc',
          payload: { args: { request: { courseId: 'fixture-course' } } },
        }),
      },
      'getProgram',
    )
  const exact = 'http://127.0.0.1:43186/api/dsh-learn/getProgram'
  const other = 'http://127.0.0.1:43180/api/dsh-learn/getProgram'
  const legacy = 'http://127.0.0.1:43182/api/dsh-learn/getProgram'
  const expected = { rpcId: 'fixture-rpc', input: { courseId: 'fixture-course' } }
  vi.stubEnv('DSH_LEARN_RUSSIAN_DESIGN_PORT', '43186')
  try {
    vi.stubEnv('DSH_LEARN_STEP6_CONTINUE_READING', 'russian-design-batch')
    assert.deepEqual(address(exact), expected)
    assert.equal(address(other), undefined)
    assert.equal(address(legacy), undefined)
    assert.equal(address(`${exact}?fixture=other`), undefined)
    assert.equal(address(exact.replace('127.0.0.1', 'user@127.0.0.1')), undefined)
    vi.stubEnv('DSH_LEARN_STEP6_CONTINUE_READING', 'russian-reading')
    assert.deepEqual(address(legacy), expected)
    assert.equal(address(exact), undefined)
  } finally {
    vi.unstubAllEnvs()
  }
})

// Failure changes the browser's owned write-admission predicate, not the native transport.
test('retained context admits only exact reads or an armed same-place or course write', () => {
  const origin = 'http://127.0.0.1:43180'
  const read = new URL('/api/dsh-learn/getStep', origin)
  const place = new URL('/api/dsh-learn/saveLastPlace', origin)
  const preference = new URL('/api/dsh-learn/savePanelPreferences', origin)
  const create = new URL('/api/session/create', origin)
  const initialize = new URL('/api/workspace/initializeDefault', origin)
  const pending = vi.fn<() => boolean>().mockReturnValueOnce(true).mockReturnValue(false)
  assert.equal(retainedTraffic(read), true)
  assert.equal(retainedTraffic(create), true)
  assert.equal(retainedTraffic(new URL('/api/session/list', origin)), false)
  assert.equal(retainedTraffic(new URL('http://127.0.0.1:43181/api/session/create')), false)
  assert.equal(admitRetainedTraffic(read, 'POST', false), true)
  assert.equal(admitRetainedTraffic(read, 'GET', false), false)
  assert.equal(admitRetainedTraffic(read, 'POST', true), false)
  assert.equal(admitRetainedTraffic(place, 'POST', false), false)
  assert.equal(admitRetainedTraffic(preference, 'POST', false), false)
  for (const blocked of [
    create,
    initialize,
    new URL('/api/dsh-learn/saveDraft', origin),
    new URL(`${place.href}?extra=1`),
  ]) {
    assert.equal(retainedTraffic(blocked), true)
    assert.equal(admitRetainedTraffic(blocked, 'POST', false, pending), false)
  }
  assert.equal(pending.mock.calls.length, 0)
  assert.equal(admitRetainedTraffic(place, 'POST', false, pending), true)
  assert.equal(admitRetainedTraffic(place, 'POST', false, pending), false)
})

test('retained failure receipts use fixed categories, never unexpected request text', () => {
  assert.equal(retainedUnexpectedCategory('/api/session/create'), 'native-session-create')
  assert.equal(
    retainedUnexpectedCategory('/api/workspace/initializeDefault'),
    'native-workspace-initialize',
  )
  assert.equal(retainedUnexpectedCategory('/api/dsh-learn/saveLastPlace'), 'unplanned-place')
  assert.equal(
    retainedUnexpectedCategory('/api/dsh-learn/savePanelPreferences'),
    'unplanned-preference',
  )
  assert.equal(retainedUnexpectedCategory('/api/dsh-learn/saveDraft'), 'unplanned-draft')
  assert.equal(
    retainedUnexpectedCategory('/api/dsh-learn/unexpected-private-segment'),
    'other-learn-operation',
  )
})

test('a failed retained action revokes its write before draining slower observers', async () => {
  const place = new URL('http://127.0.0.1:43180/api/dsh-learn/saveLastPlace')
  const armed = vi.fn(() => true)
  const action = Promise.withResolvers<string>()
  const stillWaiting = Promise.withResolvers<undefined>()
  const sealed = Promise.withResolvers<undefined>()
  let admitWrite: (() => boolean) | undefined = armed
  const finish = finishRetainedAction(
    action.promise,
    [action.promise, stillWaiting.promise],
    () => {},
    (failed) => {
      assert.equal(failed, true)
      admitWrite = undefined
      sealed.resolve(undefined)
    },
  )
  const failure = new Error('test timeout')
  const rejected = assert.rejects(finish, failure)
  action.reject(failure)
  try {
    await sealed.promise
    assert.equal(admitRetainedTraffic(place, 'POST', false, admitWrite), false)
    assert.equal(armed.mock.calls.length, 0)
  } finally {
    stillWaiting.resolve(undefined)
  }
  await rejected
})

test('the draft witness admits only the exact pending fixture write', () => {
  const expected = {
    courseId: 'fixture-course',
    stepId: 'fixture-step',
    stepVersion: 1,
    variantId: null,
    revision: 0,
    answer: { kind: 'text', value: 'typed' },
  }
  assert.equal(exactNativeReadingWrite(structuredClone(expected), expected), true)
  for (const other of [
    { ...expected, courseId: 'foreign' },
    { ...expected, stepId: 'other' },
    { ...expected, stepVersion: 2 },
    { ...expected, revision: 1 },
    { ...expected, variantId: 'other' },
    { ...expected, extra: true },
    { ...expected, answer: { kind: 'code', value: 'typed' } },
    { ...expected, answer: { kind: 'text', value: 'other' } },
    { ...expected, answer: { ...expected.answer, extra: true } },
  ])
    assert.equal(exactNativeReadingWrite(other, expected), false)
  assert.equal(exactNativeReadingWrite({ outlineVisible: false }, { outlineVisible: false }), true)
  assert.equal(
    exactNativeReadingWrite(
      { outlineVisible: false, lastCourseId: 'foreign' },
      { outlineVisible: false },
    ),
    false,
  )
  assert.equal(
    exactNativeReadingWrite(
      { courseId: 'fixture-course', stepId: 'fixture-step' },
      { courseId: 'fixture-course', stepId: 'fixture-step' },
    ),
    true,
  )
})

// Failure changes the fixture's image binding, not image delivery or the browser.
test('the image witness only accepts the selected port and exact course file', () => {
  vi.stubEnv('DSH_LEARN_STEP6_CONTINUE_READING', 'russian-design-batch')
  vi.stubEnv('DSH_LEARN_RUSSIAN_DESIGN_PORT', '43186')
  const fixture = { courseId: '01234567-abcd-4567-8123-0123456789ab' }
  const path =
    '/dsh-learn/files/01234567-abcd-4567-8123-0123456789ab/12345678-abcd-4567-8123-0123456789ab'
  const exact = `http://127.0.0.1:43186${path}`
  try {
    assert.equal(fixtureFile(path, fixture)?.href, exact)
    assert.equal(fixtureFile(exact, fixture)?.href, exact)
    for (const foreign of [
      exact.replace('43186', '43182'),
      exact.replace('43186', '43180'),
      exact.replace('127.0.0.1', 'localhost'),
      exact.replace('127.0.0.1', 'user@127.0.0.1'),
      exact.replace('01234567-abcd', '11234567-abcd'),
      `${exact}/extra`,
      `${exact}?other=1`,
      `${exact}#other`,
    ]) {
      assert.equal(fixtureFile(foreign, fixture), undefined)
    }
  } finally {
    vi.unstubAllEnvs()
  }
})

function procStat(pid: number, parent: number, birth: number) {
  // Use starttime at its Linux stat field position, including a tricky comm field.
  const intervening = Array<string>(15).fill('0').join(' ')
  return `${String(pid)} (example ) task) S ${String(parent)} 120 120 ${intervening} ${String(birth)} 0`
}

/**
 * Model one matched launcher and child listener so each refusal case can replace only the fact
 * it challenges, without consulting the test host or letting it choose a test outcome.
 * @param launcher - The synthetic launcher path, overridden by the mismatched-launcher case.
 * @returns Synthetic evidence for the owned-stand navigation decision.
 */
function observationFixture(launcher = join(observationCheckout, 'scripts', 'stand', 'serve.ts')) {
  return {
    uid: 1000,
    readState: () => '{"pid":120,"port":43184,"other":"fixture-only"}',
    readProcess: (pid: number) => ({
      stat: pid === 120 ? procStat(120, 1, 200) : procStat(121, 120, 211),
      status: `Uid:\t1000\t1000\t1000\t1000\nPPid:\t${pid === 120 ? '1' : '120'}\n`,
      cwd: join(observationRoot, 'workspace'),
    }),
    readLauncherArgs: () =>
      [
        resolve('/example', 'node'),
        launcher,
        observationRoot,
        '--',
        'dsh',
        '--profile',
        'web',
        '--no-open',
        '--host',
        '127.0.0.1',
        '--port',
        '43184',
        '',
      ].join('\0'),
    readListener: () =>
      'LISTEN 0 511 127.0.0.1:43184 0.0.0.0:* users:(("node",pid=121,fd=29)) uid:1000 ino:3456 sk:61',
    readSocket: () => 'socket:[3456]',
  }
}

// Failure changes the browser preflight, not the kernel or the stand launcher.
test('allows only the fixed signed navigation after proving the matching listener', () => {
  const verifyNavigation = prepareDsl83Observation(observationRoot, observationFixture())
  assert.doesNotThrow(() => {
    verifyNavigation(new URL(`${observationOrigin}/?sample=fixture`))
  })
  assert.throws(
    () => {
      verifyNavigation(new URL('http://127.0.0.1:43180/?sample=fixture'))
    },
    { message: 'Launch file origin is not allowed for DSL-83 observation' },
  )
})

const bindingError = { message: 'Cannot prove the owned DSL-83 observation listener' }

test.each<[string, Partial<ReturnType<typeof observationFixture>>]>([
  ['a state for another port', { readState: () => '{"pid":120,"port":43180}' }],
  ['a nonnumeric state PID', { readState: () => '{"pid":"120","port":43184}' }],
  [
    'an unreadable PID',
    {
      readProcess: () => {
        throw new Error('private fixture detail')
      },
    },
  ],
  ['an unowned UID', { uid: 1001 }],
  ['no listener', { readListener: () => '' }],
  [
    'a wildcard listener',
    { readListener: () => observationFixture().readListener().replace('127.0.0.1', '0.0.0.0') },
  ],
  [
    'two listeners',
    {
      readListener: () =>
        `${observationFixture().readListener()}\n${observationFixture().readListener()}`,
    },
  ],
  [
    'an unreadable listener socket',
    {
      readSocket: () => {
        throw new Error('private fixture detail')
      },
    },
  ],
  ['an unrelated listener socket', { readSocket: () => 'socket:[5678]' }],
  [
    'an unrelated launcher script',
    {
      readLauncherArgs: observationFixture(resolve('/other', 'scripts', 'stand', 'serve.ts'))
        .readLauncherArgs,
    },
  ],
  [
    'an unrelated workspace',
    {
      readProcess: (pid) => ({
        ...observationFixture().readProcess(pid),
        cwd: resolve('/other', 'workspace'),
      }),
    },
  ],
  [
    'a listener with a different parent',
    {
      readProcess: (pid) => {
        const child = observationFixture().readProcess(pid)
        return pid === 120
          ? child
          : { ...child, status: child.status.replace('PPid:\t120', 'PPid:\t119') }
      },
    },
  ],
])('refuses %s before the caller can read the launch file', (_case, evidence) => {
  assert.throws(() => {
    prepareDsl83Observation(observationRoot, { ...observationFixture(), ...evidence })
  }, bindingError)
})

test('refuses a replacement with the same PID and socket after preflight', () => {
  const evidence = observationFixture()
  const checkNavigation = prepareDsl83Observation(observationRoot, evidence)
  const readProcess = evidence.readProcess
  evidence.readProcess = (pid) => {
    const snapshot = readProcess(pid)
    return pid === 120 ? snapshot : { ...snapshot, stat: procStat(121, 120, 212) }
  }
  assert.throws(() => {
    checkNavigation(new URL(observationOrigin))
  }, bindingError)
})

test.each(['PW_TEST_CONNECT_WS_ENDPOINT', 'PW_TEST_REPORTER'])(
  '%s is rejected by both entry points before any browser operation',
  (key) => {
    for (const args of [['scripts/stand-browser.ts', '--invalid'], ['playwright.config.ts']]) {
      const result = spawnSync(process.execPath, args, {
        cwd: root,
        env: { ...process.env, [key]: 'fixture-value-not-for-output' },
        encoding: 'utf8',
      })
      assert.equal(result.status, 1)
      assert.match(result.stderr, /External Playwright controls are not allowed/)
      assert.doesNotMatch(result.stdout + result.stderr, /fixture-value-not-for-output/)
    }
  },
)

test('rejects case variants and preserves normal worker environment', () => {
  assert.throws(() => {
    assertLocalBrowserEnvironment({ pw_test_connect_headers: '' })
  })
  assert.doesNotThrow(() => {
    assertLocalBrowserEnvironment({ TEST_WORKER_INDEX: '1' })
  })
})

test('login errors retain the useful summary and stack but not raw call logs or URLs', () => {
  const error = new Error(
    'page.goto: net::ERR_ABORTED at http://127.0.0.1:43182/?value=fake\nCall log:',
  )
  error.stack = `${error.message}\n  - navigating to a private fixture\n    at signIn (/local/stand.spec.ts:31:5)`
  assert.equal(
    browserErrorDetail(error, []),
    'Error: page.goto: net::ERR_ABORTED at [url]\n    at signIn (/local/stand.spec.ts:31:5)',
  )
})

test('console detail drops sensitive values and keeps surrounding messages', () => {
  const detail =
    'Response refused\nAuthorization: Bearer sample\nValue login%20value\nThe operation failed'
  assert.equal(
    redactBrowserDetail(detail, ['login value']),
    'Response refused\n[credential]\nValue [private]\nThe operation failed',
  )
})

// Failure changes scripts/stand/browser-safety.ts, not the command transport.
test('preserves diagnostics after the browser summary limit in owned CLI evidence', () => {
  const normal = 'fixture command is waiting\n'.repeat(60)
  const detail = `${normal}failed at http://127.0.0.1:1234/?private=fixture\nmarker=fixture%20secret\n`
  assert.equal(
    redactStandEvidence(detail, ['fixture secret']),
    `${normal}failed at [url]\nmarker=[private]\n`,
  )
})
