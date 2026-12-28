import { type ChildProcess, spawn } from 'node:child_process'
import { realpathSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import type { TestInfo } from '@playwright/test'

import { redactStandEvidence } from '../../scripts/stand/browser-safety.ts'

/**
 * Collect the result on close so failed commands still leave complete output for redaction.
 * @returns Raw process receipts for redaction by the caller, including a failure to spawn.
 */
function changeSample() {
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
    const child: ChildProcess = spawn('pnpm', ['run', 'stand', 'change-sample'], {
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

/**
 * Run the existing owned fixture command exactly once, recording its private evidence before checking the result.
 * @param info - The ordinary browser case's private artifact directory.
 * @param privateValues - Known sensitive values from the same run.
 */
export async function confirmSampleChange(info: TestInfo, privateValues: readonly string[]) {
  const { status, signal, error, stdout, stderr } = await changeSample()
  function record(name: string, text: string) {
    const path = info.outputPath(name)
    if (realpathSync(dirname(path)) !== dirname(path))
      throw new Error('Sample change evidence directory must be canonical')
    writeFileSync(path, text, { flag: 'wx', mode: 0o600 })
  }
  record('change-sample.stdout', redactStandEvidence(stdout, privateValues))
  record('change-sample.stderr', redactStandEvidence(stderr, privateValues))
  record(
    'change-sample.status.json',
    JSON.stringify({
      status,
      signal,
      error: error === null ? null : redactStandEvidence(error, privateValues),
    }),
  )

  if (status !== 0 || signal !== null || error !== null)
    throw new Error(
      `Owned change-sample CLI failed (status: ${String(status)}, signal: ${String(signal)}); see its artifacts`,
    )
  if (stdout.trimEnd().split(/\r?\n/u).at(-1) !== 'Sample course changed.')
    throw new Error('Owned change-sample CLI did not confirm a new change; see its artifacts')
}
