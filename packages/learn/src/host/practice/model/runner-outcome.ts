import { GO_REPORT } from './go-report.ts'
import { PYTHON_REPORT } from './python-report.ts'
import { cleanReportText, normaliseTest, parseRunnerReport } from './runner-report.ts'
import { TYPESCRIPT_REPORT } from './typescript-report.ts'
interface RunnerEvidence {
  rawReport: Uint8Array | null
  reportBytes: number
  timedOut: boolean
  stopped: boolean
  oomKilled: boolean
  exitCode: number
  stdout: string
  stderr: string
  outputTruncated: boolean
}
const BAD_REPORT = { kind: 'failed', reason: 'report-invalid', detail: 'Invalid report' } as const
export interface ReportPaths {
  solutionPath: string
  otherPaths: readonly string[]
}
type ReportProfile = ReportPaths & { imageDigest: string; requireKnownPin?: true }
const rulesByPin = [GO_REPORT, PYTHON_REPORT, TYPESCRIPT_REPORT]
function finishReport(
  profile: ReportProfile,
  raw: ReturnType<typeof parseRunnerReport>,
  rules: (typeof rulesByPin)[number],
  { stderr, outputTruncated }: Pick<RunnerEvidence, 'stderr' | 'outputTruncated'>,
) {
  const message = cleanReportText(raw.message)
  const tests =
    'tests' in rules
      ? rules.tests(raw.tests, profile)
      : raw.tests.map((test) => normaliseTest(test, rules.wrongAnswer))
  return {
    kind: 'report',
    report: { ...raw, message: message || null, tests: tests.map(({ clean }) => clean) },
    error: raw.status === 'error' ? rules.error(message, profile, raw.version) : null,
    environmentOutput: cleanReportText(stderr),
    outputTruncated: outputTruncated || tests.some(({ truncated }) => truncated),
  } as const
}
/**
 * Apply runner precedence before classifying reports for the pinned profile.
 * @param evidence - observed limits, bounded streams and candidate report bytes.
 * @param profile - runtime image pin, paths and whether the pin must be recognized.
 * @returns The controlling outcome or, for generic callers, parsed evidence for an unknown pin.
 */
export function classifyRunnerEvidence(evidence: RunnerEvidence, profile?: ReportProfile) {
  const { timedOut, stopped, oomKilled, stdout, stderr, outputTruncated, rawReport } = evidence
  const output = { stdout, stderr, outputTruncated }
  if (timedOut) return { kind: 'limit', limit: 'time', ...output } as const
  if (stopped) return { kind: 'stopped' } as const
  if (oomKilled) return { kind: 'limit', limit: 'memory', ...output } as const
  if (rawReport === null)
    return { kind: 'failed', reason: 'interrupted', detail: 'No report' } as const
  if (rawReport.byteLength > evidence.reportBytes) return BAD_REPORT
  try {
    const report = parseRunnerReport(rawReport)
    if (profile) {
      const rules = rulesByPin.find((rule) => rule.imageDigest === profile.imageDigest)
      if (rules) return finishReport(profile, report, rules, output)
      if (profile.requireKnownPin)
        return { kind: 'failed', reason: 'report-invalid', detail: 'Unknown profile' } as const
    }
    return { kind: 'parsed', report, ...output } as const
  } catch {
    return BAD_REPORT
  }
}
