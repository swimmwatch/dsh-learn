import { join } from 'node:path'

import { RUSSIAN_READING_SAMPLE, STAND_PROFILE } from './layout.ts'
import { StandOperatorError } from './operator-error.ts'

export interface SampleCourseArguments {
  install: string[]
  patch: string
  variant?: typeof RUSSIAN_READING_SAMPLE
}

const sampleOption = '--with-sample-course'
const russianOption = `${sampleOption}=${RUSSIAN_READING_SAMPLE}`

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
  if (selected !== sampleOption && selected !== russianOption)
    throw new StandOperatorError('Unknown sample course variant')
  const fixture = join(repo, 'tests', 'fixtures', 'sample-course')
  return {
    install: [`link:${fixture}`],
    patch: join(fixture, 'enable.patch.yml'),
    ...(selected === russianOption ? { variant: RUSSIAN_READING_SAMPLE } : {}),
  }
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
