import { type ChildProcess, spawn } from 'node:child_process'
import { realpathSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import type { TestInfo } from '@playwright/test'

import { redactStandEvidence } from '../../scripts/stand/browser-safety.ts'

/**
 * Collect the result on close so failed commands still leave complete output for redaction.
 * @param args - Fixed arguments of a scoped disposable fixture or lifecycle command.
 * @returns Raw process receipts for redaction by the caller, including a failure to spawn.
 */
function standCommand(args: readonly string[]) {
  return new Promise<{
    status: number | null
    signal: NodeJS.Signals | null
    error: string | null
    stdout: string
    stderr: string
  }>((resolve) => {
    let stdout = ''
    let stderr = ''
    let error: string | null = null
    const child: ChildProcess = spawn('pnpm', ['run', 'stand', ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.once('error', (failure) => {
      error = failure.stack ?? failure.message
    })
    child.stdout?.setEncoding('utf8').on('data', (text: string) => {
      stdout += text
    })
    child.stderr?.setEncoding('utf8').on('data', (text: string) => {
      stderr += text
    })
    child.once('close', (status, signal) => {
      resolve({ status, signal, error, stdout, stderr })
    })
  })
}

function standCommandSucceeded(result: Awaited<ReturnType<typeof standCommand>>): boolean {
  return result.status === 0 && result.signal === null && result.error === null
}

/**
 * Run the existing owned fixture command exactly once, recording its private evidence before checking the result.
 * @param info - The ordinary browser case's private artifact directory.
 * @param privateValues - Known sensitive values from the same run.
 */
export async function confirmSampleChange(info: TestInfo, privateValues: readonly string[]) {
  await confirmFixtureCommand('change-sample', 'Sample course changed.', info, privateValues)
}

/**
 * Run only a fixed fixture-owned command and retain its redacted receipt before asserting success.
 * @param command - The exact disposable command owned by this scenario.
 * @param acknowledgement - Independently expected final acknowledgement line.
 * @param info - Private browser output directory.
 * @param privateValues - Known sensitive values stripped from native output.
 */
export async function confirmFixtureCommand(
  command: 'change-sample' | 'retire-reread-source' | 'publish-reread-edition',
  acknowledgement: string,
  info: TestInfo,
  privateValues: readonly string[],
) {
  const result = await standCommand([command])
  const { status, signal, error, stdout, stderr } = result
  function record(name: string, text: string) {
    const path = info.outputPath(name)
    if (realpathSync(dirname(path)) !== dirname(path))
      throw new Error('Sample change evidence directory must be canonical')
    writeFileSync(path, text, { flag: 'wx', mode: 0o600 })
  }
  record(`${command}.stdout`, redactStandEvidence(stdout, privateValues))
  record(`${command}.stderr`, redactStandEvidence(stderr, privateValues))
  record(
    `${command}.status.json`,
    JSON.stringify({
      status,
      signal,
      error: error === null ? null : redactStandEvidence(error, privateValues),
    }),
  )

  if (!standCommandSucceeded(result))
    throw new Error(
      `Owned ${command} CLI failed (status: ${String(status)}, signal: ${String(signal)}); see its artifacts`,
    )
  if (stdout.trimEnd().split(/\r?\n/u).at(-1) !== acknowledgement)
    throw new Error(`Owned ${command} CLI did not acknowledge the exact fixture operation`)
}

/**
 * Use the existing CLI's positive retirement and readiness, without forwarding launch details.
 * @returns The verified readiness PID for comparison in memory, not for evidence output.
 */
export async function restartNativeReadingStand() {
  const stop = await standCommand(['stop'])
  const retired = stop.stdout.split(/\r?\n/u).includes('stand stopped; no stand processes remain')
  if (!standCommandSucceeded(stop) || !retired)
    throw new Error('Owned native reading stand did not retire')
  const start = await standCommand(['start', '--port', '43180'])
  const ready = /^stand ready: http:\/\/127\.0\.0\.1:43180\/ \(pid (\d+), HTTP 401\)$/mu.exec(
    start.stdout,
  )
  const pid = Number(ready?.[1])
  if (!standCommandSucceeded(start) || !Number.isSafeInteger(pid) || pid <= 1)
    throw new Error('The same native reading profile did not become ready without the sample')
  return pid
}
