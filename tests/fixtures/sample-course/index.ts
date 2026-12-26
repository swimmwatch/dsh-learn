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

async function initializeAndReportSample(dshLearn: Learn): Promise<void> {
  const state = await initializeSample(dshLearn)
  process.stdout.write(`dsh-learn sample readback: ${state}\n`)
}

/**
 * @param ctx The disposable stand's Host context.
 * @returns Readiness of the sample and any opted-in command listener.
 */
export async function apply(ctx: Context): Promise<void> {
  const run = process.env[SAMPLE_RUN_ENV]
  if (run === undefined) return initializeAndReportSample(ctx.dshLearn)
  const home = process.env.DSH_HOME
  if (!home || !isSampleRun(run)) throw new Error('Invalid disposable sample run')
  const directory = standLayout(dirname(home)).run
  assertPrivateSampleRun(directory)
  const lifetime = new AbortController()
  ctx.effect(() => () => {
    lifetime.abort()
  })
  await initializeAndReportSample(ctx.dshLearn)
  if (lifetime.signal.aborted) return
  await listenSampleCommand(
    sampleEndpoint(directory, run),
    createSampleChange(ctx.dshLearn),
    lifetime,
  )
}
