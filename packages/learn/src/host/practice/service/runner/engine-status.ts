import { readDockerEngine } from './docker-engine.ts'
import { shippedRunnerProfiles } from './runner-profiles.ts'
import { ISOLATION_LIMITS, type RunnerStatus, STATUS } from './status-contract.ts'

export type IsolationProof = {
  engineVersion: string
  serverVersion: string
  verifiedAt: string | null
  checks: readonly Pick<RunnerStatus['isolation'][number], 'limit' | 'passed'>[]
}

interface EngineStatusOptions {
  serverVersion: string
  callDocker?: Parameters<typeof readDockerEngine>[0]
  host?: Parameters<typeof shippedRunnerProfiles>[2]
  readProof?: (version: string | null, available: boolean) => IsolationProof | null
  readActiveChangeId?: () => string | null
}

const verifiedAt = (
  proof: IsolationProof | null | undefined,
  engineVersion: string | null,
  serverVersion: string,
  isolation: RunnerStatus['isolation'],
) =>
  proof?.engineVersion === engineVersion &&
  proof.serverVersion === serverVersion &&
  proof.checks.length === isolation.length &&
  isolation.every((check) => check.passed) &&
  proof.verifiedAt !== null &&
  Number.isFinite(Date.parse(proof.verifiedAt))
    ? proof.verifiedAt
    : null

export const readEngineStatus = async (options: EngineStatusOptions): Promise<RunnerStatus> => {
  const { serverVersion, callDocker, host, readProof, readActiveChangeId = () => null } = options
  const engine = await readDockerEngine(callDocker)
  const available = engine?.os === 'linux'
  const engineVersion = engine?.version ?? null
  const proof = readProof?.(engineVersion, available)
  const isolation = ISOLATION_LIMITS.map((limit) => {
    const passed = proof?.checks.find((check) => check.limit === limit)?.passed === true
    return { limit, passed, detail: passed ? null : 'Not verified' }
  })
  const covered = shippedRunnerProfiles(engine?.os, engine?.architecture, host).length > 0
  return {
    apiVersion: STATUS.apiVersion,
    serverVersion,
    docker: {
      available,
      engineVersion,
      reason: available ? null : 'Linux Docker Engine is unavailable',
    },
    isolation,
    isolationVerifiedAt: covered
      ? verifiedAt(proof, engineVersion, serverVersion, isolation)
      : null,
    profiles: [],
    activeRuns: 0,
    changeId: readActiveChangeId(),
  }
}
