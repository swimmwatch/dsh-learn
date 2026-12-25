import { randomUUID } from 'node:crypto'

import { CONTROL_SOLUTIONS, type RunnerChange } from './change-contract.ts'
import type { checkRunner } from './check-run.ts'
import { goControls as go } from './profile-controls-go.ts'
import { pythonControls as python } from './profile-controls-python.ts'
import { typescriptControls as typescript } from './profile-controls-typescript.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

type Runner = ReturnType<typeof checkRunner>
type Outcome = Awaited<ReturnType<Runner['run']>>['outcome']
type Runs = RunnerChange['controlRuns']
type Supported = Exclude<Runs[number]['solution'], 'trial-run' | 'memory-limit'>
const fixtures = { go, python, typescript }

function matches(solution: Supported, outcome: Outcome) {
  if (solution === 'time-limit') return outcome.kind === 'limit' && outcome.limit === 'time'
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

export const qualifyProfile = async (
  runner: Runner,
  language: RunnerLanguage,
  id: string,
  signal: AbortSignal,
  report: (step: 'control-runs', runs: Runs) => void,
  confirm: () => Promise<void>,
) => {
  const fixture = fixtures[language]
  const check = async (solution: Supported) => {
    const { solutionPath } = fixture
    const tests =
      solution === 'time-limit' && 'timeFiles' in fixture ? fixture.timeFiles : fixture.files
    const sources = { ...tests, [solutionPath]: fixture.solutions[solution] }
    const files = Object.entries(sources).map(([path, text]) => ({
      path,
      contentBase64: Buffer.from(text).toString('base64'),
    }))
    const runId = randomUUID()
    const stop = () => runner.stop(runId)
    signal.throwIfAborted()
    signal.addEventListener('abort', stop, { once: true })
    const { outcome, failures } = await runner
      .run({ language, runId, exerciseSlug: 'probe', solutionPath, files })
      .finally(() => {
        signal.removeEventListener('abort', stop)
      })
    return !failures.length && matches(solution, outcome)
  }
  const runs: Runs = []
  report('control-runs', runs)
  for (const solution of CONTROL_SOLUTIONS) {
    if (solution === 'trial-run') continue
    // No bounded memory fixture is available at the unchanged profile settings.
    const passed = solution !== 'memory-limit' && (await check(solution))
    await confirm()
    runs.push({ languageProfileId: id, solution, passed })
    report('control-runs', runs)
    if (!passed) return `control:${solution}` as const
  }
}
