import { classifyRunnerEvidence, type ReportPaths } from '../../model/runner-outcome.ts'
import type { DockerReportDriver } from './docker-engine.ts'

type Observation = Awaited<ReturnType<DockerReportDriver['startCheck']>>
type Finished = 'limit' | 'stopped' | 'failed' | 'completed'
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
export const checkOutput = ({ outputBytes, reportBytes }: Bounds) => {
  const report = boundedBytes(reportBytes)
  const output = boundedBytes(outputBytes)
  let framed: boolean | undefined
  return {
    stdout: (chunk: Uint8Array) => {
      if (framed === undefined && chunk.length) {
        framed = chunk[0] === 10
        // The wrapper prefixes existing reports, including an empty results.json, with one LF.
        chunk = chunk.subarray(1)
      }
      report.append(chunk)
    },
    stderr: output.append,
    result: (
      observation: Observation | undefined,
      kind: Finished,
      profile: ReportPaths & { imageDigest: string },
    ) => {
      const outcome = classifyRunnerEvidence(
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
        profile,
      )
      if (outcome.kind !== 'parsed') return outcome
      return { kind: 'failed', reason: 'report-invalid', detail: 'Unknown profile' } as const
    },
  }
}
