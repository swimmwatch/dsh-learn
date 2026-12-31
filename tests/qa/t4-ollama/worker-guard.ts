import { availableParallelism, loadavg, totalmem } from 'node:os'
import { pathToFileURL } from 'node:url'

type WorkerMemory = {
  freeBytes: number
  physicalBytes: number
  constraintBytes: number
  cores: number
  load1: number
}

/**
 * @param sample Memory bytes and one-minute load from the same Worker observation.
 * @returns The effective total and whether the unchanged resource guard admits work.
 */
export function assessWorker(sample: WorkerMemory) {
  // Node's no-constraint result can be a large positive sentinel, not just zero.
  const { constraintBytes, physicalBytes } = sample
  const usableConstraint = Number.isFinite(constraintBytes) && constraintBytes > 0
  const totalBytes = usableConstraint ? Math.min(constraintBytes, physicalBytes) : physicalBytes
  const minimumFreeBytes = Math.max(2 * 1024 ** 3, 0.2 * totalBytes)
  const safe = sample.freeBytes >= minimumFreeBytes && sample.load1 <= sample.cores
  return { totalBytes, minimumFreeBytes, safe }
}

/** @returns Raw process-available and OS physical memory in bytes, plus the shared admission decision. */
export function workerResources() {
  const sample = {
    freeBytes: process.availableMemory(),
    physicalBytes: totalmem(),
    constraintBytes: process.constrainedMemory(),
    cores: availableParallelism(),
    load1: loadavg()[0] ?? Number.POSITIVE_INFINITY,
    runnerRssBytes: process.memoryUsage.rss(),
  }
  return { ...sample, ...assessWorker(sample) }
}

// Node-only preflight: no fixture, network client, package dependency or output files.
const entryPath = process.argv[1]
const entryUrl = entryPath ? pathToFileURL(entryPath).href : undefined
if (entryUrl === import.meta.url) {
  const result = workerResources()
  process.stdout.write(`${JSON.stringify({ node: process.version, ...result })}\n`)
  if (!result.safe) process.exitCode = 1
}
