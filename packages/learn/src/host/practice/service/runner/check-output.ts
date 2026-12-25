import { classifyRunnerEvidence, type ReportPaths } from '../../model/runner-outcome.ts'
import { type DockerReportDriver, REPORT_FRAME } from './docker-engine.ts'
import { absentEvidence, decodeProofEvidence, decodeResourceEvidence } from './proof-evidence.ts'
type Observation = Awaited<ReturnType<DockerReportDriver['startCheck']>>
type Finished = 'limit' | 'stopped' | 'failed' | 'completed'
type Profile = ReportPaths & { imageDigest: string }
function boundedBytes(limit: number) {
  const buffer = Buffer.alloc(limit)
  let received = 0
  return {
    append: (chunk: Uint8Array) => {
      if (received > limit) return
      buffer.set(chunk.subarray(0, limit - received), received)
      received += chunk.length
    },
    bytes: () => buffer.subarray(0, received),
    truncated: () => received > limit,
    status: (valid: boolean) =>
      received > limit ? 'contrary' : valid && received === limit ? 'observed' : 'unavailable',
  }
}
type Bounds = { outputBytes: number; reportBytes: number }
export const checkOutput = ({ outputBytes, reportBytes }: Bounds) => {
  const report = boundedBytes(reportBytes)
  const output = boundedBytes(outputBytes)
  let framed: boolean | undefined
  return {
    stdout: (chunk: Uint8Array) => {
      if (framed === undefined && chunk.length) {
        framed = chunk[0] === REPORT_FRAME.charCodeAt(0)
        chunk = chunk.subarray(1)
      }
      report.append(chunk)
    },
    stderr: output.append,
    proof: (runId: string) => {
      if (framed === false || report.truncated() || output.truncated() || output.bytes().length > 0)
        return absentEvidence('invalid')
      if (framed === undefined) return absentEvidence('missing')
      return decodeProofEvidence(report.bytes(), runId)
    },
    resources: (runId: string) => {
      const resources =
        framed && !report.truncated() && decodeResourceEvidence(report.bytes(), runId)
      const padded = output.bytes().every((byte) => byte === ' '.charCodeAt(0))
      return {
        resources: resources || undefined,
        output: output.bytes().length ? output.status(padded) : 'missing',
        report: framed === undefined ? 'missing' : report.status(!!resources),
      } as const
    },
    result: (observation: Observation | undefined, kind: Finished, profile: Profile) =>
      classifyRunnerEvidence(
        {
          timedOut: kind === 'limit',
          stopped: kind === 'stopped',
          rawReport: observation && framed !== undefined ? report.bytes() : null,
          // A zero allowance rejects a bad frame or overflow without decoding its prefix.
          reportBytes: framed === false || report.truncated() ? 0 : reportBytes,
          oomKilled: observation?.oomKilled ?? false,
          exitCode: observation?.exitCode ?? 0,
          stdout: '',
          stderr: output.bytes().toString('utf8'),
          outputTruncated: output.truncated(),
        },
        { ...profile, requireKnownPin: true },
      ),
  }
}
