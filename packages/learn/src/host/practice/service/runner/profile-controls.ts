import { randomUUID } from 'node:crypto'

import { CONTROL_SOLUTIONS, type RunnerChange } from './change-contract.ts'
import type { checkRunner } from './check-run.ts'
import { goControls as go } from './profile-controls-go.ts'
import { pythonControls as python } from './profile-controls-python.ts'
import { typescriptControls as typescript } from './profile-controls-typescript.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

type Runner = Pick<ReturnType<typeof checkRunner>, 'run' | 'stop'>
type Outcome = Awaited<ReturnType<Runner['run']>>['outcome']
type Runs = RunnerChange['controlRuns']
type Supported = Exclude<Runs[number]['solution'], 'trial-run'>
const fixtures = { go, python, typescript }

function matches(solution: Supported, outcome: Outcome) {
  if (solution === 'time-limit' || solution === 'memory-limit')
    return outcome.kind === 'limit' && `${outcome.limit}-limit` === solution
  if (outcome.kind !== 'report') return false
  const { report, error } = outcome
  if (solution === 'compile-error')
    return error?.phase === 'compile' && !['runner', 'tests'].includes(error.source)
  const failures = report.tests.flatMap((test) => test.failure ?? [])
  if (solution === 'correct')
    return [report.status === 'pass', report.tests.length > 0, !failures.length].every(Boolean)
  const expected = solution === 'wrong' ? 'wrong-answer' : 'runtime-error'
  return [report.status === 'fail', failures.length === 1, failures[0] === expected].every(Boolean)
}

type Qualification = {
  runner: Runner
  profile: { language: RunnerLanguage; languageProfileId: string }
  signal: AbortSignal
  report: (step: 'control-runs', runs: Runs) => void
  confirmEngine: () => Promise<void>
}

/**
 * A matching control result counts only if it is confirmed and the engine still matches admission.
 * @param qualification Runner and evidence sources for one profile's controls.
 * @param qualification.runner The scoped check slot used for each control.
 * @param qualification.profile The admitted pin's language and profile identity.
 * @param qualification.profile.language Selects the matching fixture family.
 * @param qualification.profile.languageProfileId Identifies the profile in progress reports.
 * @param qualification.signal Stops an in-flight control and prevents later dispatch.
 * @param qualification.report Exposes confirmed controls in qualification order.
 * @param qualification.confirmEngine Revalidates the admitted platform before recording a result.
 * @returns The first failed control, or no refusal if all required controls pass.
 */
export const qualifyProfile = async ({
  runner,
  profile: { language, languageProfileId },
  signal,
  report,
  confirmEngine,
}: Qualification) => {
  const fixture = fixtures[language]
  const check = async (solution: Supported) => {
    const { solutionPath } = fixture
    const time = solution === 'time-limit'
    const tests = time && 'timeFiles' in fixture ? fixture.timeFiles : fixture.files
    const sources = { ...tests, [solutionPath]: fixture.solutions[solution] }
    const files = Object.entries(sources).map(([path, text]) => ({
      path,
      contentBase64: Buffer.from(text).toString('base64'),
    }))
    const runId = randomUUID()
    const stop = () => runner.stop(runId)
    signal.throwIfAborted()
    signal.addEventListener('abort', stop, { once: true })
    const result = await runner
      .run({ language, runId, exerciseSlug: 'probe', solutionPath, files }, time)
      .finally(signal.removeEventListener.bind(signal, 'abort', stop))
    if (!('confirmed' in result && result.confirmed)) throw new Error('Unconfirmed control outcome')
    return matches(solution, result.outcome)
  }
  const runs: Runs = []
  report('control-runs', runs)
  for (const solution of CONTROL_SOLUTIONS) {
    if (solution === 'trial-run') continue
    const passed = await check(solution)
    await confirmEngine()
    runs.push({ languageProfileId, solution, passed })
    report('control-runs', runs)
    if (!passed) return `control:${solution}` as const
  }
}
