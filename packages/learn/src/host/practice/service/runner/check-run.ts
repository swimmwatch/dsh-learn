import { type CheckFile, EXERCISE_SLUG, prepareCheckInput } from './check-input.ts'
import { checkOutput } from './check-output.ts'
import { ContainerRunner } from './container-run.ts'
import type { CheckCeilings } from './container-settings.ts'
import { reportCommand } from './deadline-target.ts'
import { type DockerReportDriver, reportContainerArgs } from './docker-engine.ts'
import { type CheckOperation, proofRunner } from './proof-operation.ts'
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
const invalid = () => ({ outcome: { ...NOT_STARTED, detail: 'Bad input' }, failures: [] })
const busy = () => ({ outcome: { kind: 'busy' } as const, failures: [] })
const notActive = () => Promise.reject(new Error('No active check'))
const IDLE: CheckOperation = { create: notActive, start: notActive }
export const checkRunner = (driver: DockerReportDriver, installationId: string) => {
  let active = IDLE
  const lifecycle = new ContainerRunner(
    {
      create: (args) => active.create(args),
      start: (...args) => active.start(...args),
      inspect: (target) => active.inspect?.(target) ?? driver.inspect(target),
      stop: driver.stop.bind(driver),
      remove: driver.remove.bind(driver),
    },
    installationId,
  )
  function execute(operation: CheckOperation, ...args: Parameters<ContainerRunner['run']>) {
    if (active !== IDLE) return Promise.resolve(busy())
    active = operation
    return lifecycle.run(...args).finally(() => {
      active = IDLE
    })
  }
  return {
    stop: lifecycle.stop.bind(lifecycle),
    runProof: proofRunner(driver, execute),
    async run(request: Request, timeControl?: boolean) {
      if (active !== IDLE) return busy()
      const { language, runId, exerciseSlug, files, solutionPath, ceilings } = request
      const profile = runnerProfile(language)
      if (!profile || !EXERCISE_SLUG.test(exerciseSlug)) return invalid()
      const input = prepareCheckInput(files, solutionPath, profile.workspace.solution)
      if (!input) return invalid()
      const command = reportCommand(profile.command, exerciseSlug, timeControl ? runId : undefined)
      let observation: Awaited<ReturnType<DockerReportDriver['startCheck']>> | undefined
      let output: ReturnType<typeof checkOutput> | undefined
      const operation: CheckOperation = {
        create: (base) => driver.create(reportContainerArgs(base, command)),
        start: async (container, bounds, started, exited) => {
          output = checkOutput(bounds)
          const io = { stdin: input.stdin, stdout: output.stdout, stderr: output.stderr, exited }
          observation = await driver.startCheck(container, started, io)
        },
      }
      const done = await execute(operation, language, runId, ceilings)
      if (!output && done.outcome.kind === 'failed') return { ...done, outcome: NOT_STARTED }
      if (!output || done.outcome.kind === 'busy') return done
      const paths = { imageDigest: profile.imageDigest, solutionPath, otherPaths: input.otherPaths }
      return { ...done, outcome: output.result(observation, done.outcome.kind, paths) }
    },
  }
}
