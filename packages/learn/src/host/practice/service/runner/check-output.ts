import { classifyRunnerEvidence, type ReportPaths } from '../../model/runner-outcome.ts'
import { type DockerReportDriver, REPORT_FRAME } from './docker-engine.ts'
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
  }
}
type Bounds = { outputBytes: number; reportBytes: number }
/**
 * Keep report validity separate from diagnostic truncation: partial stderr can be displayed, but a
 * bounded prefix of an incomplete report cannot establish an outcome.
 * @param bounds Independent limits selected by the shipped runner profile.
 * @param bounds.outputBytes Maximum retained diagnostic bytes.
 * @param bounds.reportBytes Maximum payload after the report marker.
 * @returns Stream collectors and classification against confirmed run evidence.
 */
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
