import { type CheckFile, EXERCISE_SLUG, prepareCheckInput } from './check-input.ts'
import { checkOutput } from './check-output.ts'
import type { ContainerRunner } from './container-run.ts'
import type { CheckCeilings } from './container-settings.ts'
import { reportCommand } from './deadline-target.ts'
import { type CheckLaunch, type DockerReportDriver, reportContainerArgs } from './docker-engine.ts'
import { reportStop } from './report-stop.ts'
import { type RunnerLanguage, runnerProfile } from './runner-profiles.ts'

type Request = Readonly<{
  language: RunnerLanguage
  runId: string
  exerciseSlug: string
  solutionPath: string
  files: readonly CheckFile[]
  ceilings?: CheckCeilings
}>
type Run = ContainerRunner['run']
type Execute = (operation: CheckLaunch, ...args: Parameters<Run>) => ReturnType<Run>
const NOT_STARTED = { kind: 'failed', reason: 'container-not-started', detail: 'No start' } as const
const invalid = () => ({ outcome: { ...NOT_STARTED, detail: 'Bad input' }, failures: [] })
const finishReport = (
  done: Awaited<ReturnType<Run>>,
  output: ReturnType<typeof checkOutput> | undefined,
  observation: Awaited<ReturnType<DockerReportDriver['startCheck']>> | undefined,
  paths: Parameters<ReturnType<typeof checkOutput>['result']>[2],
  unconfirmedDeadline: 'completed' | 'failed',
  timeControl?: boolean,
) => {
  const { ordinaryDeadline, ...result } = { ordinaryDeadline: undefined, ...done }
  if (!output || done.outcome.kind === 'busy')
    return done.outcome.kind === 'failed' ? { ...result, outcome: NOT_STARTED } : result
  const deadlineConfirmed = timeControl ? 'deadlineStop' in done : ordinaryDeadline
  const kind =
    done.outcome.kind === 'limit' && !deadlineConfirmed ? unconfirmedDeadline : done.outcome.kind
  const completed = kind === 'completed' ? observation : undefined
  // Qualification accepts a completed control or a fixed time-control receipt.
  const confirmed = completed !== undefined || (timeControl === true && kind === 'limit')
  return { ...result, confirmed, outcome: output.result(completed, kind, paths) }
}

/**
 * A report is usable only with the matching lifecycle evidence; a requested deadline stop alone
 * does not prove a time-limit outcome.
 * @param driver Attachment and observations for the exact check container.
 * @param execute Runs the prepared check in the single occupied slot through reconciliation.
 * @returns The check operation with distinct ordinary and qualification deadline evidence.
 */
export const checkReport =
  (driver: DockerReportDriver, execute: Execute) =>
  async (request: Request, timeControl?: boolean) => {
    const { language, runId, exerciseSlug, files, solutionPath, ceilings } = request
    const profile = runnerProfile(language)
    if (!profile || !EXERCISE_SLUG.test(exerciseSlug)) return invalid()
    const input = prepareCheckInput(files, solutionPath, profile.workspace.solution)
    if (!input) return invalid()
    const command = reportCommand(profile.command, exerciseSlug, timeControl ? runId : undefined)
    let observation: Awaited<ReturnType<DockerReportDriver['startCheck']>> | undefined
    let output: ReturnType<typeof checkOutput> | undefined
    const exit = reportStop(driver)
    const operation: CheckLaunch = {
      create: (base) => driver.create(reportContainerArgs(base, command)),
      start: async (container, bounds, started, exited) => {
        output = checkOutput(bounds)
        const io = { stdin: input.stdin, stdout: output.stdout, stderr: output.stderr, exited }
        observation = await exit.start(container, started, io)
      },
    }
    const options = timeControl ? ceilings : { ...ceilings, deadlineInventory: exit.inventory }
    const done = await execute(operation, language, runId, options)
    const paths = { imageDigest: profile.imageDigest, solutionPath, otherPaths: input.otherPaths }
    const unconfirmed = exit.natural() ? 'completed' : 'failed'
    return finishReport(done, output, observation, paths, unconfirmed, timeControl)
  }
