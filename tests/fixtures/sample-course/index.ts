import { dirname } from 'node:path'

import { SAMPLE_RUN_ENV, standLayout } from '../../../scripts/stand/layout.ts'
import {
  assertPrivateSampleRun,
  isSampleRun,
} from '../../../scripts/stand/sample-course-command.ts'
import { listenSampleCommand, sampleEndpoint } from '../../../scripts/stand/sample-course-ipc.ts'
import { createSampleChange, initializeSample, type Learn } from './publication.ts'

interface Context {
  dshLearn: Learn
  effect(register: () => () => void): unknown
}

function commandEndpoint(run: string): string {
  const home = process.env.DSH_HOME
  if (!home || !isSampleRun(run)) throw new Error('Invalid disposable sample run')
  const directory = standLayout(dirname(home)).run
  assertPrivateSampleRun(directory)
  return sampleEndpoint(directory, run)
}

/**
 * @param ctx The disposable stand's Host context.
 * @returns Readiness of the sample and any opted-in command listener.
 */
export async function apply(ctx: Context): Promise<void> {
  const run = process.env[SAMPLE_RUN_ENV]
  const endpoint = run === undefined ? undefined : commandEndpoint(run)
  const lifetime = new AbortController()
  ctx.effect(() => () => {
    lifetime.abort()
  })
  const state = await initializeSample(ctx.dshLearn, lifetime.signal, run !== undefined)
  if (lifetime.signal.aborted) return
  process.stdout.write(`dsh-learn sample readback: ${state}\n`)
  if (endpoint !== undefined)
    await listenSampleCommand(endpoint, createSampleChange(ctx.dshLearn), lifetime)
}
