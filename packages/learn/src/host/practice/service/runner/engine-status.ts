import { readDockerEngine } from './docker-engine.ts'
import { shippedRunnerProfiles } from './runner-profiles.ts'
import { type RunnerStatus, STATUS } from './status-contract.ts'

interface EngineStatusOptions {
  serverVersion: string
  callDocker?: Parameters<typeof readDockerEngine>[0]
  host?: Parameters<typeof shippedRunnerProfiles>[2]
  readProfiles?: () => RunnerStatus['profiles']
  readActiveChangeId?: () => string | null
}

const supportsProfiles = (
  engine: Awaited<ReturnType<typeof readDockerEngine>>,
  host: EngineStatusOptions['host'],
) => {
  if (!engine?.version) return false
  const supported = shippedRunnerProfiles(engine.os, engine.architecture, host)
  return supported.length > 0
}

export const readEngineStatus = async (options: EngineStatusOptions): Promise<RunnerStatus> => {
  const { serverVersion, callDocker, host, readProfiles, readActiveChangeId } = options
  const engine = await readDockerEngine(callDocker)
  const available = engine?.os === 'linux'
  const engineVersion = engine?.version ?? null
  return {
    apiVersion: STATUS.apiVersion,
    serverVersion,
    docker: {
      available,
      engineVersion,
      reason: available ? null : 'Linux Docker Engine is unavailable',
    },
    profiles: supportsProfiles(engine, host) ? (readProfiles?.() ?? []) : [],
    activeRuns: 0,
    changeId: readActiveChangeId?.() ?? null,
  }
}
