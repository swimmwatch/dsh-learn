import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import type { EchoRequest, EchoValue, WatchCursor, WatchItem, WatchRequest } from './types.ts'

const WATCH_CURSORS = [1, 2, 3, 4] satisfies readonly WatchCursor[]

/** Host-only service for exercising the generated Remote boundary without product data. */
export default class RpcFixture extends TypertRemoteService {
  constructor(ctx: RpcFixture['ctx']) {
    super(ctx, 'rpcFixture', { namespace: 'rpc-fixture' })
  }

  @Remote
  echo(request: EchoRequest): EchoValue {
    return { text: request.text }
  }

  @Remote
  fail(request: EchoRequest): EchoValue {
    throw new RemoteError('rpc-fixture/rejected', 'Fixture request rejected', {
      text: request.text,
    })
  }

  @Remote({ mode: 'stream' })
  async *watch(request: WatchRequest, signal?: AbortSignal): AsyncIterable<WatchItem> {
    for (const cursor of WATCH_CURSORS) {
      if (signal?.aborted) return
      if (cursor <= request.cursor) continue
      yield { cursor }
      if (request.pauseAfterFirst) {
        if (signal === undefined) throw new Error('Paused fixture watch requires cancellation')
        if (!signal.aborted) {
          await new Promise<void>((resolve) => {
            signal.addEventListener(
              'abort',
              () => {
                resolve()
              },
              { once: true },
            )
          })
        }
        return
      }
    }
  }
}
