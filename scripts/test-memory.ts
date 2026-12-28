import { setImmediate } from 'node:timers/promises'

import { CourseWriteQueue } from '../packages/learn/src/host/storage/course-write-queue.ts'

const LIFECYCLES_PER_BATCH = 128
const MEASURED_BATCHES = 5
const usage = `Usage: node --expose-gc scripts/test-memory.ts
       node scripts/test-memory.ts --help

Run CourseWriteQueue.within/trackRead/dispose with synthetic promises in one Node process.
One warm-up batch and ${String(MEASURED_BATCHES)} measured batches, each with ${String(LIFECYCLES_PER_BATCH)} queue lifecycles.
Sample after cleanup, one event-loop turn, and one explicit synchronous GC request.
Heap used, external memory, and resident set size (RSS) are reported separately in bytes.
GC, normal allocations, caches, and RSS changes alone do not establish owned retention.`

async function runLifecycle(heldWork: 'write' | 'read') {
  const queue = new CourseWriteQueue()
  const started = Promise.withResolvers<undefined>()
  const held = Promise.withResolvers<boolean>()
  const write = queue.within('synthetic-course', () => {
    started.resolve(undefined)
    return heldWork === 'write' ? held.promise : Promise.resolve(true)
  })
  const read = queue.trackRead(heldWork === 'read' ? held.promise : Promise.resolve(true))
  await started.promise
  // With the other operation settled, a premature dispose identifies which drain was missed.
  await (heldWork === 'write' ? read : write)
  const draining = queue.dispose()
  const finishedEarly = await Promise.race([draining.then(() => true), setImmediate(false)])
  held.resolve(true)
  await draining
  if (finishedEarly) throw new Error(`Queue disposal did not wait for the pending ${heldWork}`)
  const [writeResult, readResult] = await Promise.all([write, read])
  if (writeResult !== true || !readResult) {
    throw new Error('Queue work did not finish during the synthetic lifecycle')
  }
}

async function measure(collect: () => void) {
  console.log(usage)
  console.log(
    '\npost-cleanup point, heapUsed bytes, external bytes, rss bytes, write drains, read drains',
  )
  for (let batch = 0; batch <= MEASURED_BATCHES; batch += 1) {
    for (let index = 0; index < LIFECYCLES_PER_BATCH; index += 2) {
      await runLifecycle('write')
      await runLifecycle('read')
    }
    await setImmediate()
    collect()
    const { heapUsed, external, rss } = process.memoryUsage()
    const point = batch === 0 ? 'warm-up baseline' : `batch ${String(batch)}`
    const drainsPerKind = LIFECYCLES_PER_BATCH / 2
    console.log([point, heapUsed, external, rss, drainsPerKind, drainsPerKind].join(', '))
  }
}

const args = process.argv.slice(2)
const collect = globalThis.gc
if (args.length === 1 && args[0] === '--help') {
  console.log(usage)
} else if (args.length > 0) {
  console.error(`Unexpected arguments.\n${usage}`)
  process.exitCode = 2
} else if (!collect) {
  console.error(`Explicit GC is required.\n${usage}`)
  process.exitCode = 2
} else {
  await measure(() => {
    collect()
  })
}
