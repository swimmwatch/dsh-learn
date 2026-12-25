import { ipcState } from './ipc-fixture.ts'
import type { DockerExposure } from './owned-objects.ts'

export const PROOF_MARKER = 'DSH_PROOF_V1'
const LIMITS = ['network', 'user', 'privileges', 'filesystem', 'docker-access'] as const
type Limit = (typeof LIMITS)[number]
export type State = 'observed' | 'contrary' | 'unavailable' | 'missing' | 'invalid'

const observation = (limit: Limit, state: State) => ({ limit, state })
const absentEvidence = (state: 'unavailable' | 'missing' | 'invalid') =>
  LIMITS.map((limit) => observation(limit, state))
// The existing collector uses this fallback when there is no complete record to decode.
export { absentEvidence as userEvidence }

const observedState = (state: string | undefined) =>
  state === 'observed' || state === 'contrary' || state === 'unavailable' ? state : null

const uidState = (uid: string | undefined) =>
  uid === 'non-root' ? 'observed' : uid === 'root' ? 'contrary' : uid === 'unavailable' ? uid : null
const readFields = (record: Buffer, runId: string, padded = false) => {
  const prefix = `${PROOF_MARKER} ${runId} `
  const line = record.toString('utf8')
  if (!line.startsWith(prefix) || !line.endsWith('\n')) return []
  const body = line.slice(prefix.length, -1)
  const fields = padded ? body.trimEnd() : body
  return padded && fields.padEnd(body.length) !== body ? [] : fields.split(' ')
}

export const decodeProofEvidence = (record: Buffer, runId: string) => {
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

export const decodeResourceEvidence = (record: Buffer, runId: string) => {
  const [network, uid, privileges, fs, docker, ...fields] = readFields(record, runId, true)
  if (![network, privileges, fs, docker].every(observedState) || !uidState(uid)) return
  const resources = fields.map((field, i) => (i < 5 ? observedState(field) : ipcState(field)))
  if (resources.length === 7 && !resources.includes(null)) return resources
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
