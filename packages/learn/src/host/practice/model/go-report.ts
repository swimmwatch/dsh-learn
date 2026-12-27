import type { ReportPaths } from './runner-outcome.ts'
import { normaliseTest } from './runner-report.ts'

const panic = /^[\t ]*panic:/mu
const error = (text: string, paths: ReportPaths) => {
  const phase = !text.startsWith('panic:') && text.includes('[build failed]') ? 'compile' : 'run'
  if (text.includes('[no test files]'))
    return { phase, source: 'runner', solutionText: null } as const
  const lines = text.split('\n')
  const locations = lines.map(
    (line) => /^(?:\.\/)?([^:]+\.go):\d+(?=[:\s]|$)/u.exec(line.trim())?.[1],
  )
  const solution = lines.filter((_, index) => locations[index] === paths.solutionPath)
  const tests = paths.otherPaths.some((path) => locations.includes(path))
  const source = solution.length ? 'solution' : tests ? 'tests' : 'unknown'
  if (solution.length && text.startsWith('panic:')) solution.unshift(...lines.slice(0, 1))
  const solutionText = solution.map((line) => line.trim()).join('\n')
  return { phase, source, solutionText: solutionText || null }
}

const testPath = (line: string) => /^(?:\.\/)?([^:]+\.go):\d+:/u.exec(line)?.[1] ?? ''

function splitTestText(text: string, otherPaths: readonly string[]) {
  const message: string[] = []
  const output: string[] = []
  let continued = false
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (/^(?:===|---)/u.test(line)) {
      continued = false
      continue
    }
    const startsDiagnostic = otherPaths.includes(testPath(line))
    continued = startsDiagnostic || (continued && /^(?: {8}| {4}\t|\t)/u.test(raw))
    if (continued || panic.test(line)) message.push(line)
    else output.push(raw)
  }
  return { message: message.join('\n'), output: output.join('\n') }
}

export const GO_REPORT = {
  imageDigest: 'sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565',
  error,
  tests: (raw: readonly Parameters<typeof normaliseTest>[0][], paths: ReportPaths) =>
    raw
      .filter(({ message }) => message !== 'This test was not executed.')
      .map((test) =>
        normaliseTest(
          test,
          (text) => !panic.test(text),
          (text) => splitTestText(text, paths.otherPaths),
        ),
      ),
}
