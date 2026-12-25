import { CHECK_PATHS } from './container-settings.ts'
import { runnerProfile } from './runner-profiles.ts'

export const REPORT_FRAME = '\n'
export const CHECK_COMMAND = `tar -x -f - -C ${CHECK_PATHS.solution} || exit 90
 "$@" ${CHECK_PATHS.solution}/ ${CHECK_PATHS.output}/ >&2
 report=${CHECK_PATHS.output}/results.json; if [ -f "$report" ]; then printf '%s' '${REPORT_FRAME}'; cat "$report"; fi`
const controlPurpose = (runId: string) => `profile-time:${runId}`
export const reportCommand = (
  runner: readonly string[],
  exerciseSlug: string,
  timeRunId?: string,
) => [timeRunId === undefined ? 'check' : controlPurpose(timeRunId), ...runner, exerciseSlug]
const controlCommands = (['python', 'go', 'typescript'] as const).map((language) =>
  JSON.stringify([...(runnerProfile(language)?.command ?? []), 'probe']),
)
const array = (value: unknown): value is readonly unknown[] => Array.isArray(value)
const isFixedProof = (program: string, command: readonly unknown[], runId: string) =>
  command.length === 1 && command[0] === runId && /^sleep [1-9]\d*$/u.test(program)
const isFixedControl = (program: string, command: readonly unknown[]) =>
  program === CHECK_COMMAND && controlCommands.includes(JSON.stringify(command))
export const fixedDeadlineFixture = (value: unknown, runId: string) => {
  if (!array(value)) return
  const [path, args, finishedAt] = value
  if (path !== '/bin/sh' || !array(args)) return
  const [flag, program, purpose, ...command] = args
  if (flag !== '-c' || typeof program !== 'string') return
  // Only the fixed benign proof and the built-in ordinary time control can earn a receipt.
  if (purpose === 'proof' && isFixedProof(program, command, runId)) return { finishedAt }
  if (purpose === controlPurpose(runId) && isFixedControl(program, command)) return { finishedAt }
}
