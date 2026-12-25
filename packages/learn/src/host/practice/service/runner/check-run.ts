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
const NOT_STARTED = { kind: 'failed', reason: 'container-not-started', detail: 'No start' } as const
const INVALID = { ...NOT_STARTED, detail: 'Bad input' }
export const checkRunner = (driver: DockerReportDriver, installationId: string) => {
  const idleCreate = () => Promise.reject(new Error('No active check'))
  let createActive: DockerCheckDriver['create'] = idleCreate
  let startActive: DockerCheckDriver['start'] | undefined
  const lifecycle = new ContainerRunner(
    {
      // The lifecycle calls create after run() binds the active operations.
      create: (args) => createActive(args),
      start: async (...args) => startActive?.(...args),
      inspect: driver.inspect.bind(driver),
      stop: driver.stop.bind(driver),
      remove: driver.remove.bind(driver),
    },
    installationId,
  )
  return {
    stop: lifecycle.stop.bind(lifecycle),
    async run({ language, runId, exerciseSlug, files, solutionPath, ceilings }: Request) {
      if (startActive) return { outcome: { kind: 'busy' } as const, failures: [] }
      const profile = runnerProfile(language)
      if (!profile || !EXERCISE_SLUG.test(exerciseSlug)) return { outcome: INVALID, failures: [] }
      const { imageDigest, command, workspace } = profile
      const input = prepareCheckInput(files, solutionPath, workspace.solution)
      if (!input) return { outcome: INVALID, failures: [] }
      const { stdin, otherPaths } = input
      let observation: Awaited<ReturnType<DockerReportDriver['startCheck']>> | undefined
      let output: ReturnType<typeof checkOutput> | undefined
      createActive = (base) => driver.create(reportContainerArgs(base, [...command, exerciseSlug]))
      startActive = async (container, bounds, started, exited) => {
        output = checkOutput(bounds)
        const { stdout, stderr } = output
        observation = await driver.startCheck(container, started, { stdin, stdout, stderr, exited })
      }
      try {
        const { outcome, failures } = await lifecycle.run(language, runId, ceilings)
        if (outcome.kind === 'busy') return { outcome, failures }
        // Before the start call only an explicit stop can take priority.
        if (!output)
          return { outcome: outcome.kind === 'stopped' ? outcome : NOT_STARTED, failures }
        const paths = { imageDigest, solutionPath, otherPaths }
        return { outcome: output.result(observation, outcome.kind, paths), failures }
      } finally {
        createActive = idleCreate
        startActive = undefined
      }
    },
  }
}
