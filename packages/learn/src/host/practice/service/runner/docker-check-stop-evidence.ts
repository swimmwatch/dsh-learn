import { fixedDeadlineFixture } from './deadline-target.ts'
import type { runDockerCheckCommand } from './docker-check-adapter.ts'
import { type OwnedObject, OWNERSHIP_LABELS, type StopReceipt } from './owned-objects.ts'

const array = (value: unknown): value is readonly unknown[] => Array.isArray(value)
export { fixedDeadlineFixture } from './deadline-target.ts'

const format =
  `[{{json .Actor.ID}},{{json (index .Actor.Attributes "${OWNERSHIP_LABELS.installation}")}},` +
  `{{json (index .Actor.Attributes "${OWNERSHIP_LABELS.run}")}},{{json (printf "%d" .TimeNano)}},` +
  '{{json .Action}},{{json (index .Actor.Attributes "signal")}},' +
  '{{json (index .Actor.Attributes "exitCode")}}]'
type Span = readonly [bigint, bigint]
const actionFor = (line: string, owner: OwnedObject, [lower, upper]: Span) => {
  const event: unknown = JSON.parse(line)
  if (!array(event)) return
  const [id, installation, run, time, ...action] = event
  if (id !== owner.id || installation !== owner.installationId || run !== owner.runId) return
  if (typeof time !== 'string' || !/^\d{19}$/u.test(time)) return
  const stamp = BigInt(time)
  if (stamp <= lower || stamp > upper) return
  return JSON.stringify(action)
}
/**
 * Separate proof of inactivity from proof the deadline caused it; an exit code alone is ambiguous.
 * @param command Reads local events for the known object and stop interval.
 * @param container Exact owned control container, including its run mark.
 * @param after Observed post-stop state, checked for the fixed deadline fixture.
 * @param after.stopEvidence Evidence of the fixture and when it exited.
 * @param after.exitCode Chooses which signal sequence could account for the exit.
 * @param interval Bounds measured around the native stop dispatch.
 * @param interval.since Excludes earlier events even for the same object.
 * @param interval.until Last timestamp that can count toward this stop.
 * @returns A receipt only if timing and Engine events attribute termination to the stop.
 */
export const observeDeadlineStop = async (
  command: typeof runDockerCheckCommand,
  container: OwnedObject & { runId: string },
  after: { stopEvidence: unknown; exitCode: number },
  { since, until }: { since: number; until: number },
): Promise<StopReceipt | undefined> => {
  const { exitCode } = after
  if (exitCode !== 137 && exitCode !== 143) return
  const { finishedAt } = fixedDeadlineFixture(after.stopEvidence, container.runId) ?? {}
  if (typeof finishedAt !== 'string') return
  const finished = Date.parse(finishedAt)
  if (!(finished > since && finished <= until)) return
  try {
    const span: Span = [BigInt(since) * 1_000_000n, BigInt(until) * 1_000_000n]
    const raw = await command([
      'events',
      `--since=${new Date(since).toISOString()}`,
      `--until=${new Date(until).toISOString()}`,
      '--filter=type=container',
      `--filter=container=${container.id}`,
      `--format=${format}`,
    ])
    const actions = raw
      .trim()
      .split('\n')
      .map((line) => actionFor(line, container, span))
    // A kill event can follow ESRCH; a stop can follow natural exit. Require the complete
    // local Engine chain for this benign fixture. The die and stop events can race each other.
    const term = '["kill","15",""]'
    const signals = exitCode === 137 ? `${term},["kill","9",""]` : term
    const stop = '["stop","",""]'
    const die = `["die","","${String(exitCode)}"]`
    if ([`${signals},${die},${stop}`, `${signals},${stop},${die}`].includes(actions.join(',')))
      return { container, termination: 'signal', oomKilled: false }
  } catch {
    // Unavailable event evidence does not undo independently confirmed inactivity.
  }
}
