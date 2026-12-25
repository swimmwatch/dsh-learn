import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { trackProof } from './profile-proof.ts'

export const profileVerification = (options: Parameters<typeof readEngineStatus>[0]) => {
  const { observe, generation, current, record } = trackProof()
  return {
    current,
    record,
    readEngine: async () => {
      const observed = await readDockerEngine(options.callDocker)
      observe(observed?.version ?? null, observed?.os === 'linux')
      return observed
    },
    status: (readActiveChangeId: () => string | null) =>
      readEngineStatus({ ...options, readProof: observe, readActiveChangeId }),
    fence: (version: string, arch: unknown, signal: AbortSignal) => {
      const admitted = generation()
      return (now: Awaited<ReturnType<typeof readDockerEngine>>) => {
        signal.throwIfAborted()
        if (now?.version !== version || now.architecture !== arch || generation() !== admitted)
          throw new Error('Engine changed during profile proof')
      }
    },
  }
}
