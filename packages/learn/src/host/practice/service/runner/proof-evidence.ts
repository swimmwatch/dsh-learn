import type { DockerExposure } from './owned-objects.ts'

export const PROOF_MARKER = 'DSH_PROOF_V1'
const LIMITS = ['network', 'user', 'privileges', 'filesystem', 'docker-access'] as const
type Limit = (typeof LIMITS)[number]
type State = 'observed' | 'contrary' | 'unavailable' | 'missing' | 'invalid'

const observation = (limit: Limit, state: State) => ({ limit, state })
const absentEvidence = (state: 'unavailable' | 'missing' | 'invalid') =>
  LIMITS.map((limit) => observation(limit, state))
// The existing collector uses this fallback when there is no complete record to decode.
export { absentEvidence as userEvidence }

const observedState = (state: string | undefined) =>
  state === 'observed' || state === 'contrary' || state === 'unavailable' ? state : null

const uidState = (uid: string | undefined) =>
  uid === 'non-root' ? 'observed' : uid === 'root' ? 'contrary' : uid === 'unavailable' ? uid : null

const readFields = (record: Buffer, runId: string) => {
  const prefix = `${PROOF_MARKER} ${runId} `
  const line = record.toString('utf8')
  return line.startsWith(prefix) && line.endsWith('\n')
    ? line.slice(prefix.length, -1).split(' ')
    : []
}

/**
 * @param record - Complete bounded record from the built-in fixture.
 * @param runId - Expected run identity, never returned as evidence.
 * @returns Named fixture observations without raw data.
 */
export function decodeProofEvidence(record: Buffer, runId: string) {
  const fields = readFields(record, runId)
  const [networkToken, uid, privilegeToken, filesystemToken, dockerToken] = fields
  const network = observedState(networkToken)
  const privileges = observedState(privilegeToken)
  const filesystem = observedState(filesystemToken)
  const docker = observedState(dockerToken)
  const user = uidState(uid)
  if (fields.length !== LIMITS.length || !network || !user || !privileges || !filesystem || !docker)
    return absentEvidence('invalid')
  return [
    observation('network', network),
    observation('user', user),
    observation('privileges', privileges),
    observation('filesystem', filesystem),
    observation('docker-access', docker),
  ]
}

const dockerState = (local: State, exposure: DockerExposure | undefined): State => {
  if (local === 'invalid' || local === 'missing' || local === 'contrary') return local
  const scoped = [exposure?.mountsIsolated, exposure?.devicesIsolated, exposure?.namespacesIsolated]
  if (scoped.includes(false)) return 'contrary'
  return local === 'observed' && scoped.every((value) => value === true) ? local : 'unavailable'
}

export const boundaryVerdicts = (
  evidence: ReturnType<typeof decodeProofEvidence> | undefined,
  exposure: DockerExposure | undefined,
) =>
  (evidence ?? absentEvidence('unavailable')).map(({ limit, state: local }) => {
    const state = limit === 'docker-access' ? dockerState(local, exposure) : local
    return { limit, state, passed: state === 'observed' }
  })
