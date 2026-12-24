/** Throwaway feasibility spike: typed Remote and SQLite-backed domain. */
import type { Context } from '@deepseek-ai/cordis'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'
import type { RecordRequest, RecordValue, StreamRequest, StreamEvent } from './types.ts'

const spec = defineDomain({ name: 'learn_spike', version: 1,
  tables: { records: domainTable(z.object({ key: z.string(), value: z.string() })) } })

export class LearnSpike extends TypertRemoteService {
  static inject = ['storageDomain']
  private readonly domain = this.ctx.storageDomain.open(spec)

  constructor(ctx: Context) {
    super(ctx, 'learnSpike', { namespace: 'learn-spike' })
    ctx.effect(() => () => { void this.domain.then(domain => domain.close()) })
  }

  @Remote
  async record(request: RecordRequest): Promise<RecordValue> {
    const records = (await this.domain).table('records')
    if (request.value !== undefined) {
      const row = { key: request.key, value: request.value }
      await records.put(row.key, row)
      return row
    }
    const row = records.get(request.key)
    if (row === undefined) {
      throw new RemoteError('learn-spike/not-found', 'Record not found', { key: request.key })
    }
    return row
  }

  @Remote({ mode: 'stream' })
  async *events(request: StreamRequest): AsyncIterable<StreamEvent> {
    for (let sequence = request.after + 1; sequence <= 4; sequence++) {
      await new Promise(resolve => setTimeout(resolve, 50))
      yield { sequence }
    }
  }
}

export function apply(ctx: Context): void {
  ctx.plugin(LearnSpike)
}
