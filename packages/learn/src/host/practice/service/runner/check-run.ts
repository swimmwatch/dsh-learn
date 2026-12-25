import { type CheckFile, EXERCISE_SLUG, prepareCheckInput } from './check-input.ts'
import { checkOutput } from './check-output.ts'
import { ContainerRunner } from './container-run.ts'
import type { CheckCeilings } from './container-settings.ts'
import {
  type DockerCheckDriver,
  type DockerReportDriver,
  reportContainerArgs,
} from './docker-engine.ts'
import { type RunnerLanguage, runnerProfile } from './runner-profiles.ts'

type Request = Readonly<{
  language: RunnerLanguage
  runId: string
  exerciseSlug: string
  solutionPath: string
  files: readonly CheckFile[]
  ceilings?: CheckCeilings
}>
const INVALID = { kind: 'failed', reason: 'container-not-started', detail: 'Bad input' } as const
// Reuse the owned container cleanup and one-check admission without adding a route.
export const checkRunner = (driver: DockerReportDriver, installationId: string) => {
  const idleCreate = () => Promise.reject(new Error('No active check'))
  let create: DockerCheckDriver['create'] = idleCreate
  let start: DockerCheckDriver['start'] | undefined
  const lifecycle = new ContainerRunner(
    {
      // The lifecycle calls create after run() binds the active operations.
      create: (args) => create(args),
      start: async (...args) => start?.(...args),
      inspect: driver.inspect.bind(driver),
      stop: driver.stop.bind(driver),
      remove: driver.remove.bind(driver),
    },
    installationId,
  )
  return {
    stop: lifecycle.stop.bind(lifecycle),
    async run({ language, runId, exerciseSlug, files, solutionPath, ceilings }: Request) {
      if (start) return { outcome: { kind: 'busy' } as const, failures: [] }
      const profile = runnerProfile(language)
      if (!profile || !EXERCISE_SLUG.test(exerciseSlug)) return { outcome: INVALID, failures: [] }
      const { imageDigest, command, workspace, limits } = profile
      const input = prepareCheckInput(files, solutionPath, workspace.solution)
      if (!input) return { outcome: INVALID, failures: [] }
      const { stdin, otherPaths } = input
      const { stdout, stderr, result } = checkOutput(limits)
      const args = [...command, exerciseSlug]
      let observation: Awaited<ReturnType<DockerReportDriver['startCheck']>> | undefined
      let startAttempted = false
      create = (base) => driver.create(reportContainerArgs(base, args))
      start = async (container, _bounds, started, exited) => {
        startAttempted = true
        observation = await driver.startCheck(container, started, { stdin, stdout, stderr, exited })
      }
      try {
        const { outcome, failures } = await lifecycle.run(language, runId, ceilings)
        if (outcome.kind === 'busy') return { outcome, failures }
        if (outcome.kind === 'failed' && !startAttempted)
          return { outcome: { kind: 'failed', reason: INVALID.reason } as const, failures }
        const paths = { imageDigest, solutionPath, otherPaths }
        return { outcome: result(observation, outcome.kind, paths), failures }
      } finally {
        create = idleCreate
        start = undefined
      }
    },
  }
}
