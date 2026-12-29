import { join } from 'node:path'

import {
  DSL85_READING_SAMPLE,
  RUSSIAN_READING_SAMPLE,
  SOURCE_REREAD_SAMPLE,
  STAND_PROFILE,
} from './layout.ts'
import { StandOperatorError } from './operator-error.ts'

const sampleVariants = [RUSSIAN_READING_SAMPLE, SOURCE_REREAD_SAMPLE, DSL85_READING_SAMPLE] as const

export interface SampleCourseArguments {
  install: string[]
  patch: string
  variant?: (typeof sampleVariants)[number]
}

const sampleOption = '--with-sample-course'

/**
 * @param repo The stand checkout root.
 * @param command The selected stand command.
 * @param options Arguments following the stand command.
 * @param disposable Whether the selected stand is disposable.
 * @returns The sample install and activation arguments for an opted-in disposable start.
 */
export function sampleCourseArguments(
  repo: string,
  command: string | undefined,
  options: readonly string[],
  disposable: boolean,
): SampleCourseArguments | undefined {
  const selections = new Set(
    options.filter((option) => option === sampleOption || option.startsWith(`${sampleOption}=`)),
  )
  if (selections.size === 0) return
  if (command !== 'start' || !disposable)
    throw new StandOperatorError(`${sampleOption} is only for a disposable start`)
  if (selections.size > 1) throw new StandOperatorError('Choose one sample course option')
  const [selected] = selections
  const variant = sampleVariants.find((name) => selected === `${sampleOption}=${name}`)
  if (selected !== sampleOption && variant === undefined)
    throw new StandOperatorError('Unknown sample course variant')
  if (variant === DSL85_READING_SAMPLE) assertDsl85SampleOptions(options)
  const fixture = join(repo, 'tests', 'fixtures', 'sample-course')
  return {
    install: [`link:${fixture}`],
    patch: join(fixture, 'enable.patch.yml'),
    ...(variant === undefined ? {} : { variant }),
  }
}

/** @param options - Require the exact DSL-85 disposable port without provisioning model access. */
function assertDsl85SampleOptions(options: readonly string[]) {
  const port = options.indexOf('--port')
  const exact = port >= 0 && options[port + 1] === '43188' && port === options.lastIndexOf('--port')
  if (
    !exact ||
    options.includes('--with-model') ||
    options.some((flag) => flag.startsWith('--port='))
  )
    throw new StandOperatorError('The DSL-85 sample requires exactly --port 43188 without a model')
}

/**
 * @param sample The optional disposable fixture activation.
 * @returns The launcher arguments shared by the config dump and Web start.
 */
export function standProfileArguments(sample?: SampleCourseArguments): string[] {
  const profile = ['--profile', STAND_PROFILE]
  return sample === undefined ? profile : [...profile, '--patch', sample.patch]
}

/**
 * @param port The loopback port of the disposable stand.
 * @param sample The optional disposable fixture activation.
 * @returns The DSH launcher and Web app arguments.
 */
export function standWebArguments(port: number, sample?: SampleCourseArguments): string[] {
  return [
    // DSH forwards everything after the first Web flag to the app, including misplaced overlays.
    ...standProfileArguments(sample),
    '--no-open',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
  ]
}
