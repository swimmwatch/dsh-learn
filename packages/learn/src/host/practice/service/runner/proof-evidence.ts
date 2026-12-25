import { ipcState } from './ipc-fixture.ts'
import type { DockerExposure } from './owned-objects.ts'
export const PROOF_MARKER = 'DSH_PROOF_V1'
const LIMITS = ['network', 'user', 'privileges', 'filesystem', 'docker-access'] as const
type Limit = (typeof LIMITS)[number]
type Effective = 'observed' | 'contrary' | 'unavailable'
export type State = Effective | 'missing' | 'invalid'
const observation = (limit: Limit, state: State) => ({ limit, state })
export const absentEvidence = (state: 'unavailable' | 'missing' | 'invalid') =>
  LIMITS.map((limit) => observation(limit, state))

const observedState = (state: string | undefined): Effective | null =>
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
  const [network, uid, privileges, fs, docker, ...states] = readFields(record, runId, true)
  const filesystem = observedState(fs)
  if (!filesystem || ![network, privileges, docker].every(observedState) || !uidState(uid)) return
  const [memory, cpu, processes, disk, files] = states.slice(0, 5).map(observedState)
  const shm = ipcState(states[5])
  const queue = ipcState(states[6])
  if (
    states.length !== 7 ||
    [memory, cpu, processes, disk, files, shm, queue].some((state) => !state)
  )
    return
  return { filesystem, memory, cpu, processes, disk, files, shm, queue }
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
