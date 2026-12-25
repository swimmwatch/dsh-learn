import { parseRunnerReport } from './runner-report.ts'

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

const INVALID_REPORT = {
  kind: 'failed',
  reason: 'report-invalid',
  detail: 'Invalid report',
} as const

/**
 * Apply runner precedence without treating a parsed report as a profile verdict.
 * @param evidence - observed limits, bounded streams and candidate report bytes.
 * @returns The controlling limit, interruption, failure or profile-independent parsed evidence.
 */
export function classifyRunnerEvidence(evidence: RunnerEvidence) {
  const { timedOut, stopped, oomKilled, stdout, stderr, outputTruncated, rawReport, reportBytes } =
    evidence
  const output = { stdout, stderr, outputTruncated }
  if (timedOut) return { kind: 'limit', limit: 'time', ...output } as const
  if (stopped) return { kind: 'stopped' } as const
  if (oomKilled) return { kind: 'limit', limit: 'memory', ...output } as const
  if (rawReport === null)
    return { kind: 'failed', reason: 'interrupted', detail: 'No report' } as const
  if (rawReport.byteLength > reportBytes) return INVALID_REPORT
  try {
    return { kind: 'parsed', report: parseRunnerReport(rawReport), ...output } as const
  } catch {
    return INVALID_REPORT
  }
}
