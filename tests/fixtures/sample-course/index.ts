import { realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  RUSSIAN_READING_SAMPLE,
  SAMPLE_RUN_ENV,
  SAMPLE_VARIANT_ENV,
  STAND_PROFILE,
  standLayout,
} from '../../../scripts/stand/layout.ts'
import {
  assertPrivateSampleRun,
  isSampleRun,
} from '../../../scripts/stand/sample-course-command.ts'
import { listenSampleCommand, sampleEndpoint } from '../../../scripts/stand/sample-course-ipc.ts'
import { createSampleChange, initializeSample, type Learn } from './publication.ts'
import { initializeReadingFixture } from './reading-fixture.ts'

interface Context {
  dshLearn: Learn
  effect(register: () => () => void): unknown
  get?(key: string): unknown
}

function verifiedProfile(get: NonNullable<Context['get']>) {
  const repo = realpathSync(fileURLToPath(new URL('../../../', import.meta.url)))
  const layout = standLayout(join(repo, '.local', 'stand'))
  if (process.env.DSH_HOME !== layout.home) throw new Error('Invalid disposable sample home')
  assertPrivateSampleRun(layout.home)
  const dir = join(layout.home, 'profiles', STAND_PROFILE)
  const profile = get('profileContext') as
    { name?: unknown; dir?: unknown; home?: unknown } | undefined
  if (profile?.name !== STAND_PROFILE || profile.home !== layout.home || profile.dir !== dir)
    throw new Error('Invalid disposable sample profile')
  if (realpathSync(dir) !== dir) throw new Error('Aliased disposable sample profile')
  return dir
}

function commandEndpoint(run: string) {
  const home = process.env.DSH_HOME
  if (!home || !isSampleRun(run)) throw new Error('Invalid disposable sample run')
  const directory = standLayout(dirname(home)).run
  assertPrivateSampleRun(directory)
  return sampleEndpoint(directory, run)
}

type FixtureProfile = { get: NonNullable<Context['get']>; dir: string }

/**
 * Preserve legacy publication and change confirmation. The named variant must already have the
 * same disposable launch and verified profile before it can call either writer.
 * @param learn The existing authored-course port.
 * @param signal The fixture lifetime.
 * @param run The sample's launch identifier, when present.
 * @param profile The already verified native context, if available.
 * @returns The state of the map course targeted by change-sample.
 */
async function initializeForActivation(
  learn: Learn,
  signal: AbortSignal,
  run?: string,
  profile?: FixtureProfile,
) {
  const variant = process.env[SAMPLE_VARIANT_ENV]
  if (variant === RUSSIAN_READING_SAMPLE) {
    if (!profile) throw new Error('Sample variant requires an owned disposable profile')
    return initializeReadingFixture(profile.get, profile.dir, signal, learn)
  }
  if (variant !== undefined) throw new Error('Invalid disposable sample variant')
  const state = await initializeSample(learn, signal, run !== undefined)
  if (!signal.aborted && profile) {
    await initializeReadingFixture(profile.get, profile.dir, signal)
    signal.throwIfAborted()
  }
  return state
}

/**
 * @param ctx The disposable stand's Host context.
 * @returns Readiness of the sample and any opted-in command listener.
 */
export async function apply(ctx: Context): Promise<void> {
  const run = process.env[SAMPLE_RUN_ENV]
  // The detached Task 60 handoff test supplies only Learn/IPC, never native services.
  const get = ctx.get?.bind(ctx)
  const profile = run === undefined || !get ? undefined : { get, dir: verifiedProfile(get) }
  const endpoint = run === undefined ? undefined : commandEndpoint(run)
  const lifetime = new AbortController()
  ctx.effect(() => () => {
    lifetime.abort()
  })
  const state = await initializeForActivation(ctx.dshLearn, lifetime.signal, run, profile)
  if (lifetime.signal.aborted) return
  process.stdout.write(`dsh-learn sample readback: ${state}\n`)
  if (endpoint !== undefined)
    await listenSampleCommand(endpoint, createSampleChange(ctx.dshLearn), lifetime)
}
