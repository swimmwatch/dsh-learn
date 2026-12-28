import type { apply as applyGateway } from '@deepseek-ai/dsh-api-gateway/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'

import contribution from '../../lib/typert.remote-client.js'
import type { EchoRequest, EchoValue, WatchCursor, WatchItem, WatchRequest } from '../host/types.ts'
import { fixtureOrigin } from './stand-origin.js'

// Package dependencies in dsh.client.inject do not inject Cordis services.
export const inject = ['remote']

type Context = Parameters<typeof applyGateway>[0]
interface FixtureRemote {
  echo(request: EchoRequest): Promise<RemoteResult<EchoValue>>
  fail(request: EchoRequest): Promise<RemoteResult<EchoValue>>
  watch(request: WatchRequest): AsyncIterable<WatchItem>
}
interface FixtureConnection {
  readonly generation: { getSnapshot(): { readonly id: number } | undefined }
  reconnect(): void
  readonly rpc: {
    call(channel: string, method: string, payload: unknown): Promise<RemoteResult<unknown>>
  }
}
interface Attempt {
  readonly generation: number
  readonly cursor: WatchRequest['cursor']
  breakRequested: boolean
  outcome: 'running' | 'complete' | 'gateway/carrier-lost' | 'error'
}

const page = globalThis as {
  readonly location?: { readonly origin: string }
  __dshLearnRpcFixture?: ReturnType<typeof createProbe>
}

async function safeResult<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run()
  } catch {
    return null
  }
}

/**
 * Resume after the last item handled; retain the old unary binding to test calls after withdrawal.
 * @param scope - Fixture Client context that owns connection generations and namespace registration.
 * @param remote - Native proxy retained across carrier changes and namespace withdrawal.
 * @returns Probe actions and evidence for the installed RPC journey.
 */
function createProbe(scope: Context, remote: FixtureRemote) {
  const connection = scope.get('connection') as FixtureConnection
  const retainedEcho = remote.echo.bind(remote)
  const attempts: Attempt[] = []
  const handled: WatchCursor[] = []
  let latest: Attempt | undefined
  let lastHandled: WatchRequest['cursor'] = 0
  const registered = () => scope.get('remote.rpc-fixture') !== undefined
  const generation = () => connection.generation.getSnapshot()?.id

  async function consume(attempt: Attempt, pauseAfterFirst: boolean): Promise<void> {
    try {
      for await (const item of remote.watch({ cursor: attempt.cursor, pauseAfterFirst })) {
        handled.push(item.cursor)
        lastHandled = item.cursor
      }
      attempt.outcome = 'complete'
    } catch (error) {
      attempt.outcome =
        error instanceof Error && 'code' in error && error.code === 'gateway/carrier-lost'
          ? 'gateway/carrier-lost'
          : 'error'
    }
  }

  return {
    status: () => ({
      registered: registered(),
      generation: generation() ?? null,
      attempts: attempts.map((attempt) => ({ ...attempt })),
      handled: [...handled],
    }),
    /**
     * Exercise both declared rejection and native input refusal; the latter must be rejected
     * before the fixture handler sees the request.
     * @returns Wire observations for the native Client scenario, or null before registration.
     */
    unary: () =>
      safeResult(async () => {
        if (!registered()) return null
        const request = { text: 'sample' }
        const echo = await remote.echo(request)
        const failure = await remote.fail(request)
        // @ts-expect-error Deliberately send malformed input through the native Client.
        const invalid = await remote.echo({ text: 42 })
        const echoed = echo.ok && echo.value.text === 'sample'
        const echoMatches = echoed ? Object.keys(echo.value).length === 1 : echoed
        const rejected =
          !failure.ok &&
          failure.error.code === 'rpc-fixture/rejected' &&
          failure.error.details.text === 'sample'
        const failureMatches = rejected ? Object.keys(failure.error.details).length === 1 : rejected
        return {
          echo: echoMatches,
          failure: failureMatches,
          malformed:
            !invalid.ok &&
            invalid.error.code === 'gateway/input-invalid' &&
            invalid.error.details.endpoint === 'rpc-fixture/echo' &&
            invalid.error.details.field === 'request',
        }
      }),
    startWatch() {
      const current = generation()
      const previous = latest
      if (!registered() || current === undefined || attempts.length === 3) return false
      if (
        previous !== undefined &&
        (!previous.breakRequested ||
          previous.outcome !== 'gateway/carrier-lost' ||
          current <= previous.generation)
      )
        return false
      const attempt: Attempt = {
        generation: current,
        cursor: lastHandled,
        breakRequested: false,
        outcome: 'running',
      }
      attempts.push(attempt)
      latest = attempt
      void consume(attempt, attempts.length < 3)
      return true
    },
    breakCarrier() {
      const attempt = latest
      if (
        !registered() ||
        attempt === undefined ||
        attempts.length > 2 ||
        attempt.breakRequested ||
        attempt.outcome !== 'running' ||
        generation() !== attempt.generation ||
        lastHandled !== attempt.cursor + 1 ||
        handled.length !== attempts.length
      )
        return false
      attempt.breakRequested = true
      connection.reconnect()
      return true
    },
    withdrawal: () =>
      safeResult(async () => {
        if (registered() || attempts.length !== 3 || latest?.outcome !== 'complete') return null
        delete page.__dshLearnRpcFixture
        const retained = await retainedEcho({ text: 'sample' })
        const host = await connection.rpc.call('/api', 'rpc-fixture/echo', {
          args: { request: { text: 'sample' } },
        })
        const currentEcho: unknown = Reflect.get(remote, 'echo')
        return {
          namespaceAbsent: true,
          client:
            currentEcho === undefined && !retained.ok && retained.error.code === 'gateway/internal',
          host:
            !host.ok &&
            [
              'gateway/definition-unavailable',
              'gateway/service-unavailable',
              'gateway/method-unavailable',
            ].includes(host.error.code),
        }
      }),
  }
}

/**
 * Mount the generated methods for the life of this Client plugin.
 * @param ctx - Native Client context supplied by the Web loader.
 * @returns The native disposer for the mounted contribution.
 */
export async function apply(ctx: Parameters<typeof applyGateway>[0]): Promise<() => Promise<void>> {
  const unmount = await ctx.remote.$mount(contribution)
  ctx.inject(['remote', 'remote.rpc-fixture', 'connection'], function observeFixture(scope) {
    const remote = scope.get('remote.rpc-fixture') as FixtureRemote | undefined
    if (remote === undefined) {
      throw new Error('RPC fixture namespace was not provided')
    }
    if (page.location?.origin === fixtureOrigin) {
      page.__dshLearnRpcFixture = Object.freeze(createProbe(scope, remote))
    }
  })
  return unmount
}
