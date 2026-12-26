import type { ReportPaths } from './runner-outcome.ts'

const compileError =
  /^(?:E )? *(?:SyntaxError|IndentationError|TabError|ImportError|ModuleNotFoundError)\b/mu
const error = (text: string, paths: ReportPaths) => {
  const phase = compileError.test(text) ? 'compile' : 'run'
  if (text.startsWith('Unexpected ExitCode.'))
    return { phase, source: 'runner', solutionText: null } as const
  const lines = text.split('\n')
  const locations = lines.map((line) =>
    /^(?:File "([^"]+)", line \d+|([^:]+):\d+:)/u.exec(line.trimStart().replace(/^E +/u, '')),
  )
  const index = locations.reduce((last, location, i) => (location ? i : last), -1)
  const location = locations[index]
  const path = location?.[1] ?? location?.[2]
  const solution = path === paths.solutionPath.replaceAll('/', '.')
  const tests = paths.otherPaths.some((file) => file.replaceAll('/', '.') === path)
  const source = solution ? 'solution' : tests ? 'tests' : 'unknown'
  const solutionText = solution ? lines.slice(index).join('\n') : null
  return { phase, source, solutionText }
}

export const PYTHON_REPORT = {
  imageDigest: 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5',
  error,
  wrongAnswer: (message: string) => /^AssertionError\b/u.test(message),
}
