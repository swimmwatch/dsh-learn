import type { ReportPaths } from './runner-outcome.ts'

const error = (text: string, paths: ReportPaths, version: number) => {
  const phase = version === 1 ? 'compile' : 'run'
  if (
    /cannot be ran by the test-runner|was not subjected to any type or execution tests/u.test(text)
  )
    return { phase, source: 'runner', solutionText: null } as const
  const diagnostics = text.split('\n').flatMap((line) => {
    const path = /^(?:\.\/)?(.+?)\(\d+,\d+\): error\b/u.exec(line)?.[1]
    return path ? [{ path, line }] : []
  })
  const solution = diagnostics.filter(({ path }) => path === paths.solutionPath)
  const tests = diagnostics.some(({ path }) => paths.otherPaths.includes(path))
  const source = solution.length ? 'solution' : tests ? 'tests' : 'unknown'
  const solutionText = solution.map(({ line }) => line).join('\n')
  return { phase, source, solutionText: solutionText || null }
}

export const TYPESCRIPT_REPORT = {
  imageDigest: 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4',
  error,
  wrongAnswer: (message: string) => message.startsWith('Error: expect('),
}
