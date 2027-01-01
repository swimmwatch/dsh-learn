import { realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DSL85_READING_SAMPLE,
  nativeReadingWitness,
  RUSSIAN_READING_SAMPLE,
  SAMPLE_RUN_ENV,
  SAMPLE_VARIANT_ENV,
  SOURCE_REREAD_SAMPLE,
  STAND_PROFILE,
  standLayout,
} from '../../../scripts/stand/layout.ts'
import {
  assertPrivateSampleRun,
  isSampleRun,
} from '../../../scripts/stand/sample-course-command.ts'
import {
  listenSampleCommand,
  sampleEndpoint,
  sampleRequest,
} from '../../../scripts/stand/sample-course-ipc.ts'
import { createSampleChange, initializeSample, type Learn } from './publication.ts'
import { initializeReadingFixture, initializeRereadFixture } from './reading-fixture.ts'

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
 * @param variant The selected legacy variant, if any.
 * @param run The sample's launch identifier, when present.
 * @param profile The already verified native context, if available.
 * @returns The state of the map course targeted by change-sample.
 */
async function initializeForActivation(
  learn: Learn,
  signal: AbortSignal,
  variant?: string,
  run?: string,
  profile?: FixtureProfile,
) {
  if (variant === RUSSIAN_READING_SAMPLE) {
    if (!profile) throw new Error('Sample variant requires an owned disposable profile')
    return initializeReadingFixture(
      profile.get,
      profile.dir,
      signal,
      learn,
      nativeReadingWitness(process.env),
    )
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
 * Seed the native reread sample before exposing its two writers, never the legacy writer.
 * @param learn The existing authored-course port.
 * @param lifetime The fixture activation and socket lifetime.
 * @param profile The verified native context, required for this variant.
 * @param endpoint The socket belonging to the verified disposable run.
 * @param currentOnly The DSL-85 case only recovers the currently shown edition.
 */
async function activateReread(
  learn: Learn,
  lifetime: AbortController,
  profile: FixtureProfile | undefined,
  endpoint: string | undefined,
  currentOnly = false,
): Promise<void> {
  if (!profile || endpoint === undefined)
    throw new Error('Sample variant requires an owned disposable profile')
  if (process.platform !== 'linux') throw new Error('Sample variant requires Linux')
  const { signal } = lifetime
  if (currentOnly) {
    await initializeReadingFixture(profile.get, profile.dir, signal, learn)
    if (signal.aborted) return
  }
  const writers = await initializeRereadFixture(profile.get, profile.dir, signal, learn)
  if (signal.aborted) return
  await listenSampleCommand(
    endpoint,
    {
      [sampleRequest.retireSource]: (active) => writers.retireSource(active),
      ...(currentOnly
        ? {}
        : { [sampleRequest.publishEdition]: writers.publishEdition.bind(writers) }),
    },
    lifetime,
  )
}

/**
 * @param ctx The disposable stand's Host context.
 * @returns Readiness of the sample and any opted-in command listener.
 */
export async function apply(ctx: Context): Promise<void> {
  const run = process.env[SAMPLE_RUN_ENV]
  const variant = process.env[SAMPLE_VARIANT_ENV]
  // The detached Task 60 handoff test supplies only Learn/IPC, never native services.
  const get = ctx.get?.bind(ctx)
  const profile = run === undefined || !get ? undefined : { get, dir: verifiedProfile(get) }
  const endpoint = run === undefined ? undefined : commandEndpoint(run)
  const lifetime = new AbortController()
  ctx.effect(() => () => {
    lifetime.abort()
  })
  if (variant === SOURCE_REREAD_SAMPLE || variant === DSL85_READING_SAMPLE)
    return activateReread(
      ctx.dshLearn,
      lifetime,
      profile,
      endpoint,
      variant === DSL85_READING_SAMPLE,
    )
  const state = await initializeForActivation(ctx.dshLearn, lifetime.signal, variant, run, profile)
  if (lifetime.signal.aborted) return
  process.stdout.write(`dsh-learn sample readback: ${state}\n`)
  if (endpoint !== undefined) {
    await listenSampleCommand(
      endpoint,
      {
        [sampleRequest.change]: createSampleChange(ctx.dshLearn),
      },
      lifetime,
    )
  }
}
