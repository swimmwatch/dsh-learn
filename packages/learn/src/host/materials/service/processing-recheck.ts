import type { OwnedProcessEndpoint, ProcessingProcessPort } from './processing-process.ts'
import { PROCESS_LOOPBACK } from './processing-process-launch.ts'
import { type ProcessIdentity, sameProcess } from './processing-process-ownership.ts'
import { checkSearchModelReadiness } from './search-model.ts'
import { checkVectorStoreReadiness } from './vector-store.ts'

export type CheckedProcessingPart = 'vector-store' | 'search-model'
export type LiveProcessingProof = Readonly<{
  identity: ProcessIdentity
  observe: ProcessingProcessPort['observe']
}>
type ModelCheck = typeof checkSearchModelReadiness
type VectorCheck = typeof checkVectorStoreReadiness

export interface ProcessingChecks {
  readonly model: {
    readonly key: Parameters<ModelCheck>[0]['key']
    readonly ports: Parameters<ModelCheck>[1]
  }
  readonly vectorCredentials: Parameters<VectorCheck>[1]
  readonly vectorHttp?: Parameters<VectorCheck>[3]
}

type UnavailableReason =
  'processor-unavailable' | 'authentication-failed' | 'ownership-unproven' | 'storage-error'

export type ProcessingCheck =
  | { state: 'ready'; speed?: { unit: 'search-text'; seconds: number } }
  | { state: 'cancelled' }
  | { state: 'unavailable'; reason: UnavailableReason }

const unavailable = (reason: UnavailableReason): ProcessingCheck => ({
  state: 'unavailable',
  reason,
})

function vectorObservation(result: Awaited<ReturnType<VectorCheck>>): ProcessingCheck {
  if (result.state === 'ready') return { state: 'ready' }
  switch (result.reason) {
    case 'storage-error':
    case 'authentication-failed':
      return unavailable(result.reason)
    case 'ownership-mismatch':
      return unavailable('ownership-unproven')
    default:
      return unavailable('processor-unavailable')
  }
}

function modelObservation(result: Awaited<ReturnType<ModelCheck>>): ProcessingCheck {
  if (result.state === 'ready')
    return result.speed ? { state: 'ready', speed: result.speed } : { state: 'ready' }
  if (result.state === 'loading') return unavailable('processor-unavailable')
  if (result.reason === 'unowned-process') return unavailable('ownership-unproven')
  if (result.reason === 'authentication-failed') return unavailable(result.reason)
  return unavailable('processor-unavailable')
}

/**
 * Run the existing authenticated readiness proof without obtaining or restarting a process.
 * Qdrant's trial touches only its dedicated synthetic collection, never a course collection.
 * @param part The local part selected by the profile workflow.
 * @param target Live ownership proof for the current endpoint, limited to this check.
 * @param checks The installed protocol owners' credential and HTTP ports.
 * @param signal Bounds the proof; a late result cannot turn into a newly ready part.
 * @returns Only normalized readiness or a safe reason, never keys or vendor diagnostics.
 */
export async function checkProcessingPart(
  part: CheckedProcessingPart,
  target: OwnedProcessEndpoint,
  checks: ProcessingChecks,
  signal: AbortSignal,
): Promise<ProcessingCheck> {
  const { key, ports } = checks.model
  const observation =
    part === 'vector-store'
      ? vectorObservation(
          await checkVectorStoreReadiness(
            target,
            checks.vectorCredentials,
            signal,
            checks.vectorHttp,
          ),
        )
      : modelObservation(await checkSearchModelReadiness({ target, key, signal }, ports))
  return signal.aborted ? { state: 'cancelled' } : observation
}

/**
 * Recheck an already recorded owned process without using the runner's start-capable lease.
 * @param part The local part selected by the profile workflow.
 * @param proof The current opening's settled process identity and read-only inspector.
 * @param checks The existing authenticated readiness ports.
 * @param signal Bounds every live identity observation and protocol call.
 * @returns A proof only for the same live incarnation: a reused PID or port proves nothing.
 */
export function recheckProcessingPart(
  part: CheckedProcessingPart,
  proof: LiveProcessingProof,
  checks: ProcessingChecks,
  signal: AbortSignal,
) {
  const { identity } = proof
  return checkProcessingPart(
    part,
    {
      host: PROCESS_LOOPBACK,
      port: identity.port,
      async isOwned() {
        const observed = await proof.observe(identity, signal)
        if (observed === 'absent' || observed === 'unknown') return false
        if (!('listener' in observed) || observed.listener !== 'owned') return false
        return sameProcess(identity, observed.identity)
      },
    },
    checks,
    signal,
  )
}
